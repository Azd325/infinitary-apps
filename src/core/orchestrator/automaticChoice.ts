import { escapeHtml } from "@shared/cardBodyMarkup";
import type { Card, CardAction, CardAnswer } from "@shared/cards";
import { DECISION_CARDS_ENGLISH, type DecisionCards } from "@shared/decisionCards";
import * as m from "@shared/i18n/messages.generated";
import { cardChoiceQuestions, recommendedAnswers } from "../pi/cardLint";
import { hostCard } from "./hostCards";

/**
 * The typed facts an automatic choice reads besides the card itself
 * (docs/fleet.md, "Decision cards"). The caller reads each from the record;
 * nothing here reads a card's words for meaning.
 */
export type AutomaticChoiceFacts = {
  /** The setting the card's task follows (`decisionCardsFor`). */
  setting: { value: DecisionCards; source: "task" | "project" };
  /** The card's task as the record holds it; undefined when there is none. */
  task:
    | {
        status: string;
        kind: string;
        /** The kind of its repository; undefined when the task has none. */
        repoKind: string | undefined;
        /** It reads words from strangers (`shape.unsafe_data_reader`). */
        unsafeDataReader: boolean;
      }
    | undefined;
  /** A yes the card's crewmate marked with `allows` names this card. */
  allowance: boolean;
  /** A live validation question waits on this card (`validation_request`). */
  validationDecision: boolean;
};

/**
 * What the app takes on the captain's behalf: the card's default action and
 * its proposals, and the setting it chose under.
 */
export type AutomaticChoice = {
  action: CardAction;
  answers: CardAnswer[];
  mark: { setting: Exclude<DecisionCards, "ask">; source: "task" | "project" };
};

/**
 * The automatic choice on a crewmate's decision card, or undefined when the
 * card waits for the captain. The rule this guards: an automatic choice never
 * resolves a card that carries a consent or an effect, or one whose
 * effective setting is Ask me. Every check reads a typed fact.
 */
export function automaticChoice(
  card: Card,
  facts: AutomaticChoiceFacts,
): AutomaticChoice | undefined {
  if (facts.setting.value === "ask") return undefined;
  if (card.author !== "crewmate" || !card.taskId || card.status !== "ready") return undefined;
  const task = facts.task;
  if (!task || task.status !== "active" || task.kind !== "work") return undefined;
  if (!task.repoKind || task.repoKind === "personal" || task.unsafeDataReader) return undefined;
  // Consents the card carries, each kept somewhere other than its actions.
  if (facts.allowance || facts.validationDecision) return undefined;
  if (card.requiredActions !== undefined || card.designOnly) return undefined;
  if (card.attachment?.kind === "browser" && card.attachment.handoff) return undefined;
  // Any effect on the card, chosen or not: a standing yes and a kept write
  // ride an action's effect, and a card offering one is a consent ask.
  if (card.actions.some((action) => action.effect || action.care || action.passes))
    return undefined;
  const defaults = card.actions.filter((action) => action.default === true);
  const action = defaults.length === 1 ? defaults[0] : undefined;
  if (!action || action.until || action.declines) return undefined;
  const answers = recommendedAnswers(card.body);
  if (!answers) return undefined;
  return { action, answers, mark: { setting: facts.setting.value, source: facts.setting.source } };
}

/**
 * The brief's line for a task whose cards the app may choose on, in the
 * served English a crewmate reads (an app change for every crew; contract
 * revision `decision-cards-setting.md`).
 */
export function decisionCardsBriefLine(value: DecisionCards, source: "task" | "project"): string {
  // i18n-exempt: served to the crewmate, never shown to a person
  const from = source === "task" ? "this task's own setting" : "its project's setting";
  // i18n-exempt: served to the crewmate, never shown to a person
  return `Decision cards: ${DECISION_CARDS_ENGLISH[value]} (${from}). When a decision card of yours reaches the user, the app takes its default action and every recommended answer at once, as the app's choice, never the user's, and you hear it as a card choice. A card that carries a consent or an effect still waits for the user: mark the user's own yes with allows, and give a required question you cannot recommend no recommendation, so it waits.`;
}

/** The note a Choose automatically setting puts up for each card it chose on. */
export function automaticChoiceNoteId(cardId: string): string {
  return `${cardId}-chosen`;
}

/**
 * The note that says what the app chose (Choose automatically): the card's
 * title, the chosen action, each question's proposal that went with it, and
 * where a reply goes. The card's crewmate answers a reply while its task is
 * open; the first mate once it closed (`replyToFirstmate`).
 */
export function automaticChoiceNote(
  card: Card,
  choice: AutomaticChoice,
  source: "task" | "project",
): ReturnType<typeof hostCard> {
  const legends = new Map(
    cardChoiceQuestions(card.body).map((question) => [question.name, question.legend]),
  );
  const picks = choice.answers.map((answer) => {
    const question = legends.get(answer.name) || answer.name;
    const words = answer.values.map((value, index) => answer.labels?.[index] || value);
    return `<li><strong>${escapeHtml(question)}</strong>: ${escapeHtml(words.join(", "))}</li>`;
  });
  const lead =
    source === "task"
      ? m.cardChosenAutomaticallyByTask({ label: choice.action.label })
      : m.cardChosenAutomaticallyByProject({ label: choice.action.label });
  return hostCard(
    {
      id: automaticChoiceNoteId(card.id),
      ...(card.taskId ? { taskId: card.taskId } : {}),
      title: m.cardChosenAutomaticallyTitle({ title: card.title }),
      meta: "",
      body: [
        `<p>${escapeHtml(lead)}</p>`,
        picks.length ? `<ul>${picks.join("")}</ul>` : "",
        `<p class="inf-muted">${escapeHtml(m.cardChosenAutomaticallyReply())}</p>`,
      ].join(""),
      answeredBy: "crewmate",
      actions: [],
    },
    { note: true },
  );
}
