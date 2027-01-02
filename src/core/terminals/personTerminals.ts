import { execFile } from "node:child_process";
import { realpath, stat } from "node:fs/promises";
import { homedir, userInfo } from "node:os";
import { basename, join } from "node:path";
import { promisify } from "node:util";
import { withoutSignIn } from "@shared/forge";
import {
  type HeldPersonTerminal,
  PERSON_TERMINAL_CLOSED_ORDER,
  PERSON_TERMINAL_END_ORDER,
  PERSON_TERMINAL_LIST_ORDER,
  PERSON_TERMINAL_OPEN_ORDER,
  PERSON_TERMINAL_PLACES_ORDER,
  type PersonTerminalEnd,
  type PersonTerminalEnded,
  type PersonTerminalOpen,
  type PersonTerminalOpened,
  type PersonTerminalOrderChannel,
  personTerminalOrders,
  TERMINALS_PER_COMPUTER,
  type TerminalPlaceFacts,
  type TerminalProjectAsk,
} from "@shared/personTerminals";
import { runsWithTheApp } from "../background";
import { getWorkDisplay } from "../helper/workDisplay";
import { hostEnv, personEnv } from "../hostEnv";
import { hostPlatform } from "../platform";
import { withoutModulePath } from "../storage/ownerOnly";
import { onPath, terminalEnv } from "../terminalStep/opener";
import { type PtyProcess, type PtyProgram, spawnPty } from "./pty";
import type { Terminals } from "./terminals";

const run = promisify(execFile);

/** How long a shell may take to leave once its terminal closed, before it is ended outright. */
const LEAVE_MS = 3000;
/** How many runs' answers and ends are remembered for a window or a home that asks again. */
const KEPT = 50;

type Held = { terminal: HeldPersonTerminal; process: PtyProcess; closing?: "closed" | "policy" };

export type PersonTerminalsOptions = {
  /** Whether this computer's administrator policy turns the terminal off now. */
  off: () => boolean;
  /** A terminal opened or ended here. */
  changed?: () => void;
  env?: () => NodeJS.ProcessEnv;
  /** The system's own entry for the account this service runs as. */
  account?: () => { shell: string | null };
  spawn?: typeof spawnPty;
  /** The command in front of a shell, empty at its prompt, or null where nothing tells. */
  inFront?: (process: PtyProcess, shell: string) => Promise<string | null>;
};

/**
 * The terminals the person opened on this computer (docs/terminals.md, "Your
 * own terminals"), in the service that outlives every window: each a login
 * shell of the account this service runs as, at most
 * `TERMINALS_PER_COMPUTER` at once. Nothing here keeps what one shows or is
 * sent; `Terminals` holds it in memory until the shell ends.
 */
export class PersonTerminals {
  private readonly asked = new Map<string, Promise<PersonTerminalOpened>>();
  /** Opens under way, which count toward the limit as the open ones do. */
  private readonly starting = new Set<string>();
  private readonly held = new Map<string, Held>();
  private readonly ends = new Map<string, PersonTerminalEnd>();
  private readonly listening = new Map<string, ((end: PersonTerminalEnd) => void)[]>();
  private disposed = false;

  constructor(
    private readonly terminals: Terminals,
    private readonly options: PersonTerminalsOptions,
  ) {}

  /** Opens `ask.run`, once however often it is asked. */
  open(ask: PersonTerminalOpen): Promise<PersonTerminalOpened> {
    const before = this.asked.get(ask.run);
    if (before) return before;
    const opened = this.start(ask).finally(() => this.starting.delete(ask.run));
    keep(this.asked, ask.run, opened);
    return opened;
  }

  private async start(ask: PersonTerminalOpen): Promise<PersonTerminalOpened> {
    if (this.options.off()) return { opened: false, why: "off" };
    if (this.held.size + this.starting.size >= TERMINALS_PER_COMPUTER)
      return { opened: false, why: "full" };
    this.starting.add(ask.run);
    const home = homedir();
    const folder = ask.folder ?? home;
    if (!(await isFolder(folder))) return { opened: false, why: "folder-missing" };
    const program = loginShell(
      folder,
      (this.options.env ?? personEnv)(),
      this.options.account ?? userInfo,
    );
    if (!program) return { opened: false, why: "no-terminal" };
    const shell = shellName(program.program);
    let process: PtyProcess | undefined;
    try {
      await this.terminals.open(
        ask.run,
        { cols: ask.cols, rows: ask.rows },
        async (size) => {
          process = await (this.options.spawn ?? spawnPty)(program, size);
          return process;
        },
        (made) => ({ running: () => runningIn(made, shell) }),
      );
    } catch (error) {
      console.warn(`A terminal could not start: ${(error as Error).message}`);
      return { opened: false, why: "no-terminal" };
    }
    const terminal: HeldPersonTerminal = {
      run: ask.run,
      folder,
      home: await samePath(folder, home),
      shell,
      startedAt: Date.now(),
    };
    this.held.set(ask.run, { terminal, process: process as PtyProcess });
    this.starting.delete(ask.run);
    runsWithTheApp(
      "follow-terminal",
      this.terminals.ended(ask.run).then((end) => this.gone(ask.run, end)),
    );
    // A policy or a stop that came while the shell started.
    if (this.disposed || this.options.off()) {
      this.close(ask.run, this.options.off() ? "policy" : "closed");
      return { opened: false, why: "off" };
    }
    this.options.changed?.();
    return { opened: true, terminal };
  }

  private gone(run: string, end: { status: string; exit?: number }): void {
    const held = this.held.get(run);
    if (!held) return;
    this.held.delete(run);
    const how: PersonTerminalEnd = held.closing
      ? { how: held.closing }
      : end.status === "ran"
        ? { how: "exited", exit: end.exit ?? 0 }
        : { how: "lost" };
    keep(this.ends, run, how);
    for (const hear of this.listening.get(run) ?? []) hear(how);
    this.listening.delete(run);
    this.options.changed?.();
  }

  has(run: string): boolean {
    return this.held.has(run) || this.starting.has(run);
  }

  list(): HeldPersonTerminal[] {
    return [...this.held.values()].filter((held) => !held.closing).map((held) => held.terminal);
  }

  /**
   * Ends `run`'s shell with everything it runs. Unless the person is `sure`,
   * one with a command in front of it stays open and the answer names it.
   */
  async end(run: string, sure: boolean): Promise<PersonTerminalEnded> {
    await this.asked.get(run)?.catch(() => undefined);
    const held = this.held.get(run);
    if (!held || held.closing) return { ended: true };
    if (!sure) {
      const running = await (this.options.inFront ?? inFrontOf)(held.process, held.terminal.shell);
      if (running !== "" && this.held.has(run)) return { ended: false, running };
    }
    this.close(run, "closed");
    return { ended: true };
  }

  private close(run: string, why: "closed" | "policy"): void {
    const held = this.held.get(run);
    if (!held || held.closing) return;
    held.closing = why;
    this.terminals.kill(run);
    if (hostPlatform() !== "win32")
      setTimeout(() => {
        if (this.held.get(run) === held) this.terminals.kill(run, "SIGKILL");
      }, LEAVE_MS).unref();
    this.options.changed?.();
  }

  /** How `run` ended, once it has; lost when this service holds no such terminal. */
  async closed(run: string): Promise<PersonTerminalEnd> {
    await this.asked.get(run)?.catch(() => undefined);
    const end = this.ends.get(run);
    if (end || !this.held.has(run)) return end ?? { how: "lost" };
    return new Promise((hear) => {
      this.listening.set(run, [...(this.listening.get(run) ?? []), hear]);
    });
  }

  /** A policy that turns the terminal off ends each one open. */
  policyChanged(): void {
    if (this.options.off()) for (const run of [...this.held.keys()]) this.close(run, "policy");
  }

  async places(projects: readonly TerminalProjectAsk[]): Promise<TerminalPlaceFacts> {
    const home = homedir();
    const there = await Promise.all(
      projects.map(async (project) => {
        const folder = await projectFolder(project, home);
        return folder ? [{ id: project.id, folder }] : [];
      }),
    );
    return { home, projects: there.flat(), ...(this.options.off() ? { off: true } : {}) };
  }

  /** The service is going, and `Terminals.dispose` closes each shell with it. */
  dispose(): void {
    this.disposed = true;
  }
}

/** One of the home's orders about the person's terminals, on the computer whose service runs them. */
export async function answerPersonTerminalOrder(
  terminals: PersonTerminals,
  channel: PersonTerminalOrderChannel,
  args: unknown,
): Promise<unknown> {
  switch (channel) {
    case PERSON_TERMINAL_OPEN_ORDER:
      return terminals.open(...personTerminalOrders[channel].request.parse(args));
    case PERSON_TERMINAL_LIST_ORDER:
      return terminals.list();
    case PERSON_TERMINAL_END_ORDER: {
      const [{ run, sure }] = personTerminalOrders[channel].request.parse(args);
      return terminals.end(run, sure);
    }
    case PERSON_TERMINAL_CLOSED_ORDER:
      return terminals.closed(...personTerminalOrders[channel].request.parse(args));
    case PERSON_TERMINAL_PLACES_ORDER:
      return terminals.places(...personTerminalOrders[channel].request.parse(args));
  }
}

/** The shell the system keeps for the account, if it has an entry: a container's own user often has none. */
function accountShell(account: () => { shell: string | null }): string | undefined {
  try {
    return account().shell ?? undefined;
  } catch {
    return undefined;
  }
}

function loginShell(
  cwd: string,
  environment: NodeJS.ProcessEnv,
  account: () => { shell: string | null },
): PtyProgram | undefined {
  const windows = hostPlatform() === "win32";
  const env: NodeJS.ProcessEnv = {
    ...terminalEnv(windows ? withoutModulePath(environment) : environment, getWorkDisplay()),
    // An app started from another terminal inherits that one's name, whose shell setup would run here.
    TERM_PROGRAM: "Infinitary",
    TERM_PROGRAM_VERSION: undefined,
    TERM_SESSION_ID: undefined,
  };
  const program = windows
    ? onPath(env)("powershell.exe")
    : env.SHELL || accountShell(account) || "/bin/sh";
  return program ? { program, args: [windows ? "-NoLogo" : "-l"], cwd, env } : undefined;
}

/** A program's name as a person knows it: no folder, no login mark, no extension. */
function shellName(program: string): string {
  return basename(program.replaceAll("\\", "/"))
    .replace(/^-/, "")
    .replace(/\.exe$/i, "");
}

function runningIn(process: PtyProcess, shell: string): string | undefined {
  if (hostPlatform() === "win32" || !process.process) return undefined;
  const name = shellName(process.process.split(" ")[0] ?? "");
  return name === shell || name === "spawn-helper" ? "" : name;
}

/** Asks the system which job the terminal is given to, since a script can run under the shell's own name. */
async function inFrontOf(process: PtyProcess, shell: string): Promise<string | null> {
  const name = runningIn(process, shell);
  if (name === undefined || process.pid === undefined) return null;
  if (name) return name;
  try {
    const { stdout } = await run("ps", ["-o", "tpgid=", "-p", String(process.pid)], {
      env: hostEnv(),
    });
    return Number(stdout.trim()) === process.pid ? "" : shell;
  } catch {
    return null;
  }
}

async function isFolder(path: string): Promise<boolean> {
  return (await stat(path).catch(() => undefined))?.isDirectory() ?? false;
}

async function samePath(a: string, b: string): Promise<boolean> {
  if (a === b) return true;
  const [real, other] = await Promise.all([a, b].map((path) => realpath(path).catch(() => path)));
  return real === other;
}

/**
 * The project's own folder on this computer: where the home keeps it, from
 * the home folder first, when that is a checkout of the same origin.
 */
async function projectFolder(
  { folder, underHome, origin }: TerminalProjectAsk,
  home: string,
): Promise<string | undefined> {
  for (const path of [...(underHome ? [join(home, underHome)] : []), folder]) {
    if (!(await isFolder(path))) continue;
    if (!origin) {
      if (await stat(join(path, ".git")).catch(() => undefined)) return path;
      continue;
    }
    const there = await run("git", ["config", "--get", "remote.origin.url"], {
      cwd: path,
      env: hostEnv(),
      windowsHide: true,
    }).catch(() => undefined);
    // The home keeps an address without the sign-in a checkout's own may hold.
    if (there && withoutSignIn(there.stdout.trim()) === origin) return path;
  }
  return undefined;
}

function keep<T>(kept: Map<string, T>, run: string, value: T): void {
  kept.set(run, value);
  if (kept.size > KEPT) kept.delete(kept.keys().next().value as string);
}
