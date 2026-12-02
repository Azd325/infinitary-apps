import { formatNumber } from "@shared/i18n/format";
import * as m from "@shared/i18n/messages.generated";
import { useEffect, useRef, useState } from "react";
import type { FormModel } from "./CustomApiForm";

/** The connection's name and every model line as typed. */
const typedLines = (label: string, rows: readonly FormModel[]) =>
  JSON.stringify([
    label.trim(),
    rows
      .filter((row) => row.id.trim())
      .map((row) => [
        row.id.trim(),
        row.context,
        row.output,
        row.reasoningProfile ?? null,
        row.reasoningChoice ?? null,
        row.statedReasoning ?? null,
        row.cacheRetention ?? null,
        row.name?.trim() || null,
        row.prices ?? null,
      ]),
  ]);

/**
 * The line under Save: how many models Save will check and how many keep
 * their checks. A line marked Checked keeps its check; when every line does
 * and nothing was typed since the last Save or Fetch prepared a draft, Save
 * checks every model again, since Save is how a person retries a check.
 * `prepared` marks that a Save or Fetch prepared a draft; once it ends, the
 * lines as they then stand are what the next Save builds on.
 */
export function useSavePlan(label: string, models: readonly FormModel[], busy: string) {
  const [builtOn, setBuiltOn] = useState(() => typedLines(label, models));
  const due = useRef(false);
  useEffect(() => {
    if (busy || !due.current) return;
    due.current = false;
    setBuiltOn(typedLines(label, models));
  }, [busy, label, models]);
  const named = models.filter((model) => model.id.trim());
  const keeping = named.filter((model) => model.state === "ok").length;
  const retryAll = keeping === named.length && typedLines(label, models) === builtOn;
  const text = !named.length
    ? ""
    : retryAll || !keeping
      ? m.accountsCustomApiSavePlanAll({ count: named.length })
      : keeping === named.length
        ? m.accountsCustomApiSavePlanNone({ kept: formatNumber(keeping) })
        : m.accountsCustomApiSavePlanSome({
            count: named.length - keeping,
            kept: formatNumber(keeping),
          });
  return {
    text,
    prepared: () => {
      due.current = true;
    },
  };
}

/** After a failed Save, one press removes the lines whose check failed. */
export function RemoveFailing({ count, onPress }: { count: number; onPress: () => void }) {
  return (
    <button type="button" className="fm-custom-link" data-custom-remove-failing onClick={onPress}>
      {m.accountsCustomApiRemoveFailing({ count })}
    </button>
  );
}
