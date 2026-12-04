import * as m from "@shared/i18n/messages.generated";
import { useShellStore } from "../app/store";
import { KeyedText } from "../cards/TaskKey";
import { Button, IconButton } from "../design";
import { removeQuestionWords, removeRefusalWords } from "../plugins/PanelRemoveBar";
import type { RemoveState } from "../plugins/panelRemoveFlow";
import type { RemoveFlow } from "../plugins/panelRemoveQuestion";

/**
 * A Settings → Panels row's part in removing its panel (design skill
 * `components/core/PanelsSettings.prompt.md`, "Removing a row"): the Remove
 * button after the switch, the question the row turns into, and the line an
 * app or runbook row shows for ⌫ in place of its state.
 */

export function TrashIcon() {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}

export function RowRemoveButton({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <IconButton
      label={m.panelRemoveNamed({ title })}
      size={24}
      tabIndex={-1}
      data-panels-remove=""
      style={{ color: "var(--fg-3)", flexShrink: 0 }}
      // A press here is the button's, never the start of a row drag.
      onPointerDown={(event) => event.stopPropagation()}
      onClick={onPress}
    >
      <TrashIcon />
    </IconButton>
  );
}

/** The row as one question in place, or the refusal that answered it. */
export function RowQuestion({
  state,
  flow,
}: {
  state: Exclude<RemoveState, { kind: "idle" }>;
  flow: RemoveFlow;
}) {
  const refused = state.kind === "refused";
  const words = refused ? removeRefusalWords(state) : removeQuestionWords(state.panel);
  const close = () => flow.dispatch({ kind: "close" });
  return (
    <>
      <span
        data-panels-question=""
        title={words}
        style={{
          flex: 1,
          minWidth: 0,
          fontSize: "var(--text-sm)",
          color: refused ? "var(--fg-2)" : "var(--fg-1)",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {refused ? <KeyedText text={words} /> : words}
      </span>
      <span style={{ display: "flex", gap: "var(--space-2)", flexShrink: 0 }}>
        {refused ? (
          <Button variant="secondary" size="sm" autoFocus onClick={close}>
            {m.panelRemoveOk()}
          </Button>
        ) : (
          <>
            <Button
              variant="secondary"
              size="sm"
              autoFocus
              disabled={state.kind === "removing"}
              onClick={close}
            >
              {m.panelRemoveCancel()}
            </Button>
            <Button
              variant="danger"
              size="sm"
              pending={state.kind === "removing"}
              pendingLabel={m.panelRemoving()}
              onClick={() => flow.dispatch({ kind: "remove" })}
            >
              {m.panelRemoveConfirm()}
            </Button>
          </>
        )}
      </span>
    </>
  );
}

/** What ⌫ says on a row whose panel cannot be removed here. */
export function RowKeptLine({ kind }: { kind: "app" | "runbook" }) {
  return (
    <span
      data-panels-kept={kind}
      role="status"
      style={{
        marginInlineStart: "auto",
        display: "flex",
        alignItems: "center",
        gap: "var(--space-2)",
        minWidth: 0,
        fontSize: "var(--text-sm)",
        color: "var(--fg-3)",
      }}
    >
      <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
        {kind === "app" ? m.settingsPanelsAppOnlyHides() : m.settingsPanelsRunbookOnly()}
      </span>
      {kind === "runbook" && (
        <Button
          variant="ghost"
          size="sm"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={() => useShellStore.setState({ settingsSection: "runbooks" })}
        >
          {m.settingsPanelsRunbooks()}
        </Button>
      )}
    </span>
  );
}
