import { expect, it, vi } from "vitest";
import type { HostChildProcess } from "../host";
import { openInMemoryDatabase } from "../storage/db";
import type { PanelChildMessage } from "./panelProtocol";
import { type PanelClock, PanelRuntimes } from "./panelRuntimes";
import { type PanelRuntimeIdentity, PanelStops } from "./panelStops";

// Every order of four events in one test (docs/test-cohorts/panel-restarts.md).
vi.setConfig({ testTimeout: 30_000 });

/**
 * #2766's rule, in the approved plan's words: a person's own live panel whose
 * background process ends without its own code ending it starts again by
 * itself in the same launch, after 5, 15 and 60 seconds, at most 3 automatic
 * starts per panel in any 24 hours; the next end in that time stays stopped
 * until Retry or the next launch. An end by its own code starts nothing,
 * Retry ends a wait and resets the count, and the panels switch going off and
 * a quit end a wait.
 *
 * Bounded: every order of up to 4 of the events below, after 0 to 3 automatic
 * starts, over the real owner and stop record with a stand-in process that
 * gives Electron's number, 15, for both kinds of end.
 */
const LENGTH = 4;
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const PANEL: PanelRuntimeIdentity = { source: "yours", id: "m", runtime: "live", version: "v1" };

const EVENTS = [
  "ends from outside",
  "ends by its own code",
  "4 s",
  "a minute",
  "a day",
  "Retry",
  "switch off and on",
  "quit and start",
] as const;
type Event = (typeof EVENTS)[number];

class Clock implements PanelClock {
  t = 0;
  private timers = new Map<number, { at: number; fn: () => void }>();
  private ids = 0;
  now = () => this.t;
  wall = () => new Date(0);
  // The watch is no part of the rule: its interval never fires.
  setInterval = () => 0;
  clearInterval = () => {};
  setTimeout = (fn: () => void, ms: number) => {
    this.ids += 1;
    this.timers.set(this.ids, { at: this.t + ms, fn });
    return this.ids;
  };
  clearTimeout = (id: unknown) => {
    this.timers.delete(id as number);
  };
  advance(ms: number): void {
    const end = this.t + ms;
    for (;;) {
      const due = [...this.timers].filter(([, one]) => one.at <= end);
      const next = due.sort(([, a], [, b]) => a.at - b.at)[0];
      if (!next) break;
      this.timers.delete(next[0]);
      this.t = next[1].at;
      next[1].fn();
    }
    this.t = end;
  }
}

const db = openInMemoryDatabase();
const services = {
  store: { get: () => undefined, set: () => {}, delete: () => {}, list: () => [] },
  sql: async () => ({ refused: "sql_invalid" as const, message: "none" }),
  log: () => {},
};

/** Plays `events` and answers the first thing that broke the rule, or null. */
function play(events: readonly Event[]): string | null {
  const clock = new Clock();
  let end: ((own: boolean) => void) | null = null;
  const spawn = (): HostChildProcess => {
    let hear: (message: unknown) => void = () => {};
    let gone: (code: number) => void = () => {};
    const say = (message: PanelChildMessage) => hear(message);
    end = (own) => {
      end = null;
      if (own) say({ type: "exiting", code: 15 });
      gone(15);
    };
    return {
      pid: 1,
      postMessage: () => say({ type: "loaded", actions: [], background: [] }),
      onMessage: (listener) => {
        hear = listener;
      },
      onExit: (listener) => {
        gone = listener;
      },
      kill: () => {
        end = null;
        gone(15);
      },
    };
  };
  const automatic: number[] = [];
  const start = (on: PanelRuntimes) =>
    void on.start(PANEL, "/tmp/m.mjs", services).catch(() => undefined);
  const launch = (): PanelRuntimes => {
    const made = new PanelRuntimes({
      spawner: { spawn },
      stops: new PanelStops(db),
      clock,
      platform: "linux",
    });
    made.onStartAgain(() => {
      automatic.push(clock.t);
      start(made);
    });
    start(made);
    return made;
  };

  // What the rule expects, from its words: when the next automatic start is due, if one is.
  const expected: number[] = [];
  let counted: number[] = [];
  let due: number | null = null;
  const pass = (ms: number) => {
    const until = clock.t + ms;
    clock.advance(ms);
    if (due === null || due > until) return;
    expected.push(due);
    counted.push(due);
    due = null;
  };

  db.prepare("DELETE FROM panel_stops").run();
  let runtimes = launch();
  for (const [index, event] of events.entries()) {
    switch (event) {
      case "ends from outside": {
        if (!end) break;
        (end as (own: boolean) => void)(false);
        const before = counted.filter((at) => clock.t - at < DAY).length;
        due = before < 3 ? clock.t + ([5_000, 15_000, 60_000][before] as number) : null;
        break;
      }
      case "ends by its own code":
        if (end) (end as (own: boolean) => void)(true);
        break;
      case "4 s":
        pass(4_000);
        break;
      case "a minute":
        pass(MINUTE);
        break;
      case "a day":
        pass(DAY);
        break;
      case "Retry":
        if (end) break;
        runtimes.clear(PANEL);
        start(runtimes);
        counted = [];
        due = null;
        break;
      case "switch off and on":
        if (end) break;
        runtimes.endWaits();
        start(runtimes);
        due = null;
        break;
      case "quit and start":
        runtimes.disposeAll();
        runtimes = launch();
        counted = [];
        due = null;
        break;
    }
    const at = `after ${events.slice(0, index + 1).join(", ")}`;
    if (automatic.join() !== expected.join())
      return `started at [${automatic}], not [${expected}], ${at}`;
    const stop = runtimes.holding(PANEL);
    if ((stop === null) !== (end !== null)) return `running and its stop disagree ${at}`;
    if ((stop?.startsAgain === true) !== (due !== null)) return `its stop misnames the wait ${at}`;
  }
  // No wait is left behind, and none fires once the app quits.
  runtimes.disposeAll();
  clock.advance(DAY);
  return automatic.length === expected.length ? null : `started after a quit: ${events.join(", ")}`;
}

it("starts a panel ended from outside after 5, 15 and 60 s, at most 3 times in 24 hours, in every order of events", async () => {
  let orders = 0;
  for (let before = 0; before <= 3; before += 1) {
    const lead = Array.from({ length: before }, () => ["ends from outside", "a minute"] as const);
    for (let n = 0; n < EVENTS.length ** LENGTH; n += 1) {
      const order = Array.from(
        { length: LENGTH },
        (_, at) => EVENTS[Math.floor(n / EVENTS.length ** at) % EVENTS.length] as Event,
      );
      const broken = play([...lead.flat(), ...order]);
      if (broken) expect.fail(broken);
      orders += 1;
      // Lets the settled starts' promises go.
      if (orders % 500 === 0) await new Promise((resolve) => setImmediate(resolve));
    }
  }
  expect(orders).toBe(4 * EVENTS.length ** LENGTH);
});
