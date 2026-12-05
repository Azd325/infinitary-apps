import type { BatchChange, BatchMember, BatchRecord } from "@shared/batches";
import type { RepoView } from "@shared/repos";
import type { BatchesOptions } from "./batches";
import type { BatchPractice } from "./practice";
import { type StackReplay, stackRefsStand } from "./stackReplay";

export type StackDisposition = "carry" | "wait" | "recover" | "rebuild";

/** The idle sweep reads a decision, never Git. Only a new input schedules an unresolved practice. */
export function resolveStackDisposition(input: {
  options: BatchesOptions;
  repo: RepoView | undefined;
  record: BatchRecord;
  practice: BatchPractice;
  stackProbes: Map<string, string>;
  schedulePractice: (repo: RepoView, key: string) => void;
  taskId: string;
  childHead: string;
  parentId: string;
  parentHead: string;
}): StackDisposition {
  const { options, repo, record, practice, stackProbes, taskId, childHead, parentId, parentHead } =
    input;
  if (!repo || !options.practice || !options.stackReplay) return "recover";
  const entries = [...(record.open?.members ?? []), ...record.line];
  const child = entries.find((c) => c.taskId === taskId && c.head === childHead);
  if (
    !child?.admission?.parent ||
    child.after !== parentId ||
    child.fix ||
    child.fork ||
    child.heldBase
  )
    return "recover";
  const parent = entries.find((c) => c.taskId === parentId && c.head === parentHead);
  if (!parent) return "wait";
  if (!options.stackReplay(repo, child, parent)) return "recover";
  if (
    !record.open?.stale &&
    record.open?.members.some(
      (c) => c.taskId === taskId && c.head === childHead && c.appliedParent === parentHead,
    ) &&
    stackStands(options, repo, record.open.members)
  )
    return "carry";
  if (
    record.open?.stale ||
    (record.open?.hold &&
      (record.open.hold.head !== record.open.head ||
        !record.open.members.every((m) => options.approved(m.taskId, m.head, repo) === true)))
  )
    return "wait";
  const key = practice.key(repo, record);
  const outcome = practice.stack(repo, key, taskId);
  if (outcome) return outcome;
  if (stackProbes.get(repo.id) === `checked:${key}`) return "recover";
  if (stackProbes.get(repo.id) !== key) {
    stackProbes.set(repo.id, key);
    input.schedulePractice(repo, key);
  }
  return "wait";
}

/** Excludes story text, dates and generated practice SHAs: none changes the selected deltas. */
export function stackPracticeKey(
  record: BatchRecord,
  replay: (child: BatchChange, parent: BatchChange) => StackReplay | undefined,
  approved: (change: BatchChange) => boolean,
  merged: (task: string) => string | undefined,
) {
  const open = record.open;
  const entries = [...(open?.members ?? []), ...record.line];
  return JSON.stringify([
    open?.head,
    !!open?.stale,
    open?.hold?.head,
    open?.hold?.reason,
    open?.trial?.head,
    open?.awaits,
    open?.passed?.head,
    open?.members.length,
    record.rebuilds?.map((r) => [r.taskId, r.head, r.members, r.merged]),
    entries.map((c) => {
      const parent = c.after && entries.find((p) => p.taskId === c.after);
      return [
        c.taskId,
        c.head,
        c.branch,
        c.base,
        c.after,
        c.after && merged(c.after),
        c.fix,
        c.heldBase,
        c.fork,
        c.admission,
        c.onBatch,
        approved(c),
        parent && replay(c, parent),
      ];
    }),
    record.receipts.map((c) => [c.taskId, c.head]),
    record.fixes,
    record.fixHeads,
    record.fixBases,
  ]);
}

/** Recheck permissions after asynchronous Git and forge reads; an identical SHA can receive a different approval. */
export function stackStands(
  options: Pick<BatchesOptions, "stackReplay" | "approved">,
  repo: RepoView,
  members: readonly BatchMember[],
): boolean {
  return members.every((child, index) => {
    if (!child.appliedParent) return true;
    const parent = members
      .slice(0, index)
      .find((c) => c.taskId === child.after && c.head === child.appliedParent);
    return (
      !!parent &&
      !!options.stackReplay?.(repo, child, parent) &&
      members.slice(0, index + 1).every((c) => options.approved(c.taskId, c.head, repo) === true)
    );
  });
}

/** Check advertised refs before the last synchronous permission check, never on the idle sweep. */
export async function stackReady(
  options: BatchesOptions,
  repo: RepoView,
  members: readonly BatchMember[],
) {
  const last = members.findLastIndex((c) => c.appliedParent !== undefined);
  return (
    last === -1 ||
    ((await stackRefsStand(repo.path, repo.origin ?? "origin", members.slice(0, last + 1))) &&
      stackStands(options, repo, members))
  );
}
