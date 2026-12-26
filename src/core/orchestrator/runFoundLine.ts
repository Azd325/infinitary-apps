import { formatList } from "@shared/i18n/format";
import * as m from "@shared/i18n/messages.generated";

/**
 * A run's own Found line, for a turn that served several runs or answered a
 * message beside them (docs/automation.md, "Deliveries"): the rule's name and
 * the titles of the tasks and cards that run alone started.
 */
export function ownFoundLine(rule: string, work: readonly string[]): string {
  return work.length > 0
    ? m.automationRunFound({ rule, work: formatList(work) })
    : m.automationRunFoundNothing({ rule });
}

/** The cards a run may list: all of them when the turn served it alone, else those about its own tasks. */
export function cardsOfRun(
  tasks: readonly string[],
  cards: readonly string[],
  options: { shared: boolean; cardTasks: (id: string) => readonly string[] },
): string[] {
  if (!options.shared) return [...cards];
  const mine = new Set(tasks);
  return cards.filter((id) => options.cardTasks(id).some((task) => mine.has(task)));
}
