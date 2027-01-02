import { foldTask, type TaskIntent } from "@shared/taskIntents";
import { taskStatusOf } from "@shared/taskPresentation";
import { type TaskView, taskViewSchema } from "@shared/tasks";
import { describe, expect, it } from "vitest";
import { type TaskProtocolFixture, taskProtocolFixture } from "../../../tests/helpers/taskProtocol";
import { seedTask } from "./seedTask";

/**
 * A press is drawn before the home answers it, and the home's own reading then takes its place
 * (primitives/predicted-changes.md). What the drawing keeps of the task as it stood must be what that reading keeps: a
 * wait, a notice or an offer the home leaves out would stay on screen for the round trip. Each case here makes the
 * press for real and compares the two. The model switch, the effort change, the move offer and the saved answer come
 * from the crew and its cards, which this record has none of; PhoneIntents.json holds theirs.
 */

const BY = { actor: "captain" } as const;

/** A move to the backlog as the home makes it, step by step: one that ends a copy of the project waits for its end. */
function toBacklog({ tasks }: TaskProtocolFixture, id: string): (() => void)[] {
  const move = () => void tasks.starts.setQueued(id, "unqueue-task", BY);
  if (!tasks.starts.copying(id)) return [move];
  const copied = () => tasks.starts.noteCopying(id, false);
  const back = { kind: "retry", text: "its copy was stopped", backlog: true } as const;
  const first = tasks.get(id)?.activity === "starting";
  return [move, copied, ...(first ? [() => tasks.starts.returnStart(id, back)] : [])];
}

const PRESSES = {
  drop: (f, id) => f.tasks.close(id, { status: "dropped", reason: "cancelled", ...BY }),
  closeDone: (f, id) => f.tasks.close(id, { status: "done", reason: "finished", ...BY }),
  queue: (f, id) => f.tasks.starts.setQueued(id, "queue-task", BY),
  unqueue: (f, id) => {
    for (const step of toBacklog(f, id)) step();
  },
} satisfies Partial<Record<TaskIntent["kind"], (f: TaskProtocolFixture, id: string) => unknown>>;

function harbor(): TaskProtocolFixture {
  const f = taskProtocolFixture();
  const { tasks } = f;
  const seed = (id: string, more: Partial<Parameters<typeof seedTask>[1]>) =>
    seedTask(tasks, { id, title: id, repoId: "r1", status: "queued", ...more });
  seed("other", { status: "running" });
  seed("for-start", { startPolicy: "on-request" });
  seed("behind-work", { startPolicy: "on-request", blockedBy: ["other"] });
  seed("queued-behind-work", { startPolicy: "when-ready", blockedBy: ["other"] });
  seed("failed-start", { startPolicy: "on-request" });
  tasks.starts.beginStartAttempt("failed-start");
  tasks.starts.returnStart("failed-start", { kind: "failed", reason: "The disk is full" });
  tasks.fileFollowup({
    id: "filing",
    originId: "other",
    title: "Follow-up",
    goal: "g",
    why: "the meter test failed",
    prompt: "p",
  });
  tasks.updateFields("filing", { verdict: "Worth doing" }, "firstmate");
  seed("running", { status: "running" });
  tasks.graph.link("other", "running", "blocks", "firstmate");
  tasks.turns.recordReport("running", {
    text: "It waits.",
    declared: { wait: { reason: "decide whether to keep the old build" } },
  });
  seed("shelved", { status: "idle" });
  tasks.starts.setQueued("shelved", "unqueue-task", { ...BY, reason: "later" });
  seed("saved-plan", { status: "idle" });
  tasks.starts.setQueued("saved-plan", "unqueue-task", BY);
  f.putOffs.push({
    card: {
      id: "plan",
      taskId: "saved-plan",
      author: "crewmate",
      priority: 50,
      title: "Plan: charts that load faster",
      meta: "",
      body: "<p>Load the charts in pages.</p>",
      actions: [{ id: "build", label: "Approve and build", default: true }],
      status: "ready",
      createdAt: f.clock(),
    },
    putOff: {
      action: "save",
      until: { kind: "word", backlog: true },
      at: f.clock(),
      task: "saved-plan",
    },
  });
  seed("interrupted", { status: "interrupted" });
  seed("copying-first", { status: "running", startPolicy: "on-request" });
  tasks.turns.setActivity("copying-first", "starting");
  tasks.starts.noteCopying("copying-first", true);
  seed("copying-again", { status: "idle" });
  tasks.starts.noteCopying("copying-again", true);
  return f;
}

/** The fields the drawing holds that the home's reading does not hold the same; what the home adds is its own to say. */
function keptWrongly(drawn: TaskView, home: TaskView): string[] {
  const holds = (value: unknown) => value !== undefined && value !== null && value !== false;
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  return (Object.keys(drawn) as (keyof TaskView)[]).filter((field) => {
    const [mine, theirs]: unknown[] = [drawn[field], home[field]];
    if (Array.isArray(mine))
      return mine.some((each) => !(theirs as unknown[]).some((other) => same(each, other)));
    return holds(mine) && !same(mine, theirs);
  });
}

const UNSTARTED = ["for-start", "behind-work", "queued-behind-work", "failed-start", "filing"];
const STARTED = [
  "running",
  "shelved",
  "saved-plan",
  "interrupted",
  "copying-first",
  "copying-again",
];

describe("a press is drawn as the home then reads it", () => {
  for (const [kind, ids] of [
    ["drop", [...UNSTARTED, ...STARTED]],
    ["closeDone", [...UNSTARTED, ...STARTED]],
    ["queue", UNSTARTED],
    ["unqueue", [...UNSTARTED, "running", "interrupted", "copying-first", "copying-again"]],
  ] as const)
    for (const id of ids)
      it(`${kind} on ${id}`, () => {
        const f = harbor();
        const read = () => taskViewSchema.parse(f.protocol.detail(id));
        const intent: TaskIntent = { task: id, kind };
        const drawn = taskViewSchema.parse(foldTask(read(), [{ intent, at: f.clock() }]));
        PRESSES[kind](f, id);
        expect(keptWrongly(drawn, read())).toEqual([]);
      });

  for (const id of ["copying-first", "copying-again"])
    it(`unqueue on ${id} stays in Backlog until its copy has ended`, () => {
      const f = harbor();
      const intent: TaskIntent = { task: id, kind: "unqueue" };
      const shown = () => {
        const task = taskViewSchema.parse(f.protocol.detail(id));
        return taskStatusOf(foldTask(task, [{ intent, at: f.clock() }]), f.clock()).mark;
      };
      const marks = [shown()];
      for (const step of toBacklog(f, id)) {
        step();
        marks.push(shown());
      }
      expect(marks).toEqual(marks.map(() => "backlog"));
    });
});
