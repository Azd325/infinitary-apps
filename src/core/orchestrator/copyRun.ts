import { said, saidLine } from "@shared/i18n/said";
import type { CopyRun } from "../workspace/taskClone";
import type { CrewCore } from "./crewCore";
import type { TaskRuntime } from "./crewRuntime";
import { NotAcceptedError } from "./moveErrors";

/**
 * A task's copy of its project, as the crew follows it (docs/worker-environments.md, "The task's
 * clone"): a stop, cancel or close ends it, the task reads as copying while it is made, and its
 * silence counts from its end. Asked for as the copy is about to begin, so a stop asked before
 * it keeps it from beginning.
 */
export function copyRunOf(core: Pick<CrewCore, "options" | "now">, task: TaskRuntime): CopyRun {
  const { starts } = core.options.tasks;
  return {
    signal: stopAsked(task) ? AbortSignal.abort() : task.turn.stopOf(),
    during: async (copy) => {
      const made = copy();
      const ended = made.then(
        () => {},
        () => {},
      );
      task.copying = ended;
      starts.noteCopying(task.id, true);
      try {
        return await made;
      } finally {
        task.copying = undefined;
        task.lastEventAt = core.now();
        starts.noteCopying(task.id, false);
      }
    },
  };
}

/** A reopening its stop ended: it took no words, and the task waits in the backlog for a Start. */
export function reopeningStopped(cause?: unknown): NotAcceptedError {
  return new NotAcceptedError(saidLine(said("projectsCopyStopped")).text, { cause });
}

/** Whether `caught` is a copy's end by a stop, cancel or close of its task, never a failure. */
export function copyStopped(task: TaskRuntime, caught: unknown): boolean {
  return caught instanceof Error && caught.name === "AbortError" && stopAsked(task);
}

function stopAsked({ turn }: TaskRuntime): boolean {
  return turn.closing || turn.end === "stop";
}
