/**
 * Outside report #346: an earlier card of a task was put off with a Not
 * until choice; later the same task reported a heavy local job queued with a
 * check-back, the job failed, and the check-back time passed with no wake,
 * no stall notice and no Heartbeat entry, so the task stayed silent for
 * hours. The reporter expected the earlier card's delay not to stop the
 * task's own recovery. The put-off holds the task as the captain's only
 * until the task moves on its own after the click; the turn that only hears
 * the choice leaves it holding (putOffs.test.ts owns that).
 *
 * Each case drives a real CrewSupervisor through the crew harness on the
 * host's one clock, with the watchdog ticking each minute, as the
 * reproduction did: the crewmate's card goes up and the captain puts it off
 * until tomorrow; twenty minutes later the first mate steers the task on, it
 * reports a check-back of 30 minutes on a heavy job, and the job fails at 12
 * minutes, by one of the three ways the reproduction found silent.
 */
import type { Card } from "@shared/cards";
import { describe, expect, it } from "vitest";
import { endTurn, fakeCrewTimersEachTest } from "../../../tests/helpers/crewHarness";
import {
  idleLadderHarness,
  idleWakes,
  minutes,
  settle,
} from "../../../tests/helpers/idleLadderHarness";
import { stallCardId } from "./idleLadder";
import { standingWork } from "./standingWork";
import { Ticker } from "./ticker";

fakeCrewTimersEachTest();

const HEAVY = "infinitary-load-axi run --processors 8 --memory-mib 12000 -- pnpm test:unit";

/**
 * How the job's failure reaches the task: `timer` never reaches its lane,
 * so only the check-back's time is left; `job-exit` reaches the lane and
 * that turn ends with no next look; `job-exit-then-report` also reports the
 * failure without a check-back.
 */
type Path = "timer" | "job-exit" | "job-exit-then-report";

describe("a put-off card after its task moves on its own (#346)", () => {
  const { clock, hostClock, stopped } = idleLadderHarness();

  /**
   * A stopped crewmate whose card the captain put off until tomorrow, its
   * turn hearing the choice ended. `watch` false leaves the watchdog off, so
   * no stall card stands before the Heartbeat reads.
   */
  async function withPutOff(extras: Parameters<typeof stopped>[0], watch: boolean) {
    const h = await stopped(extras);
    const ticker = new Ticker({ now: hostClock, timers: { repeat: () => 0, cancel: () => {} } });
    if (watch) h.supervisor.watch.startWatchdog(ticker);
    const tickAt = async (at: number) => {
      clock.now = at;
      ticker.tick();
      await settle();
      await settle();
    };

    await h.supervisor.steer.steerCrewmate(h.taskId, "Ask the captain before shipping.");
    await settle();
    await h.specs[0]?.onCard?.({
      title: "Ship the settings change now?",
      body: "<p>It can wait for its moment.</p>",
      actions: [
        { id: "ship", label: "Ship it", default: true },
        {
          id: "later",
          label: "Not until tomorrow",
          until: { kind: "date", at: clock.now + minutes(24 * 60) },
        },
      ],
    });
    await settle();
    await endTurn(h.crewmate, h.taskId, "Asked the captain.");
    const card = h.cards().find((entry) => entry.title === "Ship the settings change now?") as Card;
    clock.now += minutes(5);
    h.supervisor.cardActions.act(card.id, "later");
    await settle();
    if (h.tasks.get(h.taskId)?.activity === "running")
      await endTurn(h.crewmate, h.taskId, "Understood, the card waits until tomorrow.");
    expect(h.supervisor.cards.putOffs.forTask(h.taskId)).toHaveLength(1);
    // Only the choice's own turn so far: the put-off still holds the task.
    expect(h.supervisor.waits.witnesses(h.taskId, clock.now).putOff).toBe("wait");
    return { h, tickAt };
  }

  async function putOffThenOwnWork(path: Path, watch = true) {
    let running = false;
    let jobStart = 0;
    const { h, tickAt } = await withPutOff(
      {
        hasRunningJobs: () => running,
        oldestRunningJob: () =>
          running ? { jobId: "heavy-1", command: HEAVY, startedAt: jobStart } : undefined,
      },
      watch,
    );

    clock.now += minutes(20);
    await h.supervisor.steer.steerCrewmate(h.taskId, "Run the heavy unit suite next.");
    await settle();
    running = true;
    jobStart = clock.now;
    const sortsBefore = h.sorts.length;
    h.specs[0]?.onReport?.("The heavy unit suite is queued in the load line.", undefined, {
      checkBack: { minutes: 30, waitingFor: "the heavy unit suite queued in the load line" },
    });
    await endTurn(h.crewmate, h.taskId);
    const reportedAt = clock.now;
    const opsBefore = h.ops.length;

    if (path === "timer") {
      clock.now = reportedAt + minutes(12);
      running = false;
    } else {
      await tickAt(reportedAt + minutes(12));
      running = false;
      h.supervisor.watch.deliverJobEnd({
        jobId: "heavy-1",
        ownerId: h.taskId,
        command: HEAVY,
        exitCode: 1,
        durationMs: minutes(12),
        tail: "FAIL  12 tests failed",
      });
      await settle();
      await settle();
      if (path === "job-exit-then-report")
        h.specs[0]?.onReport?.(
          "The heavy suite failed; I will look at the failures.",
          undefined,
          {},
        );
      await endTurn(h.crewmate, h.taskId, "The heavy suite failed.");
    }

    const heartbeatLists = () =>
      standingWork(
        { tasks: h.tasks, inbox: h.inbox, waits: h.supervisor.waits },
        clock.now,
      ).rows.some((row) => row.taskId === h.taskId);
    if (!watch) {
      clock.now = reportedAt + minutes(3 * 60);
      return { listed: heartbeatLists() };
    }
    for (let minute = 13; minute <= 8 * 60; minute += 1) {
      await tickAt(reportedAt + minutes(minute));
      if (h.tasks.get(h.taskId)?.activity === "running") await endTurn(h.crewmate, h.taskId);
    }
    return {
      putOff: h.supervisor.waits.witnesses(h.taskId, clock.now).putOff,
      kept: h.supervisor.cards.putOffs.forTask(h.taskId).length,
      rules: h.sorts
        .slice(sortsBefore)
        .filter((row) => row.taskId === h.taskId)
        .map((row) => row.rule),
      idleWakes: idleWakes(h.ops.slice(opsBefore)).length,
      stallCard: h.cards().some((shown) => shown.id === stallCardId(h.taskId)),
    };
  }

  for (const path of ["timer", "job-exit", "job-exit-then-report"] as const)
    it(`wakes the first mate and raises the stall card when the job fails by ${path}`, async () => {
      const result = await putOffThenOwnWork(path);
      // The put-off no longer holds the task, though its card still comes back at its moment.
      expect(result.putOff).toBeUndefined();
      expect(result.kept).toBe(1);
      expect(result.rules).not.toContain("put-off");
      expect(result.idleWakes).toBeGreaterThan(0);
      expect(result.stallCard).toBe(true);
    }, 120_000);

  it("lists the task on the Heartbeat once it sits idle past the idle row's two hours", async () => {
    // The job's end cleared the check-back, so no wait of its own stands.
    const result = await putOffThenOwnWork("job-exit", false);
    expect(result.listed).toBe(true);
  }, 120_000);

  it("wakes the first mate on a plain report after the first mate steered the task on", async () => {
    const { h } = await withPutOff({}, true);
    clock.now += minutes(20);
    await h.supervisor.steer.steerCrewmate(h.taskId, "Write the migration's test meanwhile.");
    await settle();
    const sortsBefore = h.sorts.length;
    h.specs[0]?.onReport?.(
      "I wrote the migration's test; nothing else is left to do now.",
      undefined,
      {},
    );
    await endTurn(h.crewmate, h.taskId);
    expect(h.supervisor.waits.witnesses(h.taskId, clock.now).putOff).toBeUndefined();
    const rules = h.sorts.slice(sortsBefore).filter((row) => row.taskId === h.taskId);
    expect(rules.map((row) => row.rule)).not.toContain("put-off");
  }, 120_000);
});
