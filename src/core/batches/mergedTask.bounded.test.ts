import { type BatchChange, type BatchRecord, EMPTY_BATCH_RECORD } from "@shared/batches";
import { expect, it } from "vitest";
import { commitId } from "../../../tests/helpers/batchHost";
import { carried } from "./line";
import { letsGo, mergedVersionOf } from "./mergedTask";

// Intent: INF-25769's answer on batch #4010 (Jan 1, 2027). The rule, from its words and
// docs/forge.md, "Batches of your own": a change built on another task's approved version waits in
// line until that task's change is carried ahead of it, that task closed, or a batch merged it with
// no other version of it approved; and the version it is then read against is the one that merged.

const MERGED = commitId("dates as its batch merged it");
const NEWER = commitId("dates approved again since");
const change = (taskId: string, at: number, more: Partial<BatchChange> = {}): BatchChange => ({
  taskId,
  branch: `inf/${taskId}`,
  head: commitId(taskId),
  title: `feat: ${taskId}`,
  body: "",
  at,
  ...more,
});
const BUILT = change("legend", 2_000, { after: "dates" });
const BEHIND = change("key", 3_000, { after: "legend" });

// Where the built-on task's change is: in the open batch, in line, in line but itself waiting
// behind a task no batch can carry, or in neither.
const PLACES = ["open", "line", "stuck", "out"] as const;
const RECEIPTS = ["none", "own", "other"] as const;

it("bounded check: lets a change go by what merged or closed the task it was built on, in every case", () => {
  let cases = 0;
  let byReceipt = 0;
  for (const place of PLACES)
    for (const receipt of RECEIPTS)
      for (const live of [true, false])
        for (const allMerged of [true, false]) {
          const head = allMerged ? MERGED : NEWER;
          const base = change("dates", 1_000, {
            head,
            ...(place === "stuck" ? { after: "parser" } : {}),
          });
          const inLine = place === "line" || place === "stuck";
          const record: BatchRecord = {
            ...EMPTY_BATCH_RECORD,
            line: [...(inLine ? [base] : []), BUILT, BEHIND],
            receipts:
              receipt === "none"
                ? []
                : [
                    {
                      taskId: receipt === "own" ? "dates" : "export",
                      head: MERGED,
                      number: 3950,
                      at: 500,
                    },
                  ],
            ...(place === "open"
              ? {
                  open: {
                    branch: "infinitary-batch/4010",
                    head: commitId("batch"),
                    base: commitId("main"),
                    members: [{ ...base, commit: commitId("dates in the batch") }],
                    since: 600,
                  },
                }
              : {}),
          };
          const reads = {
            live: (taskId: string) => taskId !== "dates" || live,
            merged: (taskId: string) => (taskId === "dates" && !live ? head : undefined),
            newestApproved: (taskId: string, at: string) => taskId === "dates" && at === head,
          };
          const label = JSON.stringify({ place, receipt, live, allMerged });
          const going = carried(record, "line", letsGo(reads, record)).map(({ taskId }) => taskId);
          const released = place === "out" && receipt === "own" && allMerged;
          const ahead = place === "open" || place === "line";
          expect(going.includes("legend"), label).toBe(ahead || !live || released);
          expect(going.includes("key"), label).toBe(going.includes("legend"));
          if (ahead) expect(going.indexOf("dates"), label).toBeLessThan(going.indexOf("legend"));
          expect(mergedVersionOf(reads, record, "dates"), label).toBe(
            live ? (released ? MERGED : undefined) : head,
          );
          cases += 1;
          if (released && live) byReceipt += 1;
        }
  expect(cases).toBe(48);
  expect(byReceipt).toBe(1);
});
