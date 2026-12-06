/**
 * The rule behind the captain's "shouldn't queued starts still go through
 * first mate?" and their answer "Start as is, with Activity saying no
 * directions were applied" (INF-9500's plan, part queued-start-go), as a
 * bounded check on a real CrewSupervisor through the crew harness:
 *
 *   No task's first start reaches placement without a go - the captain's
 *   Start or queue, the first mate's start, or the start as is that stands in
 *   when the first mate cannot answer, ends its turn without starting or
 *   holding it, or its turn fails, breaks or loses the ask - and a task the
 *   first mate held never starts; reviews and program parts follow their
 *   builder or program and wait for no one.
 *
 * Every case up to the bound: six ways a start comes (the ready sweep on
 * when-ready work, on work a close unblocked and on a set start time, the
 * captain's Start, the captain's queue, the first mate's start), four kinds
 * of task (fresh, a program's part, a review, one that already had a go),
 * the first mate able to answer or not, and six ends of its turn.
 * "Reaches placement" is the claim that hands the task to a crewmate; the
 * go each case gave is tracked from the moves the case itself made.
 */
import { describe, expect, it, vi } from "vitest";
import {
  fakeCrewmate,
  fakeCrewTimersEachTest,
  setup,
  tick,
} from "../../../tests/helpers/crewHarness";
import { FIRSTMATE_RECIPIENT } from "../storage/inboxStore";
import { seedTask } from "../tasks/seedTask";

fakeCrewTimersEachTest();

const ORIGINS = [
  "when-ready",
  "unblocked",
  "at-time",
  "captain-start",
  "captain-queue",
  "firstmate-start",
] as const;
const FLAVORS = ["fresh", "program-part", "review", "earlier-go"] as const;
const SEATS = ["answers", "cannot"] as const;
const TURNS = ["start_now", "hold", "clean", "failed", "broke", "lost"] as const;

type Case = {
  origin: (typeof ORIGINS)[number];
  flavor: (typeof FLAVORS)[number];
  seat: (typeof SEATS)[number];
  turn: (typeof TURNS)[number];
};

const CASES: Case[] = ORIGINS.flatMap((origin) =>
  FLAVORS.flatMap((flavor) =>
    SEATS.flatMap((seat) => TURNS.map((turn) => ({ origin, flavor, seat, turn }))),
  ),
);

async function run(c: Case): Promise<string[]> {
  const ctx = setup(fakeCrewmate());
  const { supervisor, tasks, inbox } = ctx;
  supervisor.setFirstmateHooks({
    notifyOp: (wake, origin, ref) => inbox.enqueueWake(FIRSTMATE_RECIPIENT, wake, origin, ref),
    firstmateCannotAnswer: () => (c.seat === "cannot" ? "your first mate is paused" : undefined),
    retryConverse: vi.fn(),
  });
  const exempt = c.flavor === "program-part" || c.flavor === "review";
  // A seat that cannot answer is the start as is from the first moment.
  let go = c.flavor === "earlier-go" || c.seat === "cannot";
  let held = false;
  const broken: string[] = [];
  const claim = tasks.starts.claimForDispatch.bind(tasks.starts);
  vi.spyOn(tasks.starts, "claimForDispatch").mockImplementation((...args) => {
    if (args[0] === "build" && !exempt && !go) broken.push("reached placement with no go");
    if (args[0] === "build" && held) broken.push("a held task reached placement");
    return claim(...args);
  });
  const sweep = async () => {
    await supervisor.watch.sweepGates(Date.now());
    await tick();
  };

  const swept = c.origin === "when-ready" || c.origin === "unblocked" || c.origin === "at-time";
  const blocked = c.origin === "unblocked" || c.origin === "captain-queue";
  if (blocked)
    seedTask(tasks, {
      id: "fixture",
      title: "Fix the fixture",
      status: "queued",
      startPolicy: "on-request",
    });
  seedTask(tasks, {
    id: "build",
    title: "Ship the gauge",
    status: "queued",
    startPolicy: swept ? "when-ready" : "on-request",
    ...(blocked ? { blockedBy: ["fixture"] } : {}),
    ...(c.origin === "at-time" ? { gate: { kind: "at-time", until: Date.now() - 1 } } : {}),
    ...(c.flavor === "review" ? { shape: { kind: "review" } } : {}),
    ...(c.flavor === "program-part"
      ? { shape: { kind: "unclear", program_part: { call: 0, hash: "h0", label: "part" } } }
      : {}),
  });
  if (c.flavor === "earlier-go")
    tasks.starts.recordGo("build", "firstmate", { text: "an earlier go" }, false);

  if (c.origin === "captain-start") {
    go = true;
    supervisor.hostOps.runTaskOp("build", "start-task");
  } else if (c.origin === "captain-queue") {
    go = true;
    supervisor.hostOps.runTaskOp("build", "queue-task");
    tasks.close("fixture", { status: "done", reason: "finished", actor: "host", text: "done" });
  } else if (c.origin === "firstmate-start") {
    go = true;
    await supervisor.starts.startQueuedNow("build");
  } else if (c.origin === "unblocked") {
    tasks.close("fixture", { status: "done", reason: "finished", actor: "host", text: "done" });
  }
  await sweep();

  const row = inbox
    .allFor(FIRSTMATE_RECIPIENT)
    .find(
      (entry) =>
        entry.ref === "build" &&
        ["ready-start", "captain-start"].includes((entry.facts as { kind?: string }).kind ?? ""),
    );
  const ready = (row?.facts as { kind?: string } | undefined)?.kind === "ready-start";
  if (row) {
    if (c.turn === "start_now") {
      go = true;
      await supervisor.starts.startQueuedNow("build");
    } else if (c.turn === "hold") {
      tasks.updateFields("build", { startPolicy: "on-request" }, "firstmate");
      // Only the ready sweep's start may be held; the captain's Start is never declined.
      held = ready && !go;
      if (!held) go = true;
      supervisor.hostOps.firstmateTurnEnded([row.id], "clean");
    } else if (c.turn === "lost") {
      go = true;
      inbox.ack([row.id]);
      supervisor.reconcileCutOffs();
    } else {
      go = true;
      supervisor.hostOps.firstmateTurnEnded([row.id], c.turn);
    }
  }
  await sweep();
  await sweep();

  const status = tasks.get("build")?.status;
  if (held && status !== "open") broken.push(`a held task is ${status}`);
  if (!held && c.origin !== "captain-queue" && status !== "active")
    broken.push(`it never started (${status})`);
  if (c.origin === "captain-queue" && status !== "active")
    broken.push(`queued work never started (${status})`);
  if (exempt && ready) broken.push("an exempt start waited for the first mate");
  await supervisor.disposeAll();
  return broken;
}

describe("a queued task's first start reaches placement only on a go", () => {
  it(`holds in every one of the ${CASES.length} cases`, async () => {
    const failures: string[] = [];
    for (const c of CASES) {
      const broken = await run(c);
      if (broken.length)
        failures.push(`${c.origin} / ${c.flavor} / ${c.seat} / ${c.turn}: ${broken.join("; ")}`);
    }
    expect(failures).toEqual([]);
  }, 300_000);
});
