import type { RepoView } from "@shared/repos";
import { branchWorkGoesInto } from "@shared/workingBranch";
import type { TaskRecord } from "../storage/taskRecords";
import { reviewDiffBase } from "../workspace/changeReading";
import { git } from "../workspace/git";
import { checkedOutHead } from "./checkedOutHead";

/**
 * Where a task's story starts, before there is a story to measure: the commit its working copy has
 * checked out, read where that copy lives, and `measure`, which reads the target branch as origin has
 * it only when asked. A copy on another computer that cannot be read throws, and so does measuring it:
 * that copy may have fetched a different target tip than this clone holds, so no base measured here is
 * known to be its own. Its branch name is never looked up here, where a branch of the same name may be elsewhere.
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
): Promise<{ head: string; placed: boolean; measure: () => Promise<string> }> {
  const placed = Boolean(record.deviceId);
  let head =
    (await checkedOutHead({ machines: from.machines, workspace: from.workspace }, record).catch(
      () => undefined,
    )) ?? "";
  if (placed && !head)
    throw new Error("The task's working copy on another computer could not be read.");
  if (!head) {
    const branch = await from.branchOf().catch(() => undefined);
    if (branch)
      head = (
        await git(dir, ["rev-parse", "--verify", `${branch}^{commit}`]).catch(() => "")
      ).trim();
  }
  const measure = async () => {
    if (placed)
      throw new Error(
        "The task's working copy is on another computer, whose target branch may differ from the one here.",
      );
    const onto = await reviewDiffBase(dir, undefined, branchWorkGoesInto(record, repo));
    const tip = (await git(dir, ["rev-parse", "--verify", `${onto}^{commit}`])).trim();
    const cut = head ? (await git(dir, ["merge-base", onto, head]).catch(() => "")).trim() : "";
    return cut || tip;
  };
  return { head, placed, measure };
}
