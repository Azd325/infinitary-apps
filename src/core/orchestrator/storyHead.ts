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

/**
 * The base a story is measured from before there is a story to measure: what `ends.truerBase` gives
 * for the checked-out head, so a crewmate's instructions and its first publication read the same
 * project files, except for a copy on another computer: there this is this clone's reading, which the
 * first story, measured where the work runs, can differ from. A commit of a copy on another computer that this clone lacks is never fetched for a
 * guess: the saved base stands where this clone holds it, and the target's tip otherwise. A task with
 * no head yet starts at the tip of the branch its work goes into.
 */
export async function storyBaseFor(
  from: Parameters<typeof storyHead>[0],
  ends: {
    truerBase: (staged: {
      base: string | (() => Promise<string>);
      head: string;
    }) => Promise<string>;
    savedBase: () => Promise<string | undefined>;
  },
  record: TaskRecord,
  repo: Pick<RepoView, "workingBranch"> | undefined,
  dir: string,
): Promise<string> {
  const { head, measure } = await storyHead(from, record, repo, dir);
  if (!head) {
    const tip = await measure();
    return ends.truerBase({ base: tip, head: tip });
  }
  if (record.deviceId && (await lacking(dir, [head])).length) {
    const saved = await ends.savedBase();
    return saved && !(await lacking(dir, [saved])).length ? saved : measure();
  }
  return ends.truerBase({ head, base: measure });
}
