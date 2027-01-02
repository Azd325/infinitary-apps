import { homedir } from "node:os";
import { relative, sep } from "node:path";
import { type DeviceView, deviceRunsWork, isPhone } from "@shared/devices";
import type { FmEvent } from "@shared/events";
import * as m from "@shared/i18n/messages.generated";
import {
  PERSON_TERMINAL_CLOSED_ORDER,
  PERSON_TERMINAL_END_ORDER,
  PERSON_TERMINAL_LIST_ORDER,
  PERSON_TERMINAL_OPEN_ORDER,
  PERSON_TERMINAL_PLACES_ORDER,
  type PersonTerminal,
  type PersonTerminalEnd,
  type PersonTerminalEnded,
  type PersonTerminalOpened,
  type PersonTerminalRefusal,
  type PersonTerminalStart,
  type PersonTerminalStarted,
  personTerminalOrders,
  type TerminalPlace,
  type TerminalPlaceFacts,
  type TerminalProjectAsk,
} from "@shared/personTerminals";
import { TERMINAL_HOME_ID } from "@shared/terminalStep";
import type {
  TerminalAnswer,
  TerminalKeys,
  TerminalRead,
  TerminalResize,
  TerminalTyped,
} from "@shared/terminals";
import { askingView } from "../askedFromAView";
import { background, runsWithTheApp } from "../background";
import { listsChange } from "../connection/contractChanges";
import { OPEN_TERMINAL } from "../connection/openTerminalCompatibility";
import { askedInFrontOf } from "../devices/askedInFrontOf";
import type { WorkDevices } from "../placed/workDevices";
import { localYesRefusalOf } from "../policy/localYes";
import type { PersonTerminals } from "./personTerminals";
import type { OpenTerminal, TerminalFile } from "./terminalFile";
import type { TerminalRoutes } from "./terminalRoutes";

/** How long one slow computer may hold the list of places before it is listed without its projects. */
const PLACES_WAIT_MS = 3000;
/** How long to wait before asking again a computer that is out of reach or refused. */
const ASK_AGAIN_MS = 2000;
/** How many of the person's runs the gate knows, the ended ones a late read may still name among them. */
const RUNS_KNOWN = 500;

type Project = { id: string; name: string; path: string; origin: string | null };

export type HomeTerminalsOptions = {
  own: PersonTerminals;
  routes: Pick<TerminalRoutes, "read" | "type" | "resize" | "place" | "placeOf" | "dispose">;
  file: TerminalFile;
  devices: () => readonly DeviceView[];
  work: Pick<WorkDevices, "ask" | "version" | "inReach" | "onWorkDevice">;
  homeName: () => string;
  projects: () => readonly Project[];
  /** Whether the home's own administrator policy turns the terminal off now. */
  off: () => boolean;
  emit: (event: FmEvent) => void;
  /** The list or the places changed, for every window. */
  changed: () => void;
  askAgainMs?: number;
};

/**
 * The person's terminals on every computer, as the home answers a window
 * (docs/terminals.md, "Your own terminals"): where one may open, which are
 * open, and whether the window asking may use one. The gate is asked again
 * once a read answers, so a switch or a policy turned off meanwhile shows
 * nothing more. It passes what a shell shows and hears and keeps neither.
 */
export class HomeTerminals {
  private readonly following = new Set<string>();
  /** The computer each of the person's runs is on, from before its shell is asked for. */
  private readonly runs = new Map<string, string>();
  private stopped = false;
  private readonly stopHearing: () => void;

  constructor(private readonly options: HomeTerminalsOptions) {
    for (const terminal of options.file.open()) {
      // The home's own ended with the app that held them.
      if (terminal.computer === TERMINAL_HOME_ID) this.finish(terminal, { how: "lost" });
      else this.follow(terminal);
    }
    this.stopHearing = options.work.onWorkDevice(({ deviceId, contact }) => {
      if (contact === "in-reach")
        background.start(
          "adopt-terminals",
          this.adopt(deviceId).catch(() => undefined),
        );
      options.changed();
    });
  }

  private order<C extends keyof typeof personTerminalOrders>(
    computer: string,
    channel: C,
    ...args: unknown[]
  ): Promise<unknown> {
    return this.options.work
      .ask(computer, channel, args, { secret: true })
      .then((answer) => personTerminalOrders[channel].response.parse(answer));
  }

  private takes(computer: string): boolean {
    return listsChange(this.options.work.version(computer)?.changes, OPEN_TERMINAL);
  }

  /** Why the window asking may use no terminal on the computer, or undefined when it may. */
  closedFor(computer: string): "switch" | "policy" | undefined {
    if (this.options.off()) return "policy";
    const there = askedInFrontOf(
      computer === TERMINAL_HOME_ID ? null : computer,
      this.options.devices,
    );
    return there || this.options.file.isOn(computer) ? undefined : "switch";
  }

  private refuseClosed(computer: string, name: string): void {
    const closed = this.closedFor(computer);
    if (closed) throw new Error(closedWords(closed, name));
  }

  async places(): Promise<{ places: TerminalPlace[] }> {
    const projects = this.options.projects();
    const asks = projects.map(projectAsk);
    const named = (facts: TerminalPlaceFacts) =>
      facts.projects.flatMap(({ id, folder }) => {
        const project = projects.find((each) => each.id === id);
        return project ? [{ name: project.name, folder }] : [];
      });
    const inFront = (id: string | null) => askedInFrontOf(id, this.options.devices);
    const own = async (): Promise<TerminalPlace> => {
      const closed = this.closedFor(TERMINAL_HOME_ID);
      return {
        computer: TERMINAL_HOME_ID,
        name: this.options.homeName(),
        here: inFront(null),
        ...(closed
          ? { closed, projects: [] }
          : {
              projects: projects.map(({ name, path }) => ({ name, folder: path })),
            }),
      };
    };
    const others = this.options
      .devices()
      .filter(
        (device) =>
          deviceRunsWork(device.kind) && !isPhone(device) && this.options.work.inReach(device.id),
      )
      .map(async (device): Promise<TerminalPlace> => {
        const place = { computer: device.id, name: device.name, here: inFront(device.id) };
        const closed = this.closedFor(device.id) ?? (this.takes(device.id) ? undefined : "older");
        if (closed) return { ...place, closed, projects: [] };
        const facts = await within(
          PLACES_WAIT_MS,
          this.order(device.id, PERSON_TERMINAL_PLACES_ORDER, asks) as Promise<TerminalPlaceFacts>,
        );
        if (facts?.off) return { ...place, closed: "policy", projects: [] };
        return { ...place, projects: facts ? named(facts) : [] };
      });
    const places = await Promise.all([own(), ...others]);
    return { places: places.sort((a, b) => Number(b.here) - Number(a.here)) };
  }

  list(): { terminals: PersonTerminal[] } {
    return {
      terminals: this.options.file.open().map(({ device: _device, ...terminal }) => {
        const closed = this.closedFor(terminal.computer);
        return {
          ...terminal,
          name: this.nameOf(terminal.computer) ?? terminal.name,
          ...(closed ? { closed } : {}),
        };
      }),
    };
  }

  private nameOf(computer: string): string | undefined {
    return computer === TERMINAL_HOME_ID
      ? this.options.homeName()
      : this.options.devices().find((device) => device.id === computer)?.name;
  }

  async open({ computer, ...ask }: PersonTerminalStart): Promise<PersonTerminalStarted> {
    const name = this.nameOf(computer);
    if (name === undefined) return { opened: false, words: m.terminalNotThere() };
    const closed =
      this.closedFor(computer) ??
      (computer === TERMINAL_HOME_ID || !this.options.work.inReach(computer) || this.takes(computer)
        ? undefined
        : "older");
    if (closed) return { opened: false, words: closedWords(closed, name) };
    // The window names the run: one another computer holds would carry its reads past that one's gate.
    const held = this.runs.get(ask.run) ?? this.options.routes.placeOf(ask.run);
    if (held !== undefined && held !== computer)
      throw new Error("Another computer already holds that terminal.");
    const view = askingView();
    const device = view
      ? this.options.devices().find((each) => each.id === view)?.name
      : this.options.homeName();
    this.know(ask.run, computer);
    let answer: PersonTerminalOpened;
    try {
      answer =
        computer === TERMINAL_HOME_ID
          ? await this.options.own.open(ask)
          : ((await this.order(computer, PERSON_TERMINAL_OPEN_ORDER, ask)) as PersonTerminalOpened);
    } catch (caught) {
      return { opened: false, words: missingYesWords(caught) };
    }
    if (!answer.opened) return { opened: false, words: refusalWords(answer.why, name) };
    const project = answer.terminal.home
      ? undefined
      : projectAt(this.options.projects(), answer.terminal.folder, computer === TERMINAL_HOME_ID);
    const terminal: OpenTerminal = {
      ...answer.terminal,
      computer,
      name,
      ...(device ? { device } : {}),
      ...(project ? { project } : {}),
    };
    this.keep(terminal);
    // A policy that came while the shell was starting had nothing to end yet.
    this.endAllOn(({ run }) => run === terminal.run);
    const { device: _device, ...shown } = terminal;
    return { opened: true, terminal: shown };
  }

  /** Records a terminal once, however often its open is asked. */
  private keep(terminal: OpenTerminal): void {
    if (this.options.file.open().some(({ run }) => run === terminal.run)) return;
    this.options.file.opened(terminal);
    this.options.emit({
      type: "terminal_opened",
      computer: terminal.name,
      folder: terminal.folder,
      home: terminal.home,
      ...(terminal.device ? { device: terminal.device } : {}),
    });
    this.follow(terminal);
    this.options.changed();
  }

  /** Terminals a computer holds that this home never heard open, such as one from before it moved here. */
  private async adopt(computer: string): Promise<void> {
    if (!this.takes(computer)) return;
    const name = this.nameOf(computer);
    if (name === undefined) return;
    const held = (await this.order(computer, PERSON_TERMINAL_LIST_ORDER)) as Omit<
      OpenTerminal,
      "computer" | "name"
    >[];
    for (const terminal of held) this.keep({ ...terminal, computer, name });
    this.endAllOn((terminal) => terminal.computer === computer);
  }

  /** The home's policy ends the terminals on other computers as it ends its own; one out of reach ends once it is back. */
  private endAllOn(which: (terminal: OpenTerminal) => boolean): void {
    if (!this.options.off()) return;
    for (const terminal of this.options.file.open())
      if (terminal.computer !== TERMINAL_HOME_ID && which(terminal))
        background.start(
          "end-terminal",
          this.endOn(terminal, true).catch(() => undefined),
        );
  }

  private know(run: string, computer: string): void {
    this.runs.delete(run);
    this.runs.set(run, computer);
    if (this.runs.size > RUNS_KNOWN) this.runs.delete(this.runs.keys().next().value as string);
    this.options.routes.place(run, computer);
  }

  /** Waits for a terminal's end, however long it takes and however often its computer's link drops. */
  private follow(terminal: OpenTerminal): void {
    const { run, computer } = terminal;
    if (this.following.has(run)) return;
    this.following.add(run);
    this.know(run, computer);
    runsWithTheApp(
      "follow-terminal",
      this.ended(computer, run).then((end) => {
        this.following.delete(run);
        // Another computer hears only End from this home's policy, and calls it closed.
        const policy = end.how === "closed" && this.options.off();
        if (!this.stopped) this.finish(terminal, policy ? { how: "policy" } : end);
      }),
    );
  }

  private async ended(computer: string, run: string): Promise<PersonTerminalEnd> {
    if (computer === TERMINAL_HOME_ID) return this.options.own.closed(run);
    while (!this.stopped && this.options.devices().some((device) => device.id === computer)) {
      try {
        return (await this.order(computer, PERSON_TERMINAL_CLOSED_ORDER, run)) as PersonTerminalEnd;
      } catch {
        await new Promise((again) =>
          setTimeout(again, this.options.askAgainMs ?? ASK_AGAIN_MS).unref(),
        );
      }
    }
    return { how: "lost" };
  }

  private finish(terminal: OpenTerminal, end: PersonTerminalEnd): void {
    this.options.file.ended(terminal.run);
    this.options.emit({
      type: "terminal_ended",
      computer: terminal.name,
      folder: terminal.folder,
      home: terminal.home,
      ...(terminal.device ? { device: terminal.device } : {}),
      startedAt: terminal.startedAt,
      end,
    });
    this.options.changed();
  }

  async end(run: string, sure: boolean): Promise<PersonTerminalEnded> {
    const terminal = this.options.file.open().find((each) => each.run === run);
    if (!terminal) return { ended: true };
    // A window that may not see what runs there still ends it, told only that something may.
    const unnamed = { ended: false, running: null } as const;
    if (!sure && this.closedFor(terminal.computer)) return unnamed;
    const answer = await this.endOn(terminal, sure);
    return !answer.ended && this.closedFor(terminal.computer) ? unnamed : answer;
  }

  private async endOn(
    { run, computer }: OpenTerminal,
    sure: boolean,
  ): Promise<PersonTerminalEnded> {
    return computer === TERMINAL_HOME_ID
      ? this.options.own.end(run, sure)
      : ((await this.order(computer, PERSON_TERMINAL_END_ORDER, {
          run,
          sure,
        })) as PersonTerminalEnded);
  }

  /** Runs one exchange with a terminal, refused before and after when it is the person's and closed to this window. */
  private async gated<T>(run: string, exchange: () => Promise<T>): Promise<T> {
    const computer = this.runs.get(run);
    if (computer === undefined) return exchange();
    const refuseClosed = () => this.refuseClosed(computer, this.nameOf(computer) ?? computer);
    refuseClosed();
    const answer = await exchange();
    refuseClosed();
    return answer;
  }

  read(ask: TerminalRead): Promise<TerminalAnswer> {
    return this.gated(ask.run, () =>
      this.options.routes
        .read(ask)
        .catch((caught) => ({ state: "refused", words: missingYesWords(caught) })),
    );
  }

  type(ask: TerminalTyped): Promise<TerminalKeys> {
    return this.gated(ask.run, () => this.options.routes.type(ask).catch(notTaken));
  }

  resize(ask: TerminalResize): Promise<TerminalKeys> {
    return this.gated(ask.run, () => this.options.routes.resize(ask).catch(notTaken));
  }

  isOn(computer: string | null): boolean {
    return this.options.file.isOn(computer ?? TERMINAL_HOME_ID);
  }

  /** Turns Terminal from your other devices; false for a computer that runs no work, or a file nothing could read. */
  setOn(computer: string | null, on: boolean): boolean {
    const id = computer ?? TERMINAL_HOME_ID;
    const name = this.nameOf(id);
    const runsWork =
      computer === null ||
      this.options.devices().some((each) => each.id === computer && deviceRunsWork(each.kind));
    if (this.options.file.unreadable || !runsWork || name === undefined) return false;
    if (this.options.file.isOn(id) === on) return true;
    this.options.file.set(id, on);
    const view = askingView();
    const changedOn = view && this.options.devices().find((device) => device.id === view)?.name;
    this.options.emit({
      type: "device_terminal",
      ...(computer === null ? {} : { deviceId: computer }),
      name,
      on,
      ...(changedOn ? { changedOn } : {}),
    });
    this.options.changed();
    return true;
  }

  policyChanged(): void {
    this.options.own.policyChanged();
    this.endAllOn(() => true);
    this.options.changed();
  }

  /** Ends this computer's own terminals, as the app quits; the next start writes their ends. */
  dispose(): void {
    this.stopped = true;
    this.stopHearing();
    this.options.own.dispose();
    this.options.routes.dispose();
  }
}

/** What is missing where a computer waits for its person's yes; anything else is thrown on. */
function missingYesWords(caught: unknown): string {
  const yes = localYesRefusalOf(caught);
  if (!yes) throw caught;
  const words = yes.refusal.state === "waiting" ? m.localYesWaitingOn : m.localYesRefusedOn;
  return words({ computer: yes.refusal.computer });
}

function notTaken(caught: unknown): TerminalKeys {
  return { ok: false, refused: missingYesWords(caught) };
}

function closedWords(closed: "switch" | "policy" | "older", computer: string): string {
  switch (closed) {
    case "switch":
      return m.terminalClosedSwitch({ computer });
    case "policy":
      return m.terminalClosedPolicy({ computer });
    case "older":
      return m.terminalClosedOlder({ computer });
  }
}

export function refusalWords(why: PersonTerminalRefusal, computer: string): string {
  switch (why) {
    case "off":
      return m.terminalClosedPolicy({ computer });
    case "full":
      return m.terminalFull({ computer });
    case "folder-missing":
      return m.terminalFolderMissing({ computer });
    case "no-terminal":
      return m.terminalNoShell({ computer });
  }
}

function projectAsk({ id, path, origin }: Project): TerminalProjectAsk {
  const under = relative(homedir(), path);
  return {
    id,
    folder: path,
    ...(under && !under.startsWith("..") && !under.includes(":")
      ? { underHome: under.split(sep).join("/") }
      : {}),
    ...(origin ? { origin } : {}),
  };
}

/**
 * The project whose folder a computer named: the one at that very path, or on
 * another computer, whose home folder may differ, the one whose path from the
 * home folder matches the most of it.
 */
function projectAt(
  projects: readonly Project[],
  folder: string,
  onHome: boolean,
): string | undefined {
  const exact = projects.find(({ path }) => path === folder);
  if (exact || onHome) return exact?.name;
  const there = folder.replaceAll("\\", "/");
  return projects
    .map((project) => ({ name: project.name, under: projectAsk(project).underHome ?? "" }))
    .filter(({ under }) => under && there.endsWith(`/${under}`))
    .sort((a, b) => b.under.length - a.under.length)[0]?.name;
}

async function within<T>(ms: number, work: Promise<T>): Promise<T | undefined> {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<undefined>((resolve) => {
    timer = setTimeout(resolve, ms, undefined);
    timer.unref();
  });
  return Promise.race([work.catch(() => undefined), late]).finally(() => clearTimeout(timer));
}
