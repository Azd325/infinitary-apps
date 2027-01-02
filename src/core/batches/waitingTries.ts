import type { BatchChange } from "@shared/batches";
import type { RepoView } from "@shared/repos";
import type { Verdict, WaitingTip } from "./tip";

/** What the runs of one project's tries keep between them, in memory alone. */
export type TriesState = {
  /** The clone the tip's commits are in. */
  path: string;
  tip?: WaitingTip;
  /** Moves whenever a change leaves the tip, so what was tried on it is tried again. */
  epoch: number;
  verdicts: Map<string, Verdict>;
  /** The version of each change in line that was tried, by task: at any other it never was. */
  tried: Map<string, string>;
  /**
   * What the last try of each change whose checks still run said, and the tip it was tried on: one
   * that fits is not on the tip, so whatever joins it later may still clash.
   */
  early: Map<string, { verdict: Verdict; tip: WaitingTip }>;
  /** What no change's own key names: the branch's version, the regenerate setting, the refs. */
  setting?: string;
  /** The tip as this clone last kept it (`keepTip`). */
  kept?: WaitingTip;
  /** What the clone showed when this state began is named in the record (`nameShown`). */
  named?: true;
  /** How many times a batch formed from the tip, or read it and waits for its tries. */
  formed: number;
  /** Whether the branches the stacked changes stand on were still in place, as last read. */
  refsCurrent?: boolean;
  /**
   * A batch that forms by itself waits for the tries: since when, so it waits for no change
   * approved later, when a try last ended, and whether one did since the batch last asked.
   * `tried` moves on by each stretch in which no try could end; `stopped`: when this one began.
   */
  due?: { since: number; tried: number; news: boolean; stopped?: number | undefined };
};

/**
 * When each project's waiting changes are tried: one run at a time, the changes tried while their
 * own checks run, each run's short turns at the record, and the time a due batch has waited.
 */
export abstract class WaitingTries {
  protected abstract readonly host: {
    options: { now: () => number };
    tried?: (repo: RepoView) => void;
    turn?: <T>(repoId: string, work: () => Promise<T>) => Promise<T>;
  };

  protected readonly states = new Map<string, TriesState>();
  private readonly runs = new Map<
    string,
    { repo: RepoView; again: boolean; done: Promise<void>; waits?: boolean }
  >();

  /** Each project's changes to try while their own checks run, by task. */
  protected readonly early = new Map<string, Map<string, BatchChange>>();

  protected abstract bringUp(repo: RepoView): Promise<void>;
  /** The run ended, so no try of it is under way. */
  protected abstract triesEnded(repoId: string): void;

  /**
   * Bring a project's tip up to its line and tell each clash. One runs at a time: asked again
   * meanwhile, it looks once more before it ends, and both asks end with it.
   */
  run(repo: RepoView): Promise<void> {
    const running = this.runs.get(repo.id);
    if (running) {
      running.repo = repo;
      running.again = true;
      return running.done;
    }
    const run = { repo, again: false, done: Promise.resolve() };
    this.runs.set(repo.id, run);
    this.timeTries(repo.id);
    run.done = (async () => {
      try {
        do {
          run.again = false;
          await this.bringUp(run.repo);
        } while (run.again);
      } finally {
        this.runs.delete(repo.id);
        this.timeTries(repo.id);
        this.triesEnded(repo.id);
      }
      const due = this.states.get(repo.id)?.due;
      if (!due?.news) return;
      due.news = false;
      this.host.tried?.(run.repo);
    })();
    return run.done;
  }

  /**
   * Try an approved change on the tip while its own checks run. In memory alone: a start runs
   * every kept merge again, which asks this again.
   */
  tryEarly(repo: RepoView, change: BatchChange): Promise<void> {
    const changes = this.early.get(repo.id) ?? new Map<string, BatchChange>();
    this.early.set(repo.id, changes.set(change.taskId, change));
    return this.run(repo);
  }

  /** A change that went in line, or whose task closed, is tried there or nowhere. */
  endEarly(repoId: string, { taskId, head }: Pick<BatchChange, "taskId" | "head">): void {
    const changes = this.early.get(repoId);
    if (changes?.get(taskId)?.head !== head) return;
    changes.delete(taskId);
    this.states.get(repoId)?.early.delete(taskId);
  }

  /** No batch forms by itself now, as while one is open or the captain paused them. */
  notDue(repoId: string): void {
    delete this.states.get(repoId)?.due;
  }

  /** The end of the run under way for a project, or now with none. */
  settled(repoId: string): Promise<void> {
    return this.runs.get(repoId)?.done ?? Promise.resolve();
  }

  protected turn<T>(repo: RepoView, work: () => T): Promise<T> {
    const waits = (waiting: boolean) => {
      const run = this.runs.get(repo.id);
      if (run) run.waits = waiting;
      this.timeTries(repo.id);
    };
    const run = async () => {
      waits(false);
      return work();
    };
    if (!this.host.turn) return run();
    waits(true);
    return this.host.turn(repo.id, run);
  }

  /**
   * Counts a due batch's `TRIES_STALL_MS` only while a try can end: a run is at work, and waits
   * for no turn. Otherwise a pass that took longer would use that time up by itself.
   */
  protected timeTries(repoId: string): void {
    const due = this.states.get(repoId)?.due;
    if (!due) return;
    const now = this.host.options.now();
    const run = this.runs.get(repoId);
    if (!run || run.waits) due.stopped ??= now;
    else if (due.stopped !== undefined) {
      due.tried += now - Math.max(due.tried, due.stopped);
      due.stopped = undefined;
    }
  }
}
