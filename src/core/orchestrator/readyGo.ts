import type { TaskRecord } from "../storage/taskRecords";
import { TaskService } from "../tasks/taskService";
import { GO_LINES } from "../tasks/taskStarts";
import type { CrewCore } from "./crewCore";

/**
 * Whether this start is a task's first and needs a go (docs/task-graph.md,
 * "A queued task's go"): not a review or a repair assessment, which follow
 * their builder, nor a program's part, which follows its program's, and
 * with no go, no earlier start and no wait for room on record (a wait saved
 * before goes were recorded had its go).
 */
export function awaitsGo(core: CrewCore, record: TaskRecord): boolean {
  return (
    !TaskService.isDeliveryChild(record) &&
    record.shape?.kind !== "review" &&
    record.shape?.program_part === undefined &&
    record.startedAt == null &&
    record.shape?.placement_wait === undefined &&
    !core.options.tasks.starts.hadGo(record.id)
  );
}

/**
 * A first start reaches placement only on a go. One someone asked for is
 * that go, recorded as theirs; the ready sweep's waits for the first mate's
 * (`HostOps.askFirstmateForGo`), which a start as is stands in for when the
 * first mate cannot answer. True when this start waits for the first mate.
 */
export function heldForGo(
  core: CrewCore,
  record: TaskRecord,
  requested: { by: "captain" | "firstmate" } | undefined,
): boolean {
  if (!awaitsGo(core, record)) return false;
  if (!requested) return core.hostOps.askFirstmateForGo(record);
  core.options.tasks.starts.recordGo(record.id, requested.by, GO_LINES[requested.by], false);
  return false;
}
