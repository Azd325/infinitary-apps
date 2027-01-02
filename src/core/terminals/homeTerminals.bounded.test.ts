import { join } from "node:path";
import type { DeviceView } from "@shared/devices";
import {
  PERSON_TERMINAL_CLOSED_ORDER,
  PERSON_TERMINAL_END_ORDER,
  PERSON_TERMINAL_OPEN_ORDER,
} from "@shared/personTerminals";
import { TERMINAL_HOME_ID } from "@shared/terminalStep";
import { expect, it } from "vitest";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { asAView } from "../askedFromAView";
import { OPEN_TERMINAL } from "../connection/openTerminalCompatibility";
import { HomeTerminals, type HomeTerminalsOptions } from "./homeTerminals";
import { TerminalFile } from "./terminalFile";

// The rule (docs/terminals.md, "Who may use one"): while a computer's Terminal
// from your other devices is off, or a policy turns the terminal off, a window
// it closes gets nothing read, typed or opened there, not even by a read that
// began before; the switch never closes the window on that very computer. Every
// case below runs on the real gate: each computer, window and use, with each way
// it is turned off, before the use or while it waits.

const BOX = "box";
const COMPUTERS = [TERMINAL_HOME_ID, BOX];
/** Each window, and the one computer it stands in front of. */
const WINDOWS = [
  { says: "the first mate's own window", view: undefined, at: TERMINAL_HOME_ID },
  { says: "another sign-in's window on that computer", view: "same-mac", at: TERMINAL_HOME_ID },
  { says: "the other computer's own window", view: BOX, at: BOX },
  { says: "a window on a third device", view: "laptop", at: undefined },
  { says: "a window whose device went unnamed", view: "", at: undefined },
];
const USES = ["read", "type", "resize", "open", "end"] as const;
const OFF = ["nothing", "switch", "policy", "both"] as const;
const WHEN = ["before", "during"] as const;
/** A step's run, which the other computer holds. */
const STEP = "a step";
const SECRET = "what the shell showed";

const device = (id: string, more: Partial<DeviceView> = {}): DeviceView =>
  ({ id, name: id, kind: "work", pairedAt: 1, inReach: true, runs: [], ...more }) as DeviceView;
const DEVICES = [device(BOX), device("laptop"), device("same-mac", { onThisMac: true })];

async function gate() {
  const file = await TerminalFile.open(join(scratchDir("infinitary-gate-"), "terminals.json"));
  const shell = { folder: "/srv", home: false, shell: "zsh", startedAt: 1 };
  file.opened({ ...shell, run: BOX, computer: BOX, name: BOX });
  let policy = false;
  const placed = new Map([[STEP, BOX]]);
  let reached = 0;
  let inside: () => void = () => {};
  let answer: () => void = () => {};
  const exchange = async <T>(value: T): Promise<T> => {
    reached++;
    const waits = new Promise<void>((go) => {
      answer = go;
    });
    inside();
    await waits;
    return value;
  };
  const never = new Promise<never>(() => {});
  const opened = (run: string) => ({ opened: true, terminal: { ...shell, run } });
  const terminals = new HomeTerminals({
    own: {
      open: ({ run }: { run: string }) =>
        run === TERMINAL_HOME_ID ? Promise.resolve(opened(run)) : exchange(opened(run)),
      end: (_run: string, sure: boolean) =>
        exchange(sure ? { ended: true } : { ended: false, running: SECRET }),
      closed: () => never,
      policyChanged: () => {},
      dispose: () => {},
    } as unknown as HomeTerminalsOptions["own"],
    routes: {
      read: () => exchange({ text: SECRET }),
      type: () => exchange({ ok: true }),
      resize: () => exchange({ ok: true }),
      place: (run: string, computer: string) => placed.set(run, computer),
      placeOf: (run: string) => placed.get(run),
      dispose: () => {},
    } as unknown as HomeTerminalsOptions["routes"],
    file,
    devices: () => DEVICES,
    work: {
      version: () => ({ changes: [OPEN_TERMINAL] }),
      inReach: () => true,
      onWorkDevice: () => () => {},
      ask: (_computer: string, channel: string, [ask]: [{ run: string; sure?: boolean }]) => {
        if (channel === PERSON_TERMINAL_CLOSED_ORDER) return never;
        if (channel === PERSON_TERMINAL_OPEN_ORDER) return exchange(opened(ask.run));
        if (channel === PERSON_TERMINAL_END_ORDER)
          return exchange(ask.sure ? { ended: true } : { ended: false, running: SECRET });
        throw new Error(channel);
      },
    } as unknown as HomeTerminalsOptions["work"],
    homeName: () => "home",
    projects: () => [],
    off: () => policy,
    emit: () => {},
    changed: () => {},
  });
  await terminals.open({ run: TERMINAL_HOME_ID, computer: TERMINAL_HOME_ID, cols: 20, rows: 4 });
  return {
    terminals,
    reached: () => reached,
    /** Resolves once a use passed the gate and waits on the shell. */
    inside: () =>
      new Promise<void>((hear) => {
        inside = hear;
      }),
    answer: () => answer(),
    turnOff: (computer: string, off: (typeof OFF)[number]) => {
      if (off !== "nothing" && off !== "policy") file.set(computer, false);
      if (off !== "nothing" && off !== "switch") policy = true;
    },
  };
}

it("shows, types and opens nothing for a window the switch or a policy closes, in every case", async () => {
  let tried = 0;
  for (const computer of COMPUTERS)
    for (const { says, view, at } of WINDOWS)
      for (const use of USES)
        for (const off of OFF)
          for (const when of WHEN) {
            tried++;
            const said = `${says} asks to ${use} on ${computer}, ${off} turned off ${when}`;
            const held = await gate();
            const { terminals } = held;
            if (when === "before") held.turnOff(computer, off);
            const run = computer;
            const does = () => {
              if (use === "read") return terminals.read({ run, from: 0 } as never);
              if (use === "type") return terminals.type({ run, data: "x" } as never);
              if (use === "resize") return terminals.resize({ run, cols: 9, rows: 9 } as never);
              if (use === "end") return terminals.end(run, false);
              return terminals.open({ run: "new", computer, cols: 20, rows: 4 });
            };
            const inside = held.inside();
            const answered = Promise.resolve(view === undefined ? does() : asAView(does, { view }))
              .then((value) => JSON.stringify(value))
              .catch((error: Error) => `refused: ${error.message}`);
            await Promise.race([inside, answered]);
            if (when === "during") held.turnOff(computer, off);
            held.answer();
            const answer = await answered;

            const closed =
              off === "policy" || off === "both" || (off === "switch" && at !== computer);
            // A shell still starting there when the home's policy came is ended once it opens.
            const ends =
              use === "open" && computer === BOX && (off === "policy" || off === "both") ? 1 : 0;
            if (closed && when === "before") expect(held.reached(), said).toBe(0);
            else expect(held.reached(), said).toBe(1 + ends);
            if (use === "end") {
              // End stays, and names what runs only to a window that may see it.
              expect(answer.includes(SECRET), said).toBe(!closed);
              continue;
            }
            if (use === "open") {
              expect(answer.includes('"opened":true'), said).toBe(!(closed && when === "before"));
              continue;
            }
            expect(answer.startsWith("refused"), said).toBe(closed);
            expect(answer.includes(SECRET), said).toBe(use === "read" && !closed);
          }
  expect(tried).toBe(COMPUTERS.length * WINDOWS.length * USES.length * OFF.length * WHEN.length);
});

// A window names the run it opens. One another computer already holds would
// take that run's reads and keys past the gate of the computer it is on.
it("opens nothing under a run another computer holds, which stays closed to the window", async () => {
  for (const [run, on] of [
    [TERMINAL_HOME_ID, TERMINAL_HOME_ID],
    [BOX, BOX],
    [STEP, BOX],
  ] as const)
    for (const { says, view } of WINDOWS) {
      const elsewhere = COMPUTERS.find((computer) => computer !== on) as string;
      const { terminals, reached, inside, turnOff } = await gate();
      const from = <T>(does: () => T): T => (view === undefined ? does() : asAView(does, { view }));
      const started = inside().then(() => "a shell");
      const opened = from(() => terminals.open({ run, computer: elsewhere, cols: 20, rows: 4 }));
      await expect(
        Promise.race([opened, started]),
        `${says} opens ${run} on ${elsewhere}`,
      ).rejects.toThrow();
      expect(reached()).toBe(0);
      if (run === STEP || WINDOWS.find((each) => each.says === says)?.at === on) continue;
      turnOff(on, "switch");
      await expect(from(() => terminals.read({ run, from: 0 } as never))).rejects.toThrow();
      expect(reached()).toBe(0);
    }
});
