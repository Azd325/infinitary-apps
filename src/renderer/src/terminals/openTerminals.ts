import type { CardAction } from "@shared/cards";
import { formatList } from "@shared/i18n/format";
import * as m from "@shared/i18n/messages.generated";
import { type PersonTerminal, TERMINAL_OWN_ID } from "@shared/personTerminals";
import { personTerminalWords } from "@shared/personTerminalWords";
import type { TaskView } from "@shared/tasks";
import { useEffect } from "react";
import { useBoardRows } from "../character/crew/useCrewBoard";
import { followTerminals, usePersonTerminals } from "./personTerminals";

type Row = Pick<TaskView, "title" | "requiredAction">;

/**
 * What an update says of the terminals still open, or null with none: an
 * update or restart of a computer ends the ones on it (docs/terminals.md,
 * "Where a terminal lives"): the steps' by their task, the person's own by
 * where each started. `computer` names only its own.
 */
export function openTerminalWords(
  rows: readonly Row[],
  terminals: readonly PersonTerminal[],
  computer?: string,
): string | null {
  // A window's own shells run on while the computers update; only its own update asks for them.
  const ends = (on: string) => (computer === undefined ? on !== TERMINAL_OWN_ID : on === computer);
  const names = [
    ...rows
      .filter(({ requiredAction }) => requiredAction?.run && ends(requiredAction.run.computer))
      .map(({ title }) => title),
    ...terminals.filter((each) => ends(each.computer)).map(personTerminalWords),
  ];
  return names.length > 0 ? m.updateEndsTerminals({ names: formatList(names) }) : null;
}

/** `openTerminalWords` as the board stands now; `asked` false reads no board. */
export function useOpenTerminalWords(asked: boolean, computer?: string): string | null {
  const rows = useBoardRows(asked);
  const terminals = usePersonTerminals((s) => s.terminals);
  useEffect(() => (asked ? followTerminals() : undefined), [asked]);
  return asked ? openTerminalWords(rows ?? [], terminals ?? [], computer) : null;
}

/** The computer a card's button updates, if it updates one. */
export function updatedComputer({ effect }: Pick<CardAction, "effect">): string | undefined {
  return effect?.kind === "open" ? effect.update : undefined;
}
