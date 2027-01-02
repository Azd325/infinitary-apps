import { formatNumber, formatTime } from "@shared/i18n/format";
import * as m from "@shared/i18n/messages.generated";
import type { PersonTerminal } from "@shared/personTerminals";
import type { Theme } from "@shared/preferences";
import type { Terminal } from "@xterm/xterm";
import { useCallback, useEffect, useId, useState } from "react";
import { useCommandKeys } from "../app/keyHints";
import { useShellStore } from "../app/store";
import { lendOwnFinder } from "../cards/cardFind";
import { useStageFocusable } from "../cards/SurfaceReveal";
import { Button, IconButton } from "../design";
import { useCardFindField } from "../design/cards/CardFind";
import { CardCorner } from "../design/cards/CardSize";
import { CARD_MAX_HEIGHT, ResponseCard } from "../design/cards/ResponseCard";
import { TabStrip } from "../design/core/TabStrip";
import {
  askDone,
  chooseTerminal,
  endTerminal,
  followTerminals,
  keepTerminal,
  keyboardIsOurs,
  lendDrawnTerminal,
  pickPlace,
  putUpPlaces,
  sendSelection,
  shownTerminal,
  tabbedTerminals,
  terminalEnded,
  terminalGone,
  terminalTabs,
  uncoverTerminal,
  usePersonTerminals,
} from "./personTerminals";
import { TerminalPlaces } from "./TerminalPlaces";
import { TerminalView } from "./TerminalView";
import { findInTerminal, type TerminalMatch } from "./terminalFind";
import type { SessionFacts, SessionState } from "./terminalSession";

/** Keys slower than this to reach the shell are worth a word; quicker ones feel at once. */
const SLOW_KEYS_MS = 150;

const PLUS = (
  <svg
    width={16}
    height={16}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M12 5v14" />
    <path d="M5 12h14" />
  </svg>
);

/**
 * The person's own terminals on the stage (docs/terminals.md, "Your own
 * terminals"; the design skill's `components/cards/Terminals.prompt.md`): a
 * view the app holds, with a tab per open terminal on any computer, or the
 * list of places one can open on.
 */
export function TerminalsCard({ theme, onDrawn }: { theme: Theme; onDrawn: () => void }) {
  const state = usePersonTerminals();
  const terminals = tabbedTerminals(state);
  const shown = shownTerminal(state);
  const picking = state.picking || !shown;
  const findField = useCardFindField();
  const fresh = useCommandKeys("terminal.new");
  const ids = useId();

  useEffect(followTerminals, []);
  const ready = state.terminals !== null || state.places !== null;
  useEffect(() => {
    if (ready) onDrawn();
  }, [ready, onDrawn]);
  const missing = state.terminals !== null && !shown && !state.picking && !state.starting;
  useEffect(() => {
    if (missing) void putUpPlaces();
  }, [missing]);

  return (
    <ResponseCard
      width="100%"
      minHeight={0}
      title={m.terminalTitle()}
      style={{ height: CARD_MAX_HEIGHT }}
      bodyStyle={{
        marginTop: 0,
        paddingBlock: 0,
        paddingInline: 0,
        overflow: "hidden",
        scrollbarGutter: "auto",
      }}
      chrome={
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--space-2)",
            padding: "var(--space-1) var(--space-2) 0 0",
            boxShadow: "inset 0 -1px 0 var(--line-1)",
            flexShrink: 0,
            minWidth: 0,
          }}
        >
          {findField ? (
            <span style={{ flex: 1, minWidth: 0, padding: "0 0 var(--space-1) var(--space-3)" }}>
              {findField}
            </span>
          ) : terminals.length > 0 ? (
            <>
              <div style={{ minWidth: 0, alignSelf: "flex-end" }}>
                <TabStrip
                  label={m.terminalTitle()}
                  tabs={terminalTabs(terminals).map(({ run, label }) => ({ id: run, label }))}
                  chosen={picking ? "" : (shown?.run ?? "")}
                  onChoose={chooseTerminal}
                  tabId={(run) => `${ids}-tab-${run}`}
                  panelId={() => `${ids}-panel`}
                  data="terminal-tab"
                />
              </div>
              <IconButton
                data-terminal-new=""
                label={m.commandTerminalNew()}
                {...fresh}
                size={26}
                onClick={() => void pickPlace()}
              >
                {PLUS}
              </IconButton>
            </>
          ) : (
            <span
              style={{
                padding: "var(--space-2) var(--space-4)",
                fontSize: "var(--text-md)",
                fontWeight: "var(--weight-medium)",
                color: "var(--fg-1)",
              }}
            >
              {m.terminalTitle()}
            </span>
          )}
          <CardCorner style={{ marginInlineStart: "auto", paddingBottom: "var(--space-1)" }} />
        </div>
      }
    >
      <div
        data-terminals=""
        id={`${ids}-panel`}
        {...(picking || !shown
          ? {}
          : { role: "tabpanel", "aria-labelledby": `${ids}-tab-${shown.run}` })}
        style={{ height: "100%", minHeight: 0 }}
      >
        {picking || !shown ? (
          <TerminalPlaces back={shown !== undefined} />
        ) : (
          <ShownTerminal key={shown.run} terminal={shown} theme={theme} />
        )}
      </div>
    </ResponseCard>
  );
}

function ShownTerminal({ terminal, theme }: { terminal: PersonTerminal; theme: Theme }) {
  const { run, name } = terminal;
  const ending = usePersonTerminals((s) => (s.ending?.run === run ? s.ending : null));
  const refusal = usePersonTerminals((s) => s.refusal);
  const uncovered = usePersonTerminals((s) => s.uncovered.includes(run));
  const focusable = useStageFocusable();
  const asked = usePersonTerminals((s) => s.focus === true) && focusable;
  const selected = usePersonTerminals((s) => s.selected);
  const details = useShellStore((s) => s.privateDetailsShown);
  const gone = usePersonTerminals((s) => s.gone.some((each) => each.run === run));
  const [state, setState] = useState<SessionState>({ kind: gone ? "gone" : "open" });
  const [facts, setFacts] = useState<SessionFacts>({});
  const leave = useCommandKeys("regions.next").keys;
  const covered = !details && !uncovered;
  const { closed } = terminal;
  // No shell is drawn to type in, or End's question stands over it.
  const takesNoKeys = covered || closed !== undefined || ending !== null;
  const reading = usePersonTerminals((s) => s.reading);
  useEffect(() => {
    if (asked && takesNoKeys && !reading) askDone();
  }, [asked, takesNoKeys, reading]);

  const follow = (next: SessionState) => {
    setState(next);
    if (next.kind === "ended") void terminalEnded(run);
    else if (next.kind === "gone") terminalGone(run);
  };
  const lend = useCallback((drawn: Terminal) => {
    const giveBack = lendDrawnTerminal({
      selection: () => drawn.getSelection(),
      clearSelection: () => drawn.clearSelection(),
    });
    const chosen = drawn.onSelectionChange(() =>
      usePersonTerminals.setState({ selected: drawn.getSelection().trim() !== "" }),
    );
    let matches: TerminalMatch[] = [];
    let lit = "";
    const stopFinding = lendOwnFinder({
      find: (words) => {
        matches = findInTerminal(drawn, words);
        return matches.length;
      },
      show: (index, reveal) => {
        const match = matches[index];
        if (!match) return;
        const key = JSON.stringify(match);
        if (key !== lit || !drawn.hasSelection())
          drawn.select(match.column, match.row, match.cells);
        lit = key;
        if (reveal) drawn.scrollToLine(Math.max(0, match.row - Math.floor(drawn.rows / 2)));
      },
      clear: () => {
        if (lit) drawn.clearSelection();
        lit = "";
      },
    });
    return () => {
      stopFinding();
      chosen.dispose();
      giveBack();
    };
  }, []);

  const lost = state.kind === "lost";
  const words =
    closed === "policy"
      ? m.terminalClosedPolicy({ computer: name })
      : closed
        ? m.terminalClosedSwitch({ computer: name })
        : gone
          ? m.cardTerminalGone({ computer: name })
          : lost
            ? m.cardTerminalLost({
                computer: name,
                time: formatTime(state.at, {
                  hour: "numeric",
                  minute: "2-digit",
                  second: "2-digit",
                }),
              })
            : state.kind === "refused"
              ? state.words
              : refusal;
  const slow = facts.delayMs !== undefined && facts.delayMs >= SLOW_KEYS_MS ? facts.delayMs : null;

  return (
    <div
      data-terminal-shown={run}
      data-terminal-state={closed ? "closed" : gone ? "gone" : state.kind}
      style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}
    >
      <div
        // Terminals read left to right in every language.
        dir="ltr"
        style={{
          position: "relative",
          flex: 1,
          minHeight: 0,
          padding: "var(--space-2) 0 var(--space-2) var(--space-3)",
          background: "var(--bg-0)",
          opacity: lost || gone || state.kind === "refused" ? 0.6 : 1,
        }}
      >
        {!closed && (
          <TerminalView
            run={run}
            label={m.cardTerminalLabel({ computer: name })}
            theme={theme}
            height="100%"
            covered={covered}
            focus={asked && !takesNoKeys}
            mayFocus={keyboardIsOurs}
            onFocused={askDone}
            onReturn={() => {}}
            onState={follow}
            onFacts={(next) => setFacts((now) => ({ ...now, ...next }))}
            onDrawn={lend}
          />
        )}
        {covered && !closed && (
          <div
            data-terminal-cover=""
            dir="auto"
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "var(--space-3)",
              fontSize: "var(--text-sm)",
              color: "var(--fg-2)",
            }}
          >
            {m.cardTerminalCovered()}
            <Button variant="secondary" size="sm" onClick={() => uncoverTerminal(run)}>
              {m.cardTerminalShow()}
            </Button>
          </div>
        )}
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          columnGap: "var(--space-4)",
          rowGap: "var(--space-1)",
          padding: "var(--space-2) var(--space-2) var(--space-2) var(--space-3)",
          borderTop: "1px solid var(--line-1)",
          fontSize: "var(--text-sm)",
          color: "var(--fg-3)",
          flexShrink: 0,
        }}
      >
        {ending ? (
          <EndQuestion running={ending.running} />
        ) : (
          <>
            <span data-terminal-computer="" style={{ color: "var(--fg-1)" }}>
              {name}
            </span>
            {words ? (
              <span
                role="status"
                data-terminal-words=""
                style={{ color: "var(--warn)", overflowWrap: "anywhere" }}
              >
                {words}
              </span>
            ) : (
              <>
                <span>{m.terminalAsYou()}</span>
                <span style={{ fontFamily: "var(--font-mono)" }}>{terminal.shell}</span>
                {facts.running && !covered && (
                  <span data-terminal-running="" style={{ color: "var(--fg-2)" }}>
                    {m.terminalRunning({ command: facts.running })}
                  </span>
                )}
                {slow !== null && (
                  <span data-terminal-slow="">
                    {m.terminalSlow({ ms: formatNumber(Math.round(slow)) })}
                  </span>
                )}
                {leave && !selected && <span>{m.cardTerminalLeave({ keys: leave })}</span>}
              </>
            )}
            <span
              style={{ marginInlineStart: "auto", display: "inline-flex", gap: "var(--space-2)" }}
            >
              {selected && !covered && (
                <Button
                  variant="secondary"
                  size="sm"
                  data-terminal-send=""
                  // The press keeps the selection it sends.
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={sendSelection}
                >
                  {m.commandTerminalSend()}
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                data-terminal-end=""
                onClick={() => void endTerminal()}
              >
                {m.terminalEnd()}
              </Button>
            </span>
          </>
        )}
      </div>
    </div>
  );
}

/** What End asks while a command may still run. */
function EndQuestion({ running }: { running: string | null }) {
  const keep = useCallback((button: HTMLButtonElement | null) => button?.focus(), []);
  return (
    <div
      role="alertdialog"
      aria-label={m.terminalEnd()}
      data-terminal-ending=""
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        event.nativeEvent.stopImmediatePropagation();
        keepTerminal();
      }}
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "var(--space-2)",
        width: "100%",
      }}
    >
      <span style={{ color: "var(--fg-1)", overflowWrap: "anywhere", marginInlineEnd: "auto" }}>
        {running ? m.terminalEndRunning({ command: running }) : m.terminalEndUnknown()}
      </span>
      <Button ref={keep} variant="ghost" size="sm" onClick={keepTerminal}>
        {m.terminalKeep()}
      </Button>
      <Button
        variant="danger"
        size="sm"
        data-terminal-end-sure=""
        onClick={() => void endTerminal(true)}
      >
        {m.terminalEnd()}
      </Button>
    </div>
  );
}
