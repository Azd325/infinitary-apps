import { type CardAnswer, cardAnswersSchema } from "@shared/cards";
import { usageTokens } from "@shared/usage";
import {
  CREW_GAP_MS,
  keptRecommendation,
  longestRun,
  PEAK_CREW_WINDOW_MS,
  type UsageWrapped,
  type UsageWrappedModel,
  type UsageWrappedQuery,
  wholeShares,
} from "@shared/usageWrapped";
import { CardStore } from "./cardStore";
import type { AppDatabase } from "./db";
import { prepared } from "./statements";
import {
  FIRSTMATE_USAGE_TASK_ID,
  localDate,
  localDates,
  localDayStart,
  type UsageStore,
} from "./usageStore";

/**
 * Usage's Wrapped numbers (docs/usage.md, "Wrapped"), read beside the
 * summary from the facts the record already keeps: finished tasks, change
 * receipts, answered cards and the usage ledger. Counts and measures only:
 * nothing here returns a project name, a task title or a card's words.
 */

/** How a model is named: the names Settings gives, or the recorded ids in the record process. */
export type WrappedNames = {
  model: (ref: { provider: string; id: string }) => string;
  provider: (provider: string) => string;
};

/**
 * One period's Wrapped numbers. The ledger total and the finished tasks come
 * from the usage store (`wrappedBasis`), by the summary's own rules, so the
 * estimate and the finished count are the ones Usage shows.
 */
export function usageWrapped(
  usage: UsageStore,
  query: UsageWrappedQuery,
  options: { now: number; names: WrappedNames },
): UsageWrapped {
  const { now } = options;
  const db = usage.database;
  const input = { ...usage.wrappedBasis(query, now), names: options.names };
  const { closes } = input;
  const from = input.since;
  // All time starts on the first day anything was recorded, or the first finish.
  const firstClose = closes[0];
  const starts = [
    ...(input.firstLedgerDay ? [new Date(`${input.firstLedgerDay}T00:00:00`).getTime()] : []),
    ...(firstClose === undefined ? [] : [localDayStart(firstClose)]),
  ];
  const since = from ?? (starts.length ? Math.min(...starts) : null);
  const lastClose = closes[closes.length - 1];
  const byDay = new Map<string, number>();
  for (const at of closes) byDay.set(localDate(at), (byDay.get(localDate(at)) ?? 0) + 1);
  const days =
    since === null
      ? []
      : localDates(since, Math.max(now, lastClose ?? now)).map((date) => ({
          date,
          finished: byDay.get(date) ?? 0,
        }));

  const weekdays = [0, 0, 0, 0, 0, 0, 0];
  for (const at of closes) {
    const weekday = new Date(at).getDay();
    weekdays[weekday] = (weekdays[weekday] ?? 0) + 1;
  }
  const most = Math.max(...weekdays);
  const run = longestRun(days.map((day) => day.finished));

  const decisions = decisionsSince(db, from);
  const merged = mergedSince(db, from);
  const crew = crewTime(db, from);
  const crewMs = crew.reduce((sum, row) => sum + row.ms, 0);
  const named = crew
    .filter((row): row is CrewRow & { model: string } => row.model !== null && row.ms > 0)
    .sort((a, b) => b.ms - a.ms || keyOf(a).localeCompare(keyOf(b)));
  const shares = wholeShares(named.map((row) => row.ms));
  const models = named.map(
    (row, index): UsageWrappedModel => ({
      provider: row.provider,
      providerName: row.provider === null ? null : input.names.provider(row.provider),
      model: row.model,
      name:
        row.provider === null
          ? row.model
          : input.names.model({ provider: row.provider, id: row.model }),
      share: shares[index] ?? 0,
    }),
  );
  const peak = peakCrew(db, from, FIRSTMATE_USAGE_TASK_ID);
  const { total } = input;

  return {
    query,
    since,
    at: now,
    ...(closes.length > 0 ? { finished: closes.length } : {}),
    ...(merged > 0 ? { merged } : {}),
    ...(decisions.made > 0 ? { decisions } : {}),
    ...(closes.length > 0 ? { bestDay: weekdays.indexOf(most) } : {}),
    models,
    ...(total.counted > 0 ? { tokens: usageTokens(total) } : {}),
    ...(total.cost === null ? {} : { cost: total.cost }),
    ...(crewMs > 0 ? { crewMs } : {}),
    ...(peak > 0 ? { peakCrew: peak } : {}),
    ...(run > 0 ? { longestRunDays: run } : {}),
    days,
  };
}

/** A Wrapped answer with its models named as Settings names them. */
export function nameUsageWrapped(wrapped: UsageWrapped, names: WrappedNames): UsageWrapped {
  return {
    ...wrapped,
    models: wrapped.models.map((model) => ({
      ...model,
      providerName: model.provider === null ? null : names.provider(model.provider),
      name:
        model.provider === null
          ? model.model
          : names.model({ provider: model.provider, id: model.model }),
    })),
  };
}

/**
 * The cards the captain answered in the period with one of the choices
 * they offered, as the closing offer showed them (`resolutionHeadsSince`),
 * each kept or changed (`keptRecommendation`). A choice the first mate or a
 * crewmate made is recorded as `script:<id>` and so matches no offered
 * action; a card put away, read or withdrawn closes on no action at all.
 */
function decisionsSince(
  db: AppDatabase,
  from: number | null,
): { made: number; kept: number; changed: number } {
  const answersOf = (cardId: string): CardAnswer[] | undefined => {
    // i18n-exempt: SQL, never shown to a person
    const row = prepared(db, "SELECT answers_json FROM cards WHERE id = ?").get(cardId) as
      | { answers_json: string | null }
      | undefined;
    if (!row?.answers_json) return undefined;
    try {
      const parsed = cardAnswersSchema.safeParse(JSON.parse(row.answers_json));
      return parsed.success ? parsed.data : undefined;
    } catch {
      // An unreadable answer row reads as no answers, as every other card reader takes it.
      return undefined;
    }
  };
  let kept = 0;
  let changed = 0;
  for (const head of new CardStore(db).resolutionHeadsSince(from ?? 0)) {
    if (!head.actions.some((action) => action.id === head.action)) continue;
    const answers = answersOf(head.cardId);
    const verdict = keptRecommendation({
      action: head.action,
      actions: head.actions,
      ...(answers ? { answers } : {}),
    });
    if (verdict === true) kept++;
    else if (verdict === false) changed++;
  }
  return { made: kept + changed, kept, changed };
}

/** Changes whose receipt says they merged at or after `from`, dated by the receipt, else the row's last write. */
function mergedSince(db: AppDatabase, from: number | null): number {
  return (
    prepared(
      db,
      // i18n-exempt: SQL, never shown to a person
      `SELECT COUNT(*) AS n FROM changes
       WHERE json_extract(receipt_json, '$.outcome') = 'merged'
         AND (@from IS NULL OR COALESCE(json_extract(receipt_json, '$.at'), updated_at) >= @from)`,
    ).get({ from }) as { n: number }
  ).n;
}

type CrewRow = { provider: string | null; model: string | null; ms: number };

/**
 * Crew time by model: for each task, the time from one model response to
 * its next, each gap counted up to `CREW_GAP_MS`, and given to the model of
 * the response that ended it. A task's first response in the period has no
 * gap before it, so it adds nothing.
 */
function crewTime(db: AppDatabase, from: number | null): CrewRow[] {
  return prepared(
    db,
    // i18n-exempt: SQL, never shown to a person
    `WITH gaps AS (
       SELECT provider, model, at - LAG(at) OVER (PARTITION BY task_id ORDER BY at, id) AS gap
       FROM usage_events
       WHERE @from IS NULL OR at >= @from
     )
     SELECT provider, model, SUM(MIN(gap, @cap)) AS ms
     FROM gaps WHERE gap IS NOT NULL
     GROUP BY provider, model`,
  ).all({ from, cap: CREW_GAP_MS }) as CrewRow[];
}

/**
 * The most tasks on the record, the first mate's own conversation aside,
 * with a model response in one `PEAK_CREW_WINDOW_MS` window.
 */
function peakCrew(db: AppDatabase, from: number | null, firstmate: string): number {
  const row = prepared(
    db,
    // i18n-exempt: SQL, never shown to a person
    `SELECT MAX(n) AS peak FROM (
       SELECT COUNT(DISTINCT e.task_id) AS n
       FROM usage_events e JOIN tasks t ON t.id = e.task_id
       WHERE e.task_id <> @firstmate AND (@from IS NULL OR e.at >= @from)
       GROUP BY e.at / CAST(@window AS INTEGER)
     )`,
  ).get({ from, firstmate, window: PEAK_CREW_WINDOW_MS }) as { peak: number | null };
  return row.peak ?? 0;
}

function keyOf(row: CrewRow): string {
  return `${row.provider ?? ""}/${row.model ?? ""}`;
}
