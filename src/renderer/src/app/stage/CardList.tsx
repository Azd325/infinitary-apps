import {
  type Card,
  type CardPresentation,
  cardPresentation,
  firstmateOwnCard,
} from "@shared/cards";
import { formatDate, formatTime } from "@shared/i18n/format";
import * as m from "@shared/i18n/messages.generated";
import { type KeyboardEvent, useId, useLayoutEffect, useRef, useState } from "react";
import { useCardTask } from "../../cards/cardTask";
import { taskKeyIndex } from "../../cards/taskLinks";
import { Badge, type BadgeTone } from "../../design/core/Badge";
import { IconButton } from "../../design/core/IconButton";
import { isHeldEntry, type StackEntry } from "../stack";

/**
 * The card list (design skill CardStack, "The list view"): the entries the
 * stack holds, one 44 px row each in the pager's order, and the cards put
 * aside folded at its foot. It is one Tab stop: the lit row is the stack's
 * shown entry (`cardIndex`), so the window's card commands act on it, and
 * opening a row shows that entry in front of the list.
 */
export type CardListProps = {
  entries: readonly StackEntry[];
  aside: readonly Card[];
  lit: number;
  unreadIds: readonly string[];
  width: number;
  /** In front of the list (Depth): the stage's scale and fade, never a wait. */
  resting: boolean;
  onLight: (index: number) => void;
  onOpen: (index: number) => void;
  onPutAside: (entry: StackEntry) => void;
  onDone: (card: Card) => void;
  onBringBack: (card: Card) => void;
};

const ROW_HEIGHT = 44;
/** Two 28 px buttons and their gap: the time and the quick actions share it, so nothing moves. */
const QUICK_WIDTH = 28 * 2 + 4;

const kindChip: Record<CardPresentation, { label: () => string; tone: BadgeTone }> = {
  decision: { label: () => m.uiCardKindDecision(), tone: "accent" },
  note: { label: () => m.uiCardKindNote(), tone: "neutral" },
  attention: { label: () => m.uiCardKindAttention(), tone: "danger" },
};

/** The note's own acknowledgement, when it is the only thing the card asks. */
const doneOf = (card: Card) => (card.actions.length === 0 ? card.noteDone : undefined);

/** When a card arrived: the time today, the date before. */
function arrived(at: number, now = Date.now()): string {
  const day = new Date(now);
  day.setHours(0, 0, 0, 0);
  return at >= day.getTime()
    ? formatTime(at, { hour: "numeric", minute: "2-digit" })
    : formatDate(at, { month: "short", day: "numeric" });
}

/** A held view's heading and the word its chip carries. */
function heldHeading(entry: StackEntry): { chip: string; title: string } {
  const task = (id: string | undefined) => (id ? taskKeyIndex.byId(id) : undefined);
  if (entry.recordTaskId)
    return { chip: m.uiCardTaskRecord(), title: task(entry.recordTaskId)?.title ?? "" };
  if (entry.browserTaskId)
    return { chip: m.cardBrowserWord(), title: task(entry.browserTaskId)?.title ?? "" };
  if (entry.crewmateTaskId)
    return { chip: m.taskTabCrewmate(), title: task(entry.crewmateTaskId)?.title ?? "" };
  if (entry.conversation) return { chip: m.shellConversationHeading(), title: "" };
  if (entry.panelCard) return { chip: entry.panelCard.title, title: "" };
  return { chip: m.cardPastMeta(), title: "" };
}

const minusIcon = <path d="M5 12h14" />;
const checkIcon = <path d="m5 12.5 4.5 4.5L19 7.5" />;
const icon = (path: React.ReactNode) => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {path}
  </svg>
);

export function CardList({
  entries,
  aside,
  lit,
  unreadIds,
  width,
  resting,
  onLight,
  onOpen,
  onPutAside,
  onDone,
  onBringBack,
}: CardListProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const [asideOpen, setAsideOpen] = useState(false);
  const rowId = useId();
  const optionId = (index: number) => `${rowId}-${index}`;
  const litIndex = Math.max(0, Math.min(lit, entries.length - 1));

  // The list takes the keyboard as it comes forward, unless something
  // outside the stage holds it (the message box, a panel).
  const wasResting = useRef(false);
  useLayoutEffect(() => {
    const came = resting && !wasResting.current;
    wasResting.current = resting;
    if (!came) return;
    const focused = document.activeElement;
    const free =
      focused === null ||
      focused === document.body ||
      focused.closest("[data-card-layer]") !== null ||
      focused.closest("[inert]") !== null;
    if (free) listRef.current?.focus({ preventScroll: true });
  }, [resting]);

  useLayoutEffect(() => {
    const row = listRef.current?.querySelector<HTMLElement>(`[data-list-index="${litIndex}"]`);
    row?.scrollIntoView({ block: "nearest" });
  }, [litIndex]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.nativeEvent.isComposing) return;
    const last = entries.length - 1;
    const to =
      event.key === "ArrowDown"
        ? Math.min(last, litIndex + 1)
        : event.key === "ArrowUp"
          ? Math.max(0, litIndex - 1)
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (to !== null) {
      event.preventDefault();
      if (to !== litIndex) onLight(to);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpen(litIndex);
    }
  };

  return (
    <div
      data-card-list=""
      data-card-list-resting={resting ? "" : undefined}
      inert={!resting}
      aria-hidden={resting ? undefined : true}
      style={{
        width,
        maxWidth: "100%",
        transformOrigin: "50% 50%",
        // Depth (design skill CardStack, "The list view"): the list steps back
        // as a card comes forward, with the stack's own scale and fade.
        opacity: resting ? 1 : 0,
        transform: resting ? "none" : "scale(var(--scale-stack))",
        transition:
          "opacity var(--dur-page) var(--ease-out), transform var(--dur-page) var(--ease-out)",
        pointerEvents: resting ? undefined : "none",
      }}
    >
      <div
        style={{
          background: "var(--acrylic-bg)",
          border: "1px solid var(--acrylic-border)",
          borderRadius: "var(--radius-l)",
          boxShadow: "var(--acrylic-shadow)",
          overflow: "hidden",
        }}
      >
        <div
          ref={listRef}
          role="listbox"
          tabIndex={0}
          aria-label={m.uiCardListLabel()}
          aria-activedescendant={entries.length > 0 ? optionId(litIndex) : undefined}
          onKeyDown={onKeyDown}
          data-card-list-rows=""
          style={{
            maxHeight: "min(60vh, 528px)",
            overflowY: "auto",
            outline: "none",
            padding: "var(--space-1) 0",
          }}
        >
          {entries.map((entry, index) => (
            <ListRow
              key={entry.id}
              id={optionId(index)}
              entry={entry}
              index={index}
              lit={index === litIndex}
              fresh={unreadIds.includes(entry.id)}
              onPress={() => onOpen(index)}
              onPutAside={() => onPutAside(entry)}
              onDone={onDone}
            />
          ))}
        </div>
        {aside.length > 0 && (
          <div data-card-list-aside="" style={{ borderTop: "1px solid var(--line-1)" }}>
            <button
              type="button"
              aria-expanded={asideOpen}
              onClick={() => setAsideOpen((open) => !open)}
              style={{
                all: "unset",
                boxSizing: "border-box",
                display: "flex",
                alignItems: "center",
                gap: "var(--space-2)",
                width: "100%",
                height: 36,
                padding: "0 var(--space-4)",
                cursor: "pointer",
                fontSize: "var(--text-xs)",
                color: "var(--fg-3)",
              }}
            >
              <svg
                width="10"
                height="10"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                aria-hidden="true"
                style={{
                  transform: asideOpen ? "rotate(90deg)" : "none",
                  transition: "transform var(--dur-fast) var(--ease-out)",
                }}
              >
                <path d="m9 6 6 6-6 6" />
              </svg>
              {m.uiCardListAside({ count: aside.length })}
            </button>
            {asideOpen &&
              aside.map((card) => (
                <AsideRow key={card.id} card={card} onPress={() => onBringBack(card)} />
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

type RowFacts = {
  chip: { label: string; tone: BadgeTone };
  key: string;
  title: string;
  task: string;
};

/** What a card's row says: its kind, its task's key or the first mate, its title and its task's. */
function useCardRow(card: Card): RowFacts {
  const task = useCardTask(card);
  const kind = kindChip[cardPresentation(card)];
  return {
    chip: { label: kind.label(), tone: kind.tone },
    key: firstmateOwnCard(card) ? m.crewmateFirstmate() : (task?.key ?? ""),
    title: card.title,
    task: task?.title ?? "",
  };
}

/** The lit row as command search lights its row; the pointer's row a quieter fill. */
const rowFill = (lit: boolean, hover: boolean) =>
  lit ? "var(--accent-dim)" : hover ? "color-mix(in srgb, var(--fg-1) 5%, transparent)" : undefined;

/** The kind chip's column fits the widest chip, so every row's key and title line up. */
const CHIP_WIDTH = 104;

const rowGrid = (fill: string | undefined): React.CSSProperties => ({
  display: "grid",
  gridTemplateColumns: `6px ${CHIP_WIDTH}px 72px minmax(0, 1fr) ${QUICK_WIDTH}px`,
  alignItems: "center",
  columnGap: "var(--space-3)",
  height: ROW_HEIGHT,
  padding: "0 var(--space-3) 0 var(--space-4)",
  cursor: "pointer",
  background: fill,
  transition: "background-color var(--dur-fast) var(--ease-out)",
});

const ellipsis: React.CSSProperties = {
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
};

function ListRow({
  id,
  entry,
  index,
  lit,
  fresh,
  onPress,
  onPutAside,
  onDone,
}: {
  id: string;
  entry: StackEntry;
  index: number;
  lit: boolean;
  fresh: boolean;
  onPress: () => void;
  onPutAside: () => void;
  onDone: (card: Card) => void;
}) {
  const [hover, setHover] = useState(false);
  const held = isHeldEntry(entry);
  const card = useCardRow(entry);
  const heading = held ? heldHeading(entry) : null;
  const done = held ? undefined : doneOf(entry);
  const chip = heading ? { label: heading.chip, tone: "neutral" as const } : card.chip;
  const title = heading ? heading.title : card.title;
  const newCard = fresh && !held;
  return (
    // The listbox holds the keyboard (`aria-activedescendant`); the pointer
    // presses a row, and its quick actions are the pointer's alone - the
    // window's commands do the same from the keyboard on the lit row.
    // biome-ignore lint/a11y/useKeyWithClickEvents: the listbox above takes the keys.
    <div
      id={id}
      role="option"
      tabIndex={-1}
      aria-selected={lit}
      data-list-index={index}
      data-list-row-id={entry.id}
      data-list-row-new={newCard ? "" : undefined}
      data-list-row-lit={lit ? "" : undefined}
      onClick={onPress}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      style={rowGrid(rowFill(lit, hover))}
    >
      <span
        aria-hidden="true"
        style={{
          width: 6,
          height: 6,
          borderRadius: "50%",
          background: newCard ? "var(--accent)" : "transparent",
        }}
      />
      <span style={{ display: "inline-flex" }}>
        <Badge tone={chip.tone} dot>
          {chip.label}
        </Badge>
      </span>
      <span
        style={{
          ...ellipsis,
          fontFamily: "var(--font-mono)",
          fontSize: "var(--text-xs)",
          color: "var(--fg-3)",
        }}
      >
        {held ? "" : card.key}
      </span>
      <span style={{ ...ellipsis, fontSize: "var(--text-sm)" }}>
        <span
          data-list-row-title=""
          style={{
            color: newCard ? "var(--fg-1)" : "var(--fg-2)",
            fontWeight: newCard ? 500 : 400,
          }}
        >
          {title}
        </span>
        {!held && card.task && (
          <span style={{ color: "var(--fg-3)" }}>
            {"  "}
            {card.task}
          </span>
        )}
      </span>
      <span
        style={{
          position: "relative",
          height: 28,
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
        }}
      >
        {!held && (
          <span
            data-list-row-time=""
            style={{
              position: "absolute",
              insetInlineEnd: "var(--space-1)",
              fontSize: "var(--text-xs)",
              color: "var(--fg-3)",
              fontVariantNumeric: "tabular-nums",
              opacity: hover ? 0 : 1,
              transition: "opacity var(--dur-fast) var(--ease-out)",
            }}
          >
            {arrived(entry.createdAt)}
          </span>
        )}
        <span
          data-list-row-quick=""
          // The quick actions stay in the page under the time, so the
          // window's Done reaches a note's check on the lit row.
          style={{
            display: "inline-flex",
            gap: 4,
            opacity: hover ? 1 : 0,
            transition: "opacity var(--dur-fast) var(--ease-out)",
          }}
        >
          {done && (
            <IconButton
              label={done.label}
              size={28}
              tabIndex={-1}
              data-answer-done-control=""
              onClick={(event) => {
                event.stopPropagation();
                onDone(entry);
              }}
            >
              {icon(checkIcon)}
            </IconButton>
          )}
          <IconButton
            label={m.cardLeaveAside()}
            size={28}
            tabIndex={-1}
            data-list-put-aside=""
            onClick={(event) => {
              event.stopPropagation();
              onPutAside();
            }}
          >
            {icon(minusIcon)}
          </IconButton>
        </span>
      </span>
    </div>
  );
}

function AsideRow({ card, onPress }: { card: Card; onPress: () => void }) {
  const row = useCardRow(card);
  return (
    <button
      type="button"
      data-list-aside-row={card.id}
      onClick={onPress}
      style={{
        all: "unset",
        boxSizing: "border-box",
        width: "100%",
        ...rowGrid(undefined),
        opacity: 0.72,
      }}
    >
      <span />
      <span style={{ display: "inline-flex" }}>
        <Badge tone={row.chip.tone} dot>
          {row.chip.label}
        </Badge>
      </span>
      <span
        style={{
          ...ellipsis,
          fontFamily: "var(--font-mono)",
          fontSize: "var(--text-xs)",
          color: "var(--fg-3)",
        }}
      >
        {row.key}
      </span>
      <span style={{ ...ellipsis, fontSize: "var(--text-sm)", color: "var(--fg-2)" }}>
        {row.title}
        {row.task && <span style={{ color: "var(--fg-3)" }}>{`  ${row.task}`}</span>}
      </span>
      <span
        style={{
          textAlign: "end",
          paddingInlineEnd: "var(--space-1)",
          fontSize: "var(--text-xs)",
          color: "var(--fg-3)",
        }}
      >
        {arrived(card.createdAt)}
      </span>
    </button>
  );
}
