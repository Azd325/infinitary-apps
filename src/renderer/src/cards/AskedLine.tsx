import type { CardAsked } from "@shared/cards";
import { useState } from "react";
import { askedInBubble, askedLabel, askedText } from "./askedWords";
import { QuestionBubble } from "./QuestionBubble";

/**
 * The line under a card's title saying where its work came from, with its
 * own label and time (INF-1610, INF-1963, INF-2326): the captain's words in
 * the grey bubble, or an automation's name or a task's title without it.
 * When the line names a source card (`replied` or `chose` with `cardId`),
 * the label opens that card on click or keyboard activation.
 */
export function AskedLine({
  asked,
  onOpenCard,
}: {
  asked: CardAsked;
  onOpenCard?: (cardId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [hot, setHot] = useState(false);
  const text = askedText(asked);
  const label = askedLabel(asked);
  const openCardId = asked.cardId && onOpenCard ? asked.cardId : undefined;
  return (
    <div
      data-card-asked={asked.kind ?? "asked"}
      style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}
    >
      {openCardId ? (
        <button
          type="button"
          data-card-asked-label=""
          data-card-asked-open={openCardId}
          onClick={() => onOpenCard?.(openCardId)}
          onPointerEnter={() => setHot(true)}
          onPointerLeave={() => setHot(false)}
          onFocus={(event) => {
            if (event.currentTarget.matches(":focus-visible")) setHot(true);
          }}
          onBlur={() => setHot(false)}
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "var(--text-xs)",
            lineHeight: "var(--leading-body)",
            color: hot ? "var(--accent)" : "var(--fg-3)",
            textDecoration: "underline",
            textDecorationThickness: 1,
            textUnderlineOffset: 2,
            background: "transparent",
            border: "none",
            padding: 0,
            textAlign: "start",
            alignSelf: "flex-start",
            cursor: "pointer",
            borderRadius: "var(--radius-s)",
          }}
        >
          {label}
        </button>
      ) : (
        <span
          data-card-asked-label=""
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "var(--text-xs)",
            lineHeight: "var(--leading-body)",
            color: "var(--fg-3)",
          }}
        >
          {label}
        </span>
      )}
      {askedInBubble(asked) ? (
        <QuestionBubble text={text} open={open} onOpenChange={setOpen} />
      ) : text.trim() ? (
        <span
          data-card-asked-name=""
          style={{
            fontSize: "var(--text-sm)",
            lineHeight: "var(--leading-body)",
            color: "var(--fg-2)",
          }}
        >
          {text}
        </span>
      ) : null}
    </div>
  );
}
