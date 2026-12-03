/**
 * A first-mate step stays listed until the first mate closes it (INF-8221's
 * approved plan, part 1, with the captain's step_reminder answer "Keep it
 * listed for the first mate, and on Heartbeat's list"; docs/task-graph.md,
 * "After-merge steps"). Each merge path files one open, on-request row of
 * the first mate's own per step, which nothing starts, which every first
 * mate context lists, and which only the first mate's settle_task done or a
 * drop removes. The rule the plan names for a machine check: each first-mate
 * step in a merged story has exactly one open row until the first mate
 * closes it, whatever path closed the change.
 */

import { registerViewFunctions } from "@core/storage/views";
import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";
import { setup as crewSetup, fakeCrewmate, tick } from "../../../tests/helpers/crewHarness";
import { freshDatabase } from "../../../tests/helpers/database";
import {
  decodeContext,
  fakeClockEachTest,
  setup as firstmateSetup,
  heldContext,
  toolsOf,
} from "../../../tests/helpers/firstmateHarness";
import {
  DIRECTION_STEP,
  declareFirstmateSteps,
  RULE_STEP,
} from "../../../tests/helpers/firstmateStepStory";
import { pickFrom, seededRandom } from "../../../tests/helpers/seededRandom";
import { settleWorld, standingApproval, TASK } from "../../../tests/helpers/settleHarness";
import { seedDelivery } from "../../../tests/helpers/taskDelivery";
import type { TaskRecord } from "../storage/taskRecords";
import { seedTask } from "../tasks/seedTask";
import { TaskService } from "../tasks/taskService";
import { seedProject } from "../workspace/seedProject";

fakeClockEachTest();

const stepRowsOf = (tasks: TaskService, origin: string) =>
  tasks.list().filter((record) => record.delivery?.firstmateStep?.origin === origin);

const openStepRowsOf = (tasks: TaskService, origin: string) =>
  tasks.delivery
    .openFirstmateSteps()
    .filter((row) => row.delivery?.firstmateStep?.origin === origin);

function merging() {
  const world = settleWorld();
  declareFirstmateSteps(world.tasks, TASK, [RULE_STEP, DIRECTION_STEP]);
  return world;
}

function filed() {
  const crew = crewSetup(fakeCrewmate());
  seedTask(crew.tasks, { id: "origin", title: "Repair batches", status: "idle" });
  declareFirstmateSteps(crew.tasks, "origin", [RULE_STEP, DIRECTION_STEP]);
  crew.tasks.close("origin", { status: "done", reason: "merged", actor: "host" });
  const [row] = openStepRowsOf(crew.tasks, "origin");
  if (!row) throw new Error("The merge should file the step's row.");
  return { ...crew, row };
}

describe("a first-mate step's row at the merge", () => {
  // Every path the plan's "Done when" names; each leaves one open row per step.
  const paths: [string, (world: ReturnType<typeof merging>) => Promise<unknown>][] = [
    [
      "the captain's click on the merge card, through the kept approval",
      async (world) => {
        seedDelivery(world.tasks, TASK, { mergeAuthorization: standingApproval() });
        await world.settle.reportCardSettle(TASK, "merge-pr");
      },
    ],
    [
      "a batch member's merge, closed by the host",
      (world) =>
        world.closing.closeTask(TASK, {
          status: "done",
          reason: "merged",
          actor: "host",
          delivery: { landedMode: "pr" },
        }),
    ],
    [
      "a land into the default branch",
      (world) =>
        world.closing.closeTask(TASK, {
          status: "done",
          reason: "landed",
          actor: "firstmate",
          delivery: { landedMode: "merge" },
        }),
    ],
    [
      "the first mate's own settle_task merge-pr",
      (world) => {
        world.live.autonomy = true;
        return world.settle.settleTaskDetailed(TASK, "merge-pr");
      },
    ],
    [
      "a merge that leaves its task open",
      async (world) =>
        world.settle.finishContinued(TASK, undefined, {
          ok: true,
          text: "Merged into main.",
          continued: true,
        }),
    ],
  ];

  it.each(paths)("files one open row per step after %s", async (_path, close) => {
    const world = merging();
    await close(world);
    const rows = openStepRowsOf(world.tasks, TASK);
    expect(rows.map((row) => row.title)).toEqual([RULE_STEP.title, DIRECTION_STEP.title]);
    for (const row of rows)
      expect(row).toMatchObject({ kind: "operation", startPolicy: "on-request", status: "open" });
    // Nothing dispatches it: the ready sweep reads only work.
    const ready = world.tasks.graph.listReady().map((record) => record.id);
    for (const row of rows) expect(ready).not.toContain(row.id);
  });

  it("files nothing when the change is discarded", async () => {
    const world = merging();
    await world.settle.reportCardSettle(TASK, "discard");
    expect(stepRowsOf(world.tasks, TASK)).toEqual([]);
  });

  it("raises no outcome card for the row and names it by key in the settled wake", async () => {
    const world = merging();
    seedDelivery(world.tasks, TASK, { mergeAuthorization: standingApproval() });
    await world.settle.reportCardSettle(TASK, "merge-pr");
    const [rule, direction] = openStepRowsOf(world.tasks, TASK);
    for (const row of [rule, direction])
      expect(world.cards.snapshot().some((card) => card.taskId === row?.id)).toBe(false);
    const settled = world.wakes.find(
      (facts): facts is { firstmateSteps: { key?: string; title: string }[] } =>
        typeof facts === "object" && facts !== null && "firstmateSteps" in facts,
    );
    expect(settled?.firstmateSteps.map((step) => [step.key, step.title])).toEqual([
      [rule?.key, RULE_STEP.title],
      [direction?.key, DIRECTION_STEP.title],
    ]);
  });

  it("keeps the row through a restart, and a second activation files nothing again", () => {
    const db = freshDatabase();
    seedProject(db, { id: "meter", name: "Meter", path: "/not-mounted/meter", key: "MTR" });
    const tasks = new TaskService({ db, strict: true });
    seedTask(tasks, { id: "origin", title: "Repair batches", repoId: "meter", status: "idle" });
    declareFirstmateSteps(tasks, "origin", [RULE_STEP]);
    tasks.close("origin", { status: "done", reason: "merged", actor: "host" });
    const [filed] = openStepRowsOf(tasks, "origin");

    const reopened = new Database(db.serialize());
    registerViewFunctions(reopened);
    const restarted = new TaskService({ db: reopened, strict: true });
    restarted.delivery.activateFirstmateSteps("origin");
    expect(openStepRowsOf(restarted, "origin").map((row) => [row.id, row.key])).toEqual([
      [filed?.id, filed?.key],
    ]);
    expect(restarted.timeline(filed?.id ?? "").map((event) => event.text)).toContainEqual(
      expect.stringContaining(`Filed for your first mate when "Repair batches"`),
    );
  });
});

describe("closing a first-mate step's row", () => {
  async function merged() {
    const world = merging();
    await world.closing.closeTask(TASK, { status: "done", reason: "merged", actor: "host" });
    const [row] = openStepRowsOf(world.tasks, TASK);
    if (!row) throw new Error("The merge should file the step's row.");
    return { world, row };
  }

  it("closes with why finished and records what the first mate changed", async () => {
    const { world, row } = await merged();
    const answer = await world.done.close(row.id, {
      why: "finished",
      evidence: "Deleted the rule Repair held batches from Automation.",
    });
    expect(answer).toMatchObject({ ok: true });
    expect(answer.text).toContain(`Closed ${row.key} "${RULE_STEP.title}" as finished.`);
    expect(world.tasks.get(row.id)).toMatchObject({ status: "done", closedReason: "finished" });
    expect(world.tasks.timeline(row.id).map((event) => event.text)).toContainEqual(
      "finished: Deleted the rule Repair held batches from Automation.",
    );
  });

  it.each(["carried_on", "merged", "answered", "released"] as const)(
    "refuses why %s and leaves the row open",
    async (why) => {
      const { world, row } = await merged();
      const answer = await world.done.close(row.id, { why });
      expect(answer.ok).toBe(false);
      expect(answer.text).toContain("it is an after-merge step left to you");
      expect(world.tasks.get(row.id)?.status).toBe("open");
    },
  );

  it("refuses why finished with no word of what the first mate changed", async () => {
    const { world, row } = await merged();
    const answer = await world.done.close(row.id, { why: "finished" });
    expect(answer.ok).toBe(false);
    expect(answer.text).toContain("finished needs evidence");
    expect(world.tasks.get(row.id)?.status).toBe("open");
  });

  it("drops through update_task drop with a reason, and the merge files nothing again", () => {
    const { supervisor, tasks, row } = filed();
    supervisor.intake.dropTask(row.key, { reason: "Another task already removed the rule." });
    expect(tasks.get(row.id)?.status).toBe("dropped");
    tasks.delivery.activateFirstmateSteps("origin");
    expect(openStepRowsOf(tasks, "origin").map((open) => open.title)).toEqual([
      DIRECTION_STEP.title,
    ]);
  });
});

describe("starting a first-mate step's row", () => {
  it("refuses the first mate's start_now, naming the first mate's own tools", async () => {
    const { supervisor, sessions, tasks, row } = filed();
    const answer = await supervisor.starts.startQueuedNow(row.key);
    expect(answer).toContain(`Cannot start ${row.key} "${RULE_STEP.title}"`);
    expect(answer).toContain("Do it with your own tools");
    await tick();
    expect(tasks.get(row.id)?.status).toBe("open");
    expect(sessions.open).not.toHaveBeenCalled();
  });

  it("refuses the captain's Start, saying the first mate does it", async () => {
    const { supervisor, sessions, tasks, row } = filed();
    expect(supervisor.hostOps.runTaskOp(row.id, "start-task")).toBe(
      `Cannot start ${row.key} "${RULE_STEP.title}": it is a step your first mate does with its own tools, so no crewmate starts it.`,
    );
    await tick();
    expect(tasks.get(row.id)?.status).toBe("open");
    expect(sessions.open).not.toHaveBeenCalled();
  });
});

describe("the first mate's context", () => {
  it("lists the row until settle_task done closes it, and keeps it out of the backlog", async () => {
    const h = firstmateSetup({ silent: true });
    try {
      seedTask(h.tasks, { id: "origin", title: "Repair batches", status: "idle" });
      declareFirstmateSteps(h.tasks, "origin", [RULE_STEP]);
      h.tasks.close("origin", { status: "done", reason: "merged", actor: "host" });
      const [row] = openStepRowsOf(h.tasks, "origin");
      const origin = h.tasks.get("origin") as TaskRecord;
      const first = h.agent.buildContextBlock();
      const listed = decodeContext(first).firstmate_steps as Record<string, unknown>[];
      expect(listed).toEqual([
        expect.objectContaining({
          task: row?.key,
          title: expect.stringContaining(RULE_STEP.title),
          goal: RULE_STEP.goal,
          why: RULE_STEP.why,
          origin: origin.key,
          since: new Date(row?.createdAt ?? 0).toISOString(),
        }),
      ]);
      // The row is the only open task, so a backlog that counted it would appear.
      expect(decodeContext(first).backlog).toBeUndefined();

      await h.agent.converse("Carry on.");
      const closed = await toolsOf(h.specs).get("settle_task")?.execute("close-step", {
        task_id: row?.key,
        mode: "done",
        why: "finished",
        evidence: "Deleted the rule Repair held batches from Automation.",
        closing_sentence: "The old batch repair rule is gone from Automation.",
      });
      expect(closed?.content[0]?.text).toContain("as finished");
      const held = heldContext([first, h.agent.buildContextBlock()]);
      expect((held.firstmate_steps as unknown[] | undefined) ?? []).toEqual([]);
    } finally {
      h.agent.dispose();
      await h.supervisor.disposeAll();
      h.db.close();
    }
  });
});

describe("the rule, across close paths, restarts and the first mate's closes", () => {
  // A seeded loop over the shapes the record takes: a few merged changes with
  // one or two first-mate steps each, closed by any merge path in any order,
  // with activations again, restarts and the first mate's closes and drops
  // between them. Seed fixed so a failure replays.
  const SEED = 8221;
  const RUNS = 200;
  const STEPS = [RULE_STEP, DIRECTION_STEP];

  it("keeps exactly one open row per first-mate step of a merged story until the first mate closes it", () => {
    const next = seededRandom(SEED);
    for (let run = 0; run < RUNS; run += 1) {
      let db = freshDatabase();
      seedProject(db, { id: "meter", name: "Meter", path: "/not-mounted/meter", key: "MTR" });
      let tasks = new TaskService({ db, strict: true });
      const origins = Array.from({ length: 1 + Math.floor(next() * 3) }, (_, index) => {
        const id = `origin${index}`;
        seedTask(tasks, { id, title: `Change ${index}`, repoId: "meter", status: "idle" });
        const steps = STEPS.slice(0, 1 + Math.floor(next() * STEPS.length));
        declareFirstmateSteps(tasks, id, steps);
        return { id, steps: steps.length, merged: false };
      });
      /** Steps the first mate closed or dropped, by origin and place. */
      const closedByFirstmate = new Set<string>();
      const trace: string[] = [];
      for (let move = 0; move < 12; move += 1) {
        const origin = pickFrom(next, origins);
        const action = pickFrom(next, [
          "merge",
          "land",
          "continue",
          "activate",
          "restart",
          "finish",
          "drop",
        ] as const);
        trace.push(`${action}:${origin.id}`);
        const open = TaskService.isClosed(tasks.get(origin.id) as TaskRecord) === false;
        if (action === "merge" && open) {
          tasks.close(origin.id, { status: "done", reason: "merged", actor: "host" });
          origin.merged = true;
        } else if (action === "land" && open) {
          tasks.close(origin.id, { status: "done", reason: "landed", actor: "firstmate" });
          origin.merged = true;
        } else if (action === "continue" && open) {
          // What finishContinued writes for a merge that leaves its task open.
          tasks.delivery.recordChangeEvidence(origin.id, { landedMode: "pr" });
          tasks.delivery.activateFirstmateSteps(origin.id);
          origin.merged = true;
        } else if (action === "activate" && origin.merged) {
          tasks.delivery.activateFirstmateSteps(origin.id);
        } else if (action === "restart") {
          db = new Database(db.serialize());
          registerViewFunctions(db);
          tasks = new TaskService({ db, strict: true });
        } else if (action === "finish" || action === "drop") {
          const row = pickFrom(next, openStepRowsOf(tasks, origin.id));
          if (row?.delivery?.firstmateStep) {
            tasks.close(
              row.id,
              action === "finish"
                ? { status: "done", reason: "finished", actor: "firstmate" }
                : { status: "dropped", reason: "cancelled", actor: "firstmate" },
            );
            closedByFirstmate.add(`${origin.id}:${row.delivery.firstmateStep.index}`);
          }
        }
        for (const each of origins) {
          for (let index = 0; index < each.steps; index += 1) {
            const rows = stepRowsOf(tasks, each.id).filter(
              (row) => row.delivery?.firstmateStep?.index === index,
            );
            const openRows = rows.filter((row) => row.status === "open");
            const expected = each.merged && !closedByFirstmate.has(`${each.id}:${index}`) ? 1 : 0;
            const at = `seed ${SEED} run ${run} after ${trace.join(" ")}: ${each.id} step ${index}`;
            expect(openRows.length, at).toBe(expected);
            // Never filed twice, so a closed step is never filed again.
            expect(rows.length, at).toBe(each.merged ? 1 : 0);
          }
        }
      }
      db.close();
    }
  });
});
