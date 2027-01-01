import type { RepoView } from "@shared/repos";
import { branchWorkGoesInto } from "@shared/workingBranch";
import type { TaskRecord } from "../storage/taskRecords";
import { reviewDiffBase } from "../workspace/changeReading";
import { git } from "../workspace/git";
import { lacking } from "../workspace/localFetch";
import { checkedOutHead } from "./checkedOutHead";

/**
 * Where a task's story starts, before there is a story to measure: the commit its working copy has
 * checked out, read where that copy lives, and `measure`, which reads the target branch as this clone
 * last fetched it only when asked. The base is where that commit left the target when this clone holds
 * the commit, and the target's tip as this clone last fetched it otherwise; a read that fails throws.
 * For a copy on another computer this is this clone's reading, which the first story, measured where
 * the work runs, can differ from. Its branch name is never looked up here, where a branch of the same
 * name may be elsewhere.
 */
export async function storyHead(
  from: {
    machines: Parameters<typeof checkedOutHead>[0]["machines"];
    workspace: Parameters<typeof checkedOutHead>[0]["workspace"];
    branchOf: () => Promise<string | undefined>;
  },
  record: TaskRecord,
  repo: Pick<RepoView, "workingBranch"> | undefined,
  dir: string,
): Promise<{ head: string; measure: () => Promise<string> }> {
  const placed = Boolean(record.deviceId);
  const read = checkedOutHead({ machines: from.machines, workspace: from.workspace }, record);
  // A copy on another computer that fails to answer is a failed read, not a copy without a commit.
  let head = (await (placed ? read : read.catch(() => undefined))) ?? "";
  if (!head && !placed) {
    const branch = await from.branchOf().catch(() => undefined);
    if (branch)
      head = (
        await git(dir, ["rev-parse", "--verify", `${branch}^{commit}`]).catch(() => "")
      ).trim();
  }
  const measure = async () => {
    const onto = await reviewDiffBase(dir, undefined, branchWorkGoesInto(record, repo));
    const tip = (await git(dir, ["rev-parse", "--verify", `${onto}^{commit}`])).trim();
    if (!head) return tip;
    // Only an object this clone does not hold is a copy whose commit is unavailable; a failed probe throws.
    if ((await lacking(dir, [head])).length) return tip;
    // Exit 1 is no common ancestor, which a copy on another computer cannot be measured by.
    const cut = (
      await git(dir, ["merge-base", onto, head]).catch((caught: { code?: unknown }) => {
        if (caught.code === 1 && !placed) return "";
        throw caught;
      })
    ).trim();
    return cut || tip;
  };
  return { head, measure };
}
