import { expect, it } from "vitest";
import { commitId, standInGit } from "../../../tests/helpers/batchHost";
import {
  approvalOf,
  branchOf,
  home,
  LEGEND,
  PARSER,
  REPO,
} from "../../../tests/helpers/ownBatchesHome";
import { insertTask } from "../../../tests/helpers/prCiHarness";
import { seedDelivery } from "../../../tests/helpers/taskDelivery";
import type { CombineInput } from "../batches/combine";

// Intent: INF-25769's answer: a merged batch's task closes minutes after its receipt is saved, and a
// change built on it goes by that receipt meanwhile, unless another version of the task is approved.
it.each([
  { approved: "the version that merged alone", newer: false },
  { approved: "a newer version too", newer: true },
])("reads a merged task that still closes, with $approved approved", async ({ newer }) => {
  const seen: unknown[] = [];
  const at = home((forge) => {
    const own = standInGit(forge);
    return {
      ...own,
      combine: async (input: CombineInput) => {
        for (const change of input.changes)
          if (change.after)
            seen.push({
              merged: input.merged?.(change.after),
              mergedBase: input.mergedBase?.(change),
            });
        return own.combine(input);
      },
    };
  });
  at.approve(PARSER);
  await at.pass();
  at.forge.report([{ name: "unit-tests", state: "success" }], "clean");
  await at.pass();
  const [receipt] = at.record().receipts;
  expect(receipt).toMatchObject({ taskId: PARSER.id, head: PARSER.head });
  expect(at.tasks.get(PARSER.id)?.status).not.toBe("done");
  if (newer)
    seedDelivery(at.tasks, PARSER.id, {
      mergeAuthorization: approvalOf(PARSER, {
        queued: [approvalOf({ ...PARSER, head: commitId("parser again") }, { id: "again" })],
      }),
    });
  insertTask(at.tasks, {
    id: LEGEND.id,
    repoId: REPO,
    branch: branchOf(LEGEND),
    shape: {
      kind: "implement",
      built_on: { task: PARSER.id, branch: branchOf(PARSER), head: PARSER.head },
    },
  });
  seedDelivery(at.tasks, LEGEND.id, { mergeAuthorization: approvalOf(LEGEND) });
  at.enqueue({
    taskId: LEGEND.id,
    branch: branchOf(LEGEND),
    head: LEGEND.head,
    title: LEGEND.title,
    body: "",
    at: 20_000,
    after: PARSER.id,
  });
  await at.pass();
  const read = {
    merged: PARSER.head,
    mergedBase: {
      versions: [],
      landed: receipt?.sha,
      subject: `${PARSER.id} on ${branchOf(PARSER)} at ${PARSER.head}`,
    },
  };
  expect(seen[0]).toEqual(newer ? undefined : read);
  expect(at.members()).toEqual(newer ? undefined : [LEGEND.id]);
});
