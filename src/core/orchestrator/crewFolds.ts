import { createHash } from "node:crypto";
import type { SessionEvent } from "../session/session";

/**
 * A fold a crewmate's conversation made that its next input still has to
 * tell (INF-8378 pick 3): a summary can drop the brief, the captain's
 * replies and the cards the crewmate has up, so the next turn says the
 * conversation folded and sends it back to its task record before it goes
 * on. The task record keeps it until it is told (`TaskTurns.holdFold`),
 * so a reopened conversation still tells it (`CrewSessions.hearFold`).
 *
 * The fold is told once its session read the input that told it
 * (`input_read` naming that input, or a model request beginning after it
 * was handed over), so a turn that never reached its model tells it again.
 */
export type FoldToTell = {
  /** The conversation that folded: its session's id, which a renewal changes. */
  conversation: string;
  /** The digest of the input that told it, once handed over. */
  input?: string;
};

/** What is left to tell after one of the conversation's session events. */
export function heardFold(
  fold: FoldToTell | undefined,
  event: SessionEvent,
  conversation: string | undefined,
): FoldToTell | undefined {
  if (event.type === "context_compacted")
    return conversation === undefined ? fold : { conversation };
  if (fold?.input === undefined) return fold;
  if (event.type === "request_started") return undefined;
  if (event.type === "input_read" && event.textSha256 === fold.input) return undefined;
  return fold;
}

/**
 * What a turn of `conversation` tells of a fold: `folded` for a fold heard
 * and not yet read, `maybe` on a computer that cannot say it folded, for
 * every turn after the conversation's first (`turnedIn`), and nothing
 * otherwise. A renewed conversation holds no summary of the old one.
 */
export function foldTold(input: {
  fold: FoldToTell | undefined;
  conversation: string | undefined;
  foldsHeard: boolean;
  turnedIn: string | undefined;
}): "folded" | "maybe" | undefined {
  if (input.conversation === undefined) return undefined;
  if (!input.foldsHeard) return input.turnedIn === input.conversation ? "maybe" : undefined;
  return input.fold?.conversation === input.conversation ? "folded" : undefined;
}

/** The fold as told in `served`, unread until its session says so. */
export function handedFold(fold: FoldToTell, served: string): FoldToTell {
  return { ...fold, input: sha256(served) };
}

/**
 * What a crewmate is told after its conversation folded, or, on a computer
 * that cannot tell the app it folded, that it may have.
 */
export function foldRecoveryText(input: {
  told: "folded" | "maybe";
  /** The task's key, which `tasks` reads its record by. */
  taskKey: string;
  /** Where the whole conversation is saved, on the computer it runs on. */
  saved?: string;
}): string {
  // i18n-exempt: served to a crewmate, never shown to a person
  const reread = `read your task's record with tasks (key ${input.taskKey}): your brief, the captain's replies under your cards, and the cards you still have open. Carry on from those, not from the summary alone, and do not redo work the record shows done.${input.saved ? ` Your whole conversation, before the summary too, is saved at ${input.saved}; read only the parts you need.` : ""}`;
  // i18n-exempt: served to a crewmate, never shown to a person
  return input.told === "folded"
    ? `Your conversation was folded into a summary since your last input, so it may have lost details of your task. Before you go on, ${reread}`
    : `This computer cannot tell the app when your conversation is folded into a summary. If yours was folded since your last input, then before you go on, ${reread}`;
}

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}
