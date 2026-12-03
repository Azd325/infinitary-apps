import type { CustomApiFailureCategory, CustomApiView } from "@shared/customApi";
import { customCheckRetry, customChecksAtOnce, runCustomChecks } from "@shared/customCheckPool";
import {
  type FailureContext,
  type PlacedFailure,
  placeCustomApiFailure,
} from "./customApiFailures";

type CheckedModel = CustomApiView["models"][number];

/** What Save's checks tell the form, row by row, as they run and finish. */
export type SaveCheckEvents<Row> = {
  running: (row: Row) => void;
  passed: (row: Row, after: CheckedModel | undefined) => void;
  failed: (row: Row, category: CustomApiFailureCategory, placed: PlacedFailure) => void;
  /** How many of the rows have a final result, after each one does. */
  counted: (done: number) => void;
};

/**
 * Checks Save's rows through the shared pool (docs/custom-api.md, "Checking
 * several models at once"): a model's own failure leaves the rest checking,
 * while an address or key failure starts no further check.
 */
export async function checkForSave<Row extends { id: string }>(
  rows: readonly Row[],
  draft: Pick<CustomApiView, "draftId" | "mode">,
  check: (draftId: string, modelId: string) => Promise<CustomApiView>,
  context: Omit<FailureContext, "stage">,
  events: SaveCheckEvents<Row>,
): Promise<void> {
  let done = 0;
  await runCustomChecks<
    Row,
    { after?: CheckedModel; category?: CustomApiFailureCategory; placed?: PlacedFailure }
  >(rows, {
    atOnce: customChecksAtOnce(draft.mode),
    check: async (row) => {
      const modelId = row.id.trim();
      events.running(row);
      const checked = await check(draft.draftId ?? "", modelId);
      const after = checked.models.find((model) => model.id === modelId);
      if (after?.checked) return { result: { after } };
      const category: CustomApiFailureCategory = after?.category ?? "malformed";
      const placed = placeCustomApiFailure(category, {
        ...context,
        stage: "check",
        model: modelId,
        ...(after?.status !== undefined ? { status: after.status } : {}),
        ...(after?.reason ? { reason: after.reason } : {}),
      });
      return {
        result: { after, category, placed },
        retry: customCheckRetry({ category, retryAfterMs: after?.retryAfterMs }),
        // The address or the key is at fault, so the other models would fail the same way.
        stop: placed.at !== "row",
      };
    },
    finished: (row, { after, category, placed }) => {
      done += 1;
      events.counted(done);
      if (placed && category) events.failed(row, category, placed);
      else events.passed(row, after);
    },
  });
}
