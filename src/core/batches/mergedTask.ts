import type { BatchChange, BatchReceipt, BatchRecord } from "@shared/batches";
import { type Combined, type MergedBase, mergedBaseIn } from "./combine";
import type { TaskReads } from "./taskReads";

/** What the readings below ask of the tasks. */
export type MergedReads = Partial<
  Pick<TaskReads, "live" | "merged" | "mergedBase" | "newestApproved">
>;

/**
 * The receipt a merged batch left for a task that has not closed yet, where it holds all that task
 * has approved. Minutes can pass before that close, and a change built on the task goes by the
 * receipt meanwhile. None while the line or the open batch holds a version of the task, or its
 * newest approved one is another than merged: a change may be built on that one.
 */
function closingReceipt(
  reads: MergedReads,
  record: BatchRecord,
  taskId: string,
): BatchReceipt | undefined {
  const its = (entry: { taskId: string }) => entry.taskId === taskId;
  const receipt = record.receipts.find(its);
  if (!receipt || !reads.live?.(taskId)) return undefined;
  if (record.line.some(its) || record.open?.members.some(its)) return undefined;
  return reads.newestApproved?.(taskId, receipt.head) !== false ? receipt : undefined;
}

/**
 * The approved version a task's work merged at, as the record and its task say now: one answer
 * from the batch's merge on, before and after the task closes.
 */
export function mergedVersionOf(
  reads: MergedReads,
  record: BatchRecord,
  taskId: string,
): string | undefined {
  return closingReceipt(reads, record, taskId)?.head ?? reads.merged?.(taskId);
}

/** Whether a change built on a task waits for it no longer: the task closed, or its work merged. */
export const letsGo =
  (reads: MergedReads & Pick<TaskReads, "live">, record: BatchRecord) =>
  (taskId: string): boolean =>
    !reads.live(taskId) || closingReceipt(reads, record, taskId) !== undefined;

/** `TaskReads.mergedBase`, for a change whose task still closes too. */
export function mergedBaseOf(
  reads: MergedReads,
  record: BatchRecord,
  change: BatchChange,
): MergedBase | undefined {
  const receipt = change.after ? closingReceipt(reads, record, change.after) : undefined;
  return reads.mergedBase?.(change, receipt);
}

/**
 * Where a change left out is tried from, as the combine carries it: a part whose base merged, as
 * its own difference from it.
 */
export async function ownFrom(
  reads: MergedReads,
  record: BatchRecord,
  repoDir: string,
  { change, stackFrom }: Combined["leftOut"][number],
): Promise<string | undefined> {
  return (
    stackFrom ??
    (change.after
      ? await mergedBaseIn(repoDir, change.head, mergedVersionOf(reads, record, change.after))
      : undefined)
  );
}
