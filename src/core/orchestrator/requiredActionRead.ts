import type { CaptainAction } from "@shared/requiredActions";
import type { TaskService } from "../tasks/taskService";

/** What a read of a required action's card gives whoever may correct it (docs/required-actions.md, "Correcting the words" and "Correcting the command"). */
export function requiredActionRead(
  tasks: TaskService,
  task: string | undefined,
  action: CaptainAction,
) {
  return {
    task,
    generation: action.generation,
    state: action.state,
    ...(action.opened
      ? { running: tasks.delivery.terminalComputers.name(action.opened.computer) }
      : {}),
    requirements: action.requirements.map((entry) => ({
      source: tasks.get(entry.source)?.key || entry.source,
      action: entry.action.id,
      title: entry.action.title,
      consequence: entry.action.consequence,
      instructions: entry.action.instructions,
      criterion: entry.action.criterion,
      ...(entry.action.terminal ? { terminal: entry.action.terminal } : {}),
      corrections: (entry.corrections ?? []).map((correction) => ({
        by: correction.label,
        at: correction.at,
        reason: correction.reason,
        generation: correction.generation,
      })),
    })),
  };
}
