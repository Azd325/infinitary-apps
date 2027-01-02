import * as m from "@shared/i18n/messages.generated";
import type { TerminalPlace } from "@shared/personTerminals";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { commandMatches } from "../app/commandRows";
import { useStageFocusable } from "../cards/SurfaceReveal";
import { Input } from "../design/core/Input";
import { focusWithRing } from "../design/focus";
import {
  askDone,
  keyboardIsOurs,
  leavePlaces,
  startTerminal,
  usePersonTerminals,
} from "./personTerminals";

/** A list this long gets a field that narrows it; a shorter one is read at a glance. */
const FIELD_FROM = 9;

type Row = {
  place: TerminalPlace;
  /** Absent for the computer's home folder. */
  project?: { name: string; folder: string };
  closed: string | null;
};

function closedWords({ closed, name }: TerminalPlace): string | null {
  if (!closed) return null;
  if (closed === "older") return m.terminalClosedOlder({ computer: name });
  if (closed === "policy") return m.terminalClosedPolicy({ computer: name });
  return m.terminalClosedSwitch({ computer: name });
}

/**
 * Where a terminal can open (docs/terminals.md, "Your own terminals"): this
 * window's computer first, then each other one in reach, each with its home
 * folder and its projects. One list on the keyboard: the arrows move, Return
 * opens, and typing narrows a long one.
 */
export function TerminalPlaces({ back }: { back: boolean }) {
  const places = usePersonTerminals((s) => s.places);
  const lit = usePersonTerminals((s) => s.lit);
  const starting = usePersonTerminals((s) => s.starting);
  const refusal = usePersonTerminals((s) => s.refusal);
  const focusable = useStageFocusable();
  const focus = usePersonTerminals((s) => s.focus === true) && focusable;
  const [query, setQuery] = useState("");
  const [at, setAt] = useState<number | null>(null);
  const list = useId();
  const keys = useRef<HTMLDivElement>(null);

  const all = useMemo(
    () =>
      (places ?? []).flatMap((place): Row[] => {
        const closed = closedWords(place);
        return [
          { place, closed },
          ...(closed ? [] : place.projects.map((project) => ({ place, project, closed }))),
        ];
      }),
    [places],
  );
  const rows = query.trim()
    ? all.filter(({ place, project }) =>
        commandMatches(place.name, query, project ? [project.name, project.folder] : []),
      )
    : all;
  const opens = rows.flatMap((row, index) => (row.closed ? [] : [index]));
  const first =
    opens.find((index) => lit !== null && rows[index]?.place.computer === lit) ?? opens[0] ?? -1;
  const chosen = at !== null && opens.includes(at) ? at : first;
  const field = all.length >= FIELD_FROM;

  useEffect(() => {
    if (!focus || places === null) return;
    const target = keys.current?.querySelector<HTMLElement>("input") ?? keys.current;
    if (target && keyboardIsOurs()) focusWithRing(target, { preventScroll: true });
    askDone();
  }, [focus, places]);
  useLayoutEffect(() => {
    if (chosen >= 0)
      document.getElementById(`${list}-${chosen}`)?.scrollIntoView({ block: "nearest" });
  }, [chosen, list]);

  const open = (index: number) => {
    const row = rows[index];
    if (row && !row.closed) void startTerminal(row.place.computer, row.project?.folder);
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.nativeEvent.isComposing || event.metaKey || event.ctrlKey || event.altKey) return;
    const here = opens.indexOf(chosen);
    const move = (to: number) => setAt(opens[(to + opens.length) % opens.length] ?? null);
    if (event.key === "ArrowDown") move(here + 1);
    else if (event.key === "ArrowUp") move(here - 1);
    else if (event.key === "Home" && !field) move(0);
    else if (event.key === "End" && !field) move(opens.length - 1);
    else if (event.key === "Enter" && !event.repeat) open(chosen);
    else if (event.key === "Escape" && back) {
      event.stopPropagation();
      event.nativeEvent.stopImmediatePropagation();
      leavePlaces();
    } else return;
    event.preventDefault();
  };
  const choosing = {
    "aria-label": m.terminalPlacesLabel(),
    "aria-controls": list,
    "aria-activedescendant": chosen >= 0 ? `${list}-${chosen}` : undefined,
  };

  return (
    <div
      data-terminal-places=""
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--space-3)",
        height: "100%",
        minHeight: 0,
        boxSizing: "border-box",
        padding: "var(--space-4)",
      }}
    >
      <div style={{ fontSize: "var(--text-sm)", color: "var(--fg-2)" }}>
        {m.terminalPlacesLabel()}
      </div>
      {refusal && (
        <div
          role="alert"
          data-terminal-refusal=""
          style={{ fontSize: "var(--text-sm)", color: "var(--warn)" }}
        >
          {refusal}
        </div>
      )}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the listbox itself, or the field inside it, holds the keys */}
      <div
        ref={keys}
        onKeyDown={onKeyDown}
        {...(field
          ? {}
          : {
              "data-terminal-places-keys": "",
              id: list,
              role: "listbox",
              tabIndex: 0,
              "aria-label": choosing["aria-label"],
              "aria-activedescendant": choosing["aria-activedescendant"],
              "aria-busy": starting || undefined,
            })}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: field ? "var(--space-2)" : "var(--space-1)",
          minHeight: 0,
          overflowY: field ? undefined : "auto",
          padding: field ? undefined : "0 var(--space-1) var(--space-1)",
          borderRadius: "var(--radius-m)",
        }}
      >
        {field && (
          <Input
            data-terminal-places-keys=""
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
            {...choosing}
            placeholder={m.terminalPlacesFind()}
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(event) => {
              setQuery(event.currentTarget.value);
              setAt(null);
            }}
          />
        )}
        {field ? (
          <div
            id={list}
            role="listbox"
            aria-label={m.terminalPlacesLabel()}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--space-1)",
              minHeight: 0,
              overflowY: "auto",
            }}
          >
            {drawn()}
          </div>
        ) : (
          drawn()
        )}
      </div>
      {places !== null && rows.length === 0 && !refusal && (
        <p role="status" style={{ margin: 0, fontSize: "var(--text-sm)", color: "var(--fg-3)" }}>
          {m.shellCommandSearchNoMatch()}
        </p>
      )}
    </div>
  );

  function drawn() {
    return rows.map(({ place, project, closed }, index) => {
      const previous = rows[index - 1];
      const startsComputer = previous?.place.computer !== place.computer;
      const label = project?.name ?? m.terminalPlaceHome();
      return (
        <div key={`${place.computer}/${project?.folder ?? ""}`} role="presentation">
          {startsComputer && (
            <div
              role="presentation"
              style={{
                padding: "var(--space-2) var(--space-3) var(--space-1)",
                marginTop: index > 0 ? "var(--space-2)" : undefined,
                fontSize: "var(--text-sm)",
                fontWeight: 500,
                color: "var(--fg-1)",
                overflowWrap: "anywhere",
              }}
            >
              {place.here ? m.terminalPlaceHere({ computer: place.name }) : place.name}
            </div>
          )}
          {/* The list keeps focus and names the lit row (aria-activedescendant). */}
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: the list's own keys choose and open rows */}
          <div
            id={`${list}-${index}`}
            role="option"
            tabIndex={-1}
            aria-selected={index === chosen}
            aria-disabled={closed !== null || undefined}
            aria-label={`${place.name}: ${label}`}
            data-terminal-place={place.computer}
            data-terminal-folder={project?.folder}
            onPointerMove={() => {
              if (!closed && index !== chosen) setAt(index);
            }}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => open(index)}
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "baseline",
              columnGap: "var(--space-3)",
              padding: "var(--space-1) var(--space-3)",
              borderRadius: "var(--radius-m)",
              background: index === chosen ? "var(--accent-dim)" : "transparent",
              cursor: closed ? "default" : "pointer",
              fontSize: "var(--text-sm)",
            }}
          >
            {closed ? (
              <span data-terminal-closed="" style={{ color: "var(--fg-3)" }}>
                {closed}
              </span>
            ) : (
              <>
                <span
                  style={{
                    color: index === chosen ? "var(--fg-1)" : "var(--fg-2)",
                    overflowWrap: "anywhere",
                  }}
                >
                  {label}
                </span>
                {project && (
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "var(--text-xs)",
                      color: "var(--fg-3)",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {project.folder}
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      );
    });
  }
}
