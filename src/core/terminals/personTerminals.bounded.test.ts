import { homedir } from "node:os";
import { TERMINALS_PER_COMPUTER } from "@shared/personTerminals";
import { expect, it } from "vitest";
import { PersonTerminals } from "./personTerminals";
import type { PtyExit, PtyProcess } from "./pty";
import type { Terminals } from "./terminals";

// The rules (docs/terminals.md, "Your own terminals" and "Who may use one"):
// one computer never runs more than 8 of the person's terminals, the ones
// still starting among them; one ask opens one shell, however often it is
// asked; and once a policy turns the terminal off, none stays open. Every
// order of the steps below, up to STEPS of them, runs on the real owner from
// one short of the limit; only the screen that draws each shell is left out.

const STEPS = 5;
const AT_ONCE = 200;
const ACTS = [
  "asks for another",
  "asks for the last again",
  "a shell starts",
  "the oldest exits",
  "ends the newest",
  "the policy turns it off",
  "the policy lets it on",
] as const;
type Act = (typeof ACTS)[number];

function* orders(steps: number): Generator<Act[]> {
  if (!steps) yield [];
  else for (const act of ACTS) for (const rest of orders(steps - 1)) yield [act, ...rest];
}

type Shell = { run: string; live: boolean; exit: (exit: PtyExit) => void };

/** What the owner asks of the screens, with nothing drawn. */
function screens(): Terminals {
  const held = new Map<string, { process: PtyProcess; ended: Promise<unknown> }>();
  return {
    open: async (run: string, size: never, spawn: (size: never) => Promise<PtyProcess>) => {
      const process = await spawn(size);
      held.set(run, {
        process,
        ended: new Promise((end) =>
          process.onExit(({ exitCode }) => end({ status: "ran", exit: exitCode })),
        ),
      });
    },
    ended: (run: string) => held.get(run)?.ended,
    kill: (run: string) => held.get(run)?.process.kill(),
  } as unknown as Terminals;
}

async function play(order: readonly Act[]): Promise<string | undefined> {
  const shells: Shell[] = [];
  const waiting: (() => void)[] = [];
  let holds = false;
  let off = false;
  let asking = "";
  let spawned: () => void = () => {};
  const person = new PersonTerminals(screens(), {
    off: () => off,
    env: () => ({ SHELL: "/bin/sh", PATH: "/usr/bin:/bin" }),
    inFront: async () => "",
    spawn: async () => {
      const shell: Shell = { run: asking, live: true, exit: () => {} };
      shells.push(shell);
      const held = holds && new Promise<void>((start) => waiting.push(start));
      spawned();
      await held;
      return {
        write: () => {},
        onData: () => {},
        onExit: (hear: Shell["exit"]) => {
          shell.exit = (exit) => {
            shell.live = false;
            hear(exit);
          };
        },
        resize: () => {},
        kill: () => shell.exit({ exitCode: 0, signal: 1 }),
        pause: () => {},
        resume: () => {},
      } as unknown as PtyProcess;
    },
  });
  const ask = async (run: string) => {
    asking = run;
    const started = new Promise<void>((hear) => {
      spawned = hear;
    });
    const opened = person.open({ run, folder: homedir(), cols: 20, rows: 4 });
    // A repeat answers with the ask it repeats, which may still wait for its shell.
    const repeats = shells.some((shell) => shell.run === run);
    await Promise.race([opened, started, ...(repeats ? [settle()] : [])]);
  };
  for (let at = 1; at < TERMINALS_PER_COMPUTER; at++) await ask(`run-${at}`);
  await settle();
  holds = true;
  let last = TERMINALS_PER_COMPUTER - 1;
  for (const [step, act] of order.entries()) {
    if (act === "asks for another") await ask(`run-${++last}`);
    else if (act === "asks for the last again") await ask(`run-${last}`);
    else if (act === "a shell starts") waiting.shift()?.();
    else if (act === "the oldest exits") shells.find(({ live }) => live)?.exit({ exitCode: 0 });
    else if (act === "ends the newest") {
      const newest = person.list().at(-1);
      if (newest) await person.end(newest.run, true);
    } else {
      off = act === "the policy turns it off";
      person.policyChanged();
    }
    await settle();
    const said = `${order.slice(0, step + 1).join(", ")}:`;
    const live = shells.filter((shell) => shell.live);
    if (live.length > TERMINALS_PER_COMPUTER) return `${said} ${live.length} shells at once`;
    if (new Set(shells.map(({ run }) => run)).size !== shells.length)
      return `${said} one ask started two shells`;
    if (off && person.list().length) return `${said} open under a policy that turns it off`;
  }
  return undefined;
}

/** Every answer already on its way lands. */
async function settle(): Promise<void> {
  for (let turn = 0; turn < 4; turn++) await new Promise((next) => setImmediate(next));
}

it("never runs a ninth terminal or opens one ask twice, and leaves none open under a policy, in every order of five steps", async () => {
  let played = 0;
  let batch: Promise<string | undefined>[] = [];
  const land = async () => {
    for (const wrong of await Promise.all(batch)) expect(wrong).toBeUndefined();
    batch = [];
  };
  for (const order of orders(STEPS)) {
    batch.push(play(order));
    played++;
    if (batch.length === AT_ONCE) await land();
  }
  await land();
  expect(played).toBe(ACTS.length ** STEPS);
}, 120_000);
