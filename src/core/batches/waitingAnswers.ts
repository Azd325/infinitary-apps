import type { BatchChange, BatchMember, BatchRecord } from "@shared/batches";
import type { RepoView } from "@shared/repos";
import type { BatchesOptions } from "./batches";
import { declarationsOf } from "./line";
import { earlyRunOf } from "./repairSet";
import type { StackDisposition } from "./stackPractice";
import type { Verdict } from "./tip";
import { type TriesState, WaitingTries } from "./waitingTries";

/**
 * `waiting-base`: practice skipped it because of another change it is built on, named by
 * `ahead`, which has not merged: held back while that change is out of line, waiting for it to
 * combine, or left out until it is brought onto that change's version in line; for a pull
 * request stacked on a branch no change in the line or the open batch has, `ahead` names the
 * open task whose branch that is.
 * `waiting-repair`: held back for an earlier rebuild, read only from a record an earlier version
 * of the app saved.
 * `clashes`: it clashes on a held batch's early run, where practice tells no rebuild until
 * that run's commit becomes the batch's version.
 * `clashes-change`: it clashes with the change `ahead` names, and no crewmate rebuilds it: none is
 * told yet, or none can be, as for a reviewed pull request.
 * `clashes-branch`: the same with the branch work goes into. `moved`: its pushed branch is no
 * longer at the approved version. `refused`: the batch cannot take it, for `reason`.
 */
const PRACTICE_LINE_STATES = [
  "fits",
  "rebuilding",
  "waiting-repair",
  "waiting-base",
  "clashes",
  "clashes-change",
  "clashes-branch",
  "moved",
  "refused",
] as const;
export type PracticeLineState = (typeof PRACTICE_LINE_STATES)[number];

export type BatchPracticeSnapshot = {
  /** The open batch head practiced against, or null when practiced against the default branch alone. */
  onto: string | null;
  /** Whether practice ran against a verified held batch snapshot (never mixing waiting work into it). */
  held: boolean;
  /** Present when practice ran onto a stale held batch's early run, whose commit `onto` names. */
  trial?: true;
  /** The branch work goes into, present only while an entry clashes with it. */
  branch?: string;
  entries: {
    taskId: string;
    head: string;
    state: PracticeLineState;
    ahead?: string;
    reason?: string;
  }[];
  /** The change whose try is under way, never saved. */
  trying?: { taskId: string; head: string };
};

export type Entry = BatchPracticeSnapshot["entries"][number];

/** What an answer reads of one look at the record. */
export type AnsweredPlan = {
  record: BatchRecord;
  open: NonNullable<BatchRecord["open"]> | undefined;
  /** The early run of a stale held batch, on which nothing is told (`earlyRunOf`). */
  trial: ReturnType<typeof earlyRunOf>;
  /** What a stacked change's answer was read from (`BatchPractice.key`). */
  stackKey: string;
  /** Every change the next batches could take, approved or not. */
  coming: readonly BatchChange[];
  /** The approved ones, in the order a batch takes them, less each that waits for another. */
  line: readonly BatchChange[];
  waiting: ReadonlyMap<string, { change: BatchChange; key: string }>;
  heldBack: BatchPracticeSnapshot["entries"];
};

/**
 * What the tries answer whoever asks: the panel and the record, which read where each waiting
 * change stands, and the idle sweep, which reads what a stacked change does next.
 */
export abstract class WaitingAnswers<
  Plan extends AnsweredPlan,
  Ground extends { defaultBranch: string; refsCurrent: boolean },
> extends WaitingTries {
  protected abstract override readonly host: WaitingTries["host"] & {
    options: Pick<BatchesOptions, "approvalsRead" | "stackReplay">;
    approved?: BatchesOptions["approved"];
    record: (repoId: string) => BatchRecord;
    save: (repoId: string, record: BatchRecord) => BatchRecord;
    onPracticed?: (repoId: string) => void;
    runFailed?: (repoId: string, caught: unknown) => void;
  };

  protected readonly stacks = new Map<
    string,
    { key: string; outcomes: Map<string, StackDisposition> }
  >();

  private readonly snapshots = new Map<string, BatchPracticeSnapshot>();

  private readonly stackProbes = new Map<string, string>();

  protected abstract key(repo: RepoView, record: BatchRecord): string;
  protected abstract stacksStand(repo: RepoView, members: readonly BatchMember[]): boolean;
  protected abstract verdictOf(
    state: TriesState,
    plan: Plan,
    ground: Ground,
    change: BatchChange,
  ): Verdict | undefined;
  protected abstract entryOf(
    plan: Plan,
    ground: Ground,
    state: TriesState,
    change: BatchChange,
  ): Entry | undefined;

  snapshot(repoId: string, record: BatchRecord): BatchPracticeSnapshot | undefined {
    const kept = this.snapshots.get(repoId);
    return kept && practicedOn(record, kept) ? kept : undefined;
  }

  private stack(repo: RepoView, key: string, child: string) {
    const prior = this.stacks.get(repo.id);
    return prior?.key === key ? prior.outcomes.get(child) : undefined;
  }

  /** The idle sweep reads a decision, never Git. Only a new input schedules an unresolved practice. */
  stackDisposition(
    repo: RepoView,
    taskId: string,
    childHead: string,
    parentId: string,
    parentHead: string,
    serialize: (job: () => Promise<void>) => Promise<void>,
  ): StackDisposition {
    if (!this.host.options.stackReplay || !this.host.approved) return "recover";
    const record = this.host.record(repo.id);
    const entries = [...(record.open?.members ?? []), ...record.line];
    const child = entries.find((c) => c.taskId === taskId && c.head === childHead);
    if (
      !child?.admission?.parent ||
      child.after !== parentId ||
      declarationsOf(record, child).length > 0 ||
      child.onBatch ||
      child.fork ||
      child.heldBase
    )
      return "recover";
    const parent = entries.find((c) => c.taskId === parentId && c.head === parentHead);
    if (!parent) return "wait";
    if (!this.host.options.stackReplay(repo, child, parent)) return "recover";
    // From here an answer reads the line's approvals all at once. This caller cannot wait for a
    // start's read ahead of them, and asks again at its next look.
    if (this.host.options.approvalsRead?.()) return "wait";
    if (
      !record.open?.stale &&
      record.open?.members.some(
        (c) => c.taskId === taskId && c.head === childHead && c.appliedParent === parentHead,
      ) &&
      this.stacksStand(repo, record.open.members)
    )
      return "carry";
    if (
      record.open?.stale ||
      (record.open?.hold &&
        (record.open.hold.head !== record.open.head ||
          !record.open.members.every((m) => this.host.approved?.(m.taskId, m.head, repo) === true)))
    )
      return "wait";
    const key = this.key(repo, record);
    const outcome = this.stack(repo, key, taskId);
    if (outcome) return outcome;
    if (this.stackProbes.get(repo.id) === `checked:${key}`) return "recover";
    if (this.stackProbes.get(repo.id) !== key) {
      this.stackProbes.set(repo.id, key);
      void serialize(async () => {
        if (this.key(repo, this.host.record(repo.id)) === key) await this.run(repo);
      })
        .then(() => {
          if (this.stackProbes.get(repo.id) === key)
            this.stackProbes.set(repo.id, `checked:${key}`);
        })
        .catch((caught: unknown) => this.host.runFailed?.(repo.id, caught));
    }
    return "wait";
  }

  /** Nothing approved waits: what is held back is all there is to show. */
  protected empty(repo: RepoView, plan: Plan): void {
    const heldStacks = this.waitingStacks(plan);
    if (heldStacks.size && !plan.trial)
      this.stacks.set(repo.id, { key: plan.stackKey, outcomes: heldStacks });
    if (plan.heldBack.length) this.keep(repo.id, snapshotOf(plan, plan.heldBack));
    else if (this.snapshots.delete(repo.id)) this.host.onPracticed?.(repo.id);
  }

  /** A stacked change waiting for one that is not approved has nothing to recover from. */
  private waitingStacks(plan: Plan): Map<string, StackDisposition> {
    return new Map(
      plan.coming
        .filter((change) => change.admission?.parent && !plan.waiting.has(change.taskId))
        .map((change) => [change.taskId, "wait"]),
    );
  }

  protected show(
    repo: RepoView,
    plan: Plan,
    ground: Ground,
    state: TriesState,
    /** The change whose try is under way, or one that fits though it is not on the tip yet. */
    { trying, fits }: { trying?: BatchChange; fits?: BatchChange } = {},
  ): BatchPracticeSnapshot {
    const known = this.snapshots.get(repo.id) ?? plan.record.checked;
    const entries: Entry[] = [
      ...plan.heldBack,
      ...plan.line.flatMap((change): Entry[] => {
        const entry = this.entryOf(plan, ground, state, change);
        if (entry) return [entry];
        const { taskId, head } = change;
        if (fits?.taskId === taskId) return [{ taskId, head, state: "fits" }];
        // While the tip is built again, a change keeps its last answer until its own next try.
        if (state.verdicts.has(taskId) && this.verdictOf(state, plan, ground, change)) return [];
        return (known?.entries ?? []).flatMap((last) => {
          // A newer version of the app may have saved a state this one does not know.
          const state = PRACTICE_LINE_STATES.find((each) => each === last.state);
          // A clash on an early run says nothing once the line goes on another version.
          if (state === "clashes" && !plan.trial) return [];
          return state && last.taskId === taskId && last.head === head ? [{ ...last, state }] : [];
        });
      }),
    ];
    const shown = {
      ...snapshotOf(plan, entries),
      ...(entries.some((entry) => entry.state === "clashes-branch")
        ? { branch: ground.defaultBranch }
        : {}),
    };
    this.keep(
      repo.id,
      trying ? { ...shown, trying: { taskId: trying.taskId, head: trying.head } } : shown,
    );
    return shown;
  }

  /** A run that stopped at a try, such as one git failed, leaves no change reading as tried. */
  protected triesEnded(repoId: string): void {
    const kept = this.snapshots.get(repoId);
    if (!kept?.trying) return;
    const { trying: _ended, ...rest } = kept;
    this.keep(repoId, rest);
  }

  /**
   * Kept after each try, not once all are done: the batch the tip stands on may form, merge or
   * the app may close meanwhile, and the panel then reads these until each change's next try.
   */
  protected saveShown(
    repo: RepoView,
    shown: BatchPracticeSnapshot,
    always = false,
    record = this.host.record(repo.id),
  ): void {
    const { at: _at, ...last } = record.checked ?? { at: 0 };
    if (always || JSON.stringify(last) !== JSON.stringify(shown))
      this.host.save(repo.id, {
        ...record,
        checked: { at: this.host.options.now(), ...shown },
      });
  }

  protected outcomes(plan: Plan, ground: Ground, state: TriesState): Map<string, StackDisposition> {
    const outcomes = this.waitingStacks(plan);
    for (const { taskId, admission } of plan.line) {
      if (!admission?.parent) continue;
      const on = state.tip?.members.find(({ member }) => member.taskId === taskId)?.member;
      const verdict = state.verdicts.get(taskId);
      const disposition = (): StackDisposition => {
        if (on) return on.appliedParent ? "carry" : "recover";
        if (verdict && !verdict.left) return ground.refsCurrent ? "wait" : "recover";
        // The rebuild owner alone can supply a usable target for an intervening clash.
        if (verdict?.left?.stackFrom) return verdict.answered === "told" ? "rebuild" : "wait";
        return "recover";
      };
      outcomes.set(taskId, disposition());
    }
    return outcomes;
  }

  private keep(repoId: string, next: BatchPracticeSnapshot): void {
    if (JSON.stringify(this.snapshots.get(repoId)) === JSON.stringify(next)) return;
    this.snapshots.set(repoId, next);
    this.host.onPracticed?.(repoId);
  }
}

/** Whether a practice's reading was made on what the line would be combined onto now. */
export function practicedOn(
  record: BatchRecord,
  kept: Pick<BatchPracticeSnapshot, "onto" | "held" | "trial">,
): boolean {
  const open = record.open?.members.length ? record.open : undefined;
  const trial = earlyRunOf(record);
  if (open?.stale && !trial) return false;
  return (
    (trial?.head ?? open?.head ?? null) === kept.onto &&
    Boolean(trial) === Boolean(kept.trial) &&
    (trial !== undefined || Boolean(open?.hold) === kept.held)
  );
}

function snapshotOf(
  { open, trial }: Pick<AnsweredPlan, "open" | "trial">,
  entries: BatchPracticeSnapshot["entries"],
): BatchPracticeSnapshot {
  return trial
    ? { onto: trial.head, held: false, trial: true, entries }
    : { onto: open?.head ?? null, held: Boolean(open?.hold), entries };
}
