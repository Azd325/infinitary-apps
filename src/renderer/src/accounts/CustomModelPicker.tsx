import type { CustomListedModel } from "@shared/customApi";
import { formatList } from "@shared/i18n/format";
import * as m from "@shared/i18n/messages.generated";
import { useId, useRef, useState } from "react";
import { Button } from "../design";
import { focusWithRing } from "../design/focus";
import { FormInput } from "./FormInput";

const digits = (value: string) => Number(value.replace(/[^0-9]/g, "")) || 0;

/**
 * The server's listed models above the form's lines: a filter by any part of
 * the ID with its count, Add N shown, and one pill per model that adds its
 * line, or takes it away again once added.
 */
export function CustomListedModels({
  listed,
  added,
  disabled,
  onAdd,
  onRemove,
}: {
  listed: CustomListedModel[];
  /** The IDs the form's lines already hold. */
  added: ReadonlySet<string>;
  disabled: boolean;
  onAdd: (entries: CustomListedModel[]) => void;
  onRemove: (modelId: string) => void;
}) {
  const [filter, setFilter] = useState("");
  const filterField = useRef<HTMLInputElement>(null);
  const query = filter.trim().toLowerCase();
  const shown = listed.filter((entry) => entry.id.toLowerCase().includes(query));
  const addable = shown.filter((entry) => !entry.notChat && !added.has(entry.id));
  return (
    <div className="fm-custom-avail" data-custom-listed-models>
      <p className="fm-custom-hint">
        {listed.length
          ? m.accountsCustomApiListed({ count: listed.length })
          : m.accountsCustomApiListedNone()}
      </p>
      {listed.length > 0 && (
        <div className="fm-custom-pick-tools">
          <FormInput
            ref={filterField}
            type="search"
            spellCheck={false}
            autoComplete="off"
            aria-label={m.accountsCustomApiFilterModels()}
            placeholder={m.accountsCustomApiFilterModels()}
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          />
          <span className="fm-custom-pick-count" data-custom-shown-count>
            {m.accountsCustomApiShownCount({
              shown: String(shown.length),
              count: String(listed.length),
            })}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={!addable.length || disabled}
            onClick={() => {
              onAdd(addable);
              // The button turns disabled once every shown model is added, so the
              // keyboard stays in the picker on the filter rather than falling to the page.
              if (filterField.current) focusWithRing(filterField.current);
            }}
          >
            {addable.length
              ? m.accountsCustomApiAddShown({ count: addable.length })
              : m.accountsCustomApiAllShownAdded()}
          </Button>
        </div>
      )}
      {listed.length > 0 && !shown.length && (
        <p className="fm-custom-hint">{m.accountsCustomApiNoMatch()}</p>
      )}
      {shown.map((entry) => {
        const on = added.has(entry.id);
        return (
          <button
            type="button"
            key={entry.id}
            className="fm-custom-pick"
            data-custom-listed={entry.id}
            aria-pressed={entry.notChat ? undefined : on}
            disabled={entry.notChat || disabled}
            onClick={() => (on ? onRemove(entry.id) : onAdd([entry]))}
          >
            {entry.notChat ? "" : on ? "✓ " : "+ "}
            {entry.id}
            {entry.notChat && (
              <span className="fm-custom-pick-note">
                {" · "}
                {m.accountsCustomApiNotChat()}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

type Sized = { id: string; context: number; output: number };

/** A line with no ID yet is still being typed, so it asks for no sizes. */
export const lacksSizes = (line: Sized) =>
  Boolean(line.id.trim()) && (!line.context || !line.output);

/**
 * Fills only each line's empty sizes, so a typed or listed size stands. A line
 * the fill would leave with its output not below its context keeps its gap,
 * and `crossed` says one did.
 */
export function fillEmptySizes<Line extends Sized>(
  lines: Line[],
  context: number,
  output: number,
): { lines: Line[]; filled: Line[]; crossed: boolean } {
  let crossed = false;
  const filled: Line[] = [];
  const next = lines.map((line) => {
    if (!lacksSizes(line)) return line;
    const after = { context: line.context || context, output: line.output || output };
    if (after.context === line.context && after.output === line.output) return line;
    if (after.context && after.output && after.output >= after.context) {
      crossed = true;
      return line;
    }
    const changed = { ...line, ...after };
    filled.push(changed);
    return changed;
  });
  return { lines: next, filled, crossed };
}

/** The most models the fill row names before it counts the rest. */
const NAMED = 3;
/**
 * Marks each model's place in the sentence, so the sentence stays one message
 * while an ID is drawn as an ID that never breaks at its hyphens.
 */
const NAME_MARK = "\u0000";

/**
 * One row above the lines while any lacks a size: it names those models, takes
 * one context and one output size, and Fill N models. `onFill` answers the
 * refusal's words, or nothing once it filled.
 */
export function CustomFillSizes({
  models,
  disabled,
  onFill,
}: {
  /** The IDs of the lines missing a size, in the lines' order. */
  models: string[];
  disabled: boolean;
  onFill: (context: number, output: number) => string | undefined;
}) {
  const [context, setContext] = useState(0);
  const [output, setOutput] = useState(0);
  const [refusal, setRefusal] = useState("");
  const id = useId();
  const count = models.length;
  const named = models.slice(0, NAMED);
  const rest = count - named.length;
  return (
    <div className="fm-custom-fill" data-custom-fill>
      <span>
        {m
          .accountsCustomApiUnsized({
            count,
            models: formatList([
              ...named.map((_, index) => `${NAME_MARK}${index}${NAME_MARK}`),
              ...(rest > 0 ? [m.accountsCustomApiUnsizedMore({ count: rest })] : []),
            ]),
          })
          .split(NAME_MARK)
          .map((part, index) =>
            // Odd parts are the marked places, each a model ID drawn whole in the mono face.
            index % 2 ? (
              <span key={part} className="fm-custom-fill-name">
                {named[Number(part)]}
              </span>
            ) : (
              part
            ),
          )}
      </span>
      <label className="fm-custom-fill-size" htmlFor={`${id}-context`}>
        <span>{m.accountsCustomApiContext()}</span>
        <FormInput
          id={`${id}-context`}
          mono
          inputMode="numeric"
          invalid={Boolean(refusal) && !context && !output}
          value={context ? String(context) : ""}
          onChange={(event) => {
            setRefusal("");
            setContext(digits(event.target.value));
          }}
        />
      </label>
      <label className="fm-custom-fill-size" htmlFor={`${id}-output`}>
        <span>{m.accountsCustomApiOutput()}</span>
        <FormInput
          id={`${id}-output`}
          mono
          inputMode="numeric"
          invalid={Boolean(refusal)}
          value={output ? String(output) : ""}
          onChange={(event) => {
            setRefusal("");
            setOutput(digits(event.target.value));
          }}
        />
      </label>
      <Button
        variant="secondary"
        size="sm"
        disabled={disabled}
        onClick={() => {
          const refused = onFill(context, output);
          setRefusal(refused ?? "");
          if (refused) return;
          setContext(0);
          setOutput(0);
        }}
      >
        {m.accountsCustomApiFillModels({ count })}
      </Button>
      {refusal && (
        <p role="alert" className="fm-custom-field-error" data-custom-error="fill">
          {refusal}
        </p>
      )}
    </div>
  );
}
