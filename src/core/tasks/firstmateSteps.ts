import type { AfterMergeStep, FirstmateStepRow } from "@shared/afterMerge";
import { said, saidLine } from "@shared/i18n/said";
import { shortTaskTitle } from "@shared/taskTitle";
import type { TaskRecord } from "../storage/taskRecords";
import type { TaskService } from "./taskService";
import { keyOrId, type TaskWriter } from "./taskWriter";

/** A merged story's first-mate step with the id its row takes. */
export type FirstmateStepSource = {
  id: string;
  index: number;
  revision: number;
  step: AfterMergeStep;
};

/**
 * Files each first-mate step of a merged story once, as the first mate's own
 * row (part 1 of INF-8221's plan, the captain's "Keep it listed for the
 * first mate, and on Heartbeat's list"; docs/task-graph.md, "After-merge
 * steps"). It runs inside a merged or landed close's transaction, beside the
 * required actions, so no merge path hands a step over without its row.
 * The row is an open, on-request `operation`: the ready sweep reads only
 * work, and Start refuses it, so nothing dispatches it; it stays listed in
 * the first mate's context and on the standing list until the first mate
 * closes it with settle_task done or drops it with a reason. Its id comes
 * from the story's change, revision and the step's place, so a restart, a
 * second activation or a step the first mate already closed files nothing
 * again. No host code judges whether the step is done.
 */
export function fileFirstmateSteps(
  writer: TaskWriter,
  tasks: TaskService,
  sourceId: string,
  steps: readonly FirstmateStepSource[],
): void {
  if (steps.length === 0) return;
  const source = writer.mustGet(sourceId);
  const at = writer.now();
  const change = `"${source.title}" (${keyOrId(source)})`;
  for (const { id, index, revision, step } of steps) {
    if (tasks.get(id)) continue;
    const title = (step.title ?? "").trim();
    const goal = (step.goal ?? "").trim();
    const why = step.why?.trim();
    tasks.create({
      id,
      kind: "operation",
      title: shortTaskTitle(title),
      goal,
      prompt: "",
      repoId: null,
      projectId: source.projectId,
      actor: "host",
      startPolicy: "on-request",
      createdAt: at,
    });
    const mark: FirstmateStepRow = {
      origin: sourceId,
      revision,
      index,
      title,
      goal,
      ...(why ? { why } : {}),
    };
    writer.writeDeliveryRecords(id, { firstmateStep: mark });
    // Related, as a required action is, never the discovered-from link a
    // crewmate step takes: that link keeps the captain's message the origin
    // served underway (`AskThreads.workAfter`), and the first mate's own
    // chore must not hold it.
    tasks.graph.insertLink(sourceId, id, "related", "host", at);
    const line = saidLine(
      why
        ? said("feedFirstmateStepFiledWhy", { change, why })
        : said("feedFirstmateStepFiled", { change }),
    );
    writer.addEvent({
      taskId: id,
      at,
      actor: "host",
      kind: "note",
      text: line.text,
      data: {
        said: line.said,
        ...(why ? { why } : {}),
        originId: sourceId,
        afterMerge: true,
        firstmateStep: true,
      },
      ref: sourceId,
      feed: false,
    });
  }
}

/** The first mate's open step rows, oldest first: its context and the standing list read them. */
export function openFirstmateSteps(tasks: TaskService): TaskRecord[] {
  return tasks
    .listOpen()
    .filter((record) => record.kind === "operation" && record.delivery?.firstmateStep)
    .sort((a, b) => a.createdAt - b.createdAt);
}
