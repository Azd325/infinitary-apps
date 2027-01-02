import type { RepoView } from "@shared/repos";
import { branchWorkGoesInto } from "@shared/workingBranch";
import type { TaskRecord } from "../storage/taskRecords";
import { reviewDiffBase } from "../workspace/changeReading";
import { git, NO_LAZY_FETCH } from "../workspace/git";
import { lacking } from "../workspace/localFetch";
import type { ChangeDeliveryOptions } from "./changeContext";
import type { StartingCommit } from "./changePresentations";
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

export type StagedBase = { base: string | (() => Promise<string>); head: string };

/** What the two bases read of a task: its record, its project folder, its branch and its commits. */
export type BaseReads = {
  options: Pick<ChangeDeliveryOptions, "checkedOut" | "workspace" | "tasks" | "repos">;
  repoDir: (record: TaskRecord) => string;
  branchOf: (target?: "own") => Promise<string | undefined>;
  startingCommit: (base: string, head: string) => Promise<StartingCommit>;
};

const savedBaseOf = async (taskId: string, reads: BaseReads) =>
  reads.options.tasks.delivery
    .changePresentation(taskId, await reads.branchOf().catch(() => undefined))
    ?.revisions.at(-1)?.base;

/**
 * The base a story is measured from before there is a story to measure: what `truerBaseFor` gives
 * for the checked-out head, so a crewmate's instructions and its first publication read the same
 * project files, except for a copy on another computer: there this is this clone's reading, which the
 * first story, measured where the work runs, can differ from. A commit of a copy on another computer
 * that this clone lacks is never fetched for a guess: the saved base stands where this clone holds
 * it, and the target's tip otherwise. A task with no head yet starts at the tip of the branch its
 * work goes into.
 */
export async function storyBaseFor(taskId: string, reads: BaseReads): Promise<string> {
  const { options } = reads;
  const record = options.tasks.get(taskId);
  if (!record) throw new Error("No such task.");
  const repo = record.repoId ? options.repos.get(record.repoId) : undefined;
  const dir = reads.repoDir(record);
  const { head, measure } = await storyHead(
    {
      machines: { checkedOut: async (id) => (await options.checkedOut?.(id)) ?? null },
      workspace: {
        branchHead: async (repoDir, branch) =>
          (await options.workspace?.branchHead?.(repoDir, branch)) ?? null,
      },
      branchOf: () => reads.branchOf("own"),
    },
    record,
    repo,
    dir,
  );
  if (!head) {
    const tip = await measure();
    return truerBaseFor(taskId, reads, { base: tip, head: tip });
  }
  if (record.deviceId && (await lacking(dir, [head])).length) {
    const saved = await savedBaseOf(taskId, reads);
    return saved && !(await lacking(dir, [saved])).length ? saved : measure();
  }
  return truerBaseFor(taskId, reads, { head, base: measure });
}

/** The base a story starts from: the branch's first saved base, the approved version it was built on, or where it left the branch it goes into. */
export async function truerBaseFor(
  taskId: string,
  reads: BaseReads,
  staged: StagedBase,
): Promise<string> {
  const { head } = staged;
  const { options } = reads;
  const measuredBase = async () => (typeof staged.base === "string" ? staged.base : staged.base());
  // The branch's own first base stands for every later revision (`ChangePresentations.prepare`).
  const first = await savedBaseOf(taskId, reads);
  if (first && (await reads.startingCommit(first, head)) !== "missing") return first;
  const record = options.tasks.get(taskId);
  // Once the branch work goes into holds the approved version, the measured base is past it and is the truer start.
  const builtOn = options.tasks.graph.startedOn(record)?.head;
  if (
    builtOn &&
    (await reads.startingCommit(builtOn, head)) === "descends" &&
    (await reads.startingCommit(await measuredBase(), builtOn)) === "descends"
  )
    return builtOn;
  const repo = record?.repoId ? options.repos.get(record.repoId) : undefined;
  const goesInto = branchWorkGoesInto(record, repo);
  if (!repo || !goesInto) return measuredBase();
  const measured = await reviewDiffBase(repo.path, undefined, goesInto)
    .then((onto) => git(repo.path, ["merge-base", onto, head], { env: NO_LAZY_FETCH }))
    .catch(() => "");
  return measured.trim() || (await measuredBase());
}
