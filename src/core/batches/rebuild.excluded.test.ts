import { type BatchChange, EMPTY_BATCH_RECORD } from "@shared/batches";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AT, change, host, PARSER, run } from "../../../tests/helpers/combineHost";
import { createForgeResolver } from "../forge";
import { openInMemoryDatabase } from "../storage/db";
import { RepoRegistry } from "../workspace/repoRegistry";
import { seedProject } from "../workspace/seedProject";
import { Batches } from "./batches";
import * as git from "./combine";
import { combined, standing, toldRebuild } from "./line";
import { BatchRebuilds } from "./rebuild";

vi.mock("../utilityQos", async (importOriginal) =>
  (await import("../../../tests/helpers/unclampedQos")).unclampedQos(importOriginal),
);
vi.setConfig({ testTimeout: 20_000 });
const stores: ReturnType<typeof openInMemoryDatabase>[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  for (const db of stores.splice(0)) db.close();
});

function required<T>(value: T | undefined): T {
  if (value === undefined) throw new Error("The fixture did not save its batch record");
  return value;
}

// Intent: approved INF-9122 part 1 requires exact-delta reconciliation across membership moves,
// with historical bases preserved and no admission from revoked or stale reads.
async function excluded() {
  const at = host();
  const branch = "infinitary-batch/meter";
  const approved = (candidate: BatchChange) => ({ ...candidate, approval: candidate.taskId });
  const parent = approved(change(at, PARSER));
  const blocked = approved(
    change(at, {
      taskId: "report-date",
      title: "fix(report): reject invalid dates",
      approvedAt: 3_000,
      files: {
        "src/parser.ts": "export const parse = (text: string) => Date.parse(text.trim());\n",
      },
    }),
  );
  const report = approved(
    change(at, {
      taskId: "report-columns",
      title: "fix(report): include the amount due",
      approvedAt: 5_000,
      files: { "src/report.ts": "export const rows = ['date', 'total', 'due'];\n" },
    }),
  );
  const db = openInMemoryDatabase();
  stores.push(db);
  const repos = new RepoRegistry(db, at.home);
  const id = "meter";
  const repo = seedProject(db, {
    id,
    name: "meter",
    path: at.home,
    origin: at.bare,
    delivery: "queue-pr",
  });
  const record = () => repos.get(id)?.batch ?? EMPTY_BATCH_RECORD;
  const save = (_id: string, next: ReturnType<typeof record>) =>
    required(repos.recordBatch(id, next)?.batch);
  const merged = new Map<string, string>();
  const changedOn = (taskId: string) => merged.get(taskId);
  const combine = (changes: BatchChange[]) =>
    git.combine({
      repoDir: at.home,
      defaultBranch: "main",
      changes,
      at: AT,
      merged: changedOn,
      mergedWith: changedOn,
    });
  const first = await combine([parent, blocked, report]);
  const firstRecord = combined(EMPTY_BATCH_RECORD, first, { branch, at: AT, origin: at.bare });
  save(id, toldRebuild(firstRecord, blocked, AT).record);
  await git.pushBatch({ repoDir: at.home, branch, head: first.head, expected: null });
  const approvals = new Map([parent, blocked, report].map((item) => [item.taskId, item.head]));
  const wakes: { taskId: string; on: string }[] = [];
  const settled: string[][] = [];
  const options = {
    now: () => AT + 2_000,
    approved: (task, head) => approvals.get(task) === head,
    rebuildApproval: (item) =>
      approvals.get(item.taskId) === item.head ? { id: item.taskId, generation: 1 } : undefined,
    live: () => true,
    merged: changedOn,
    taskNote: () => {},
    rebuild: ({ told }) => wakes.push({ taskId: told.taskId, on: told.on }),
    settle: (tasks) => settled.push(tasks),
  } satisfies ConstructorParameters<typeof BatchRebuilds>[0]["options"];
  const reload = () =>
    new BatchRebuilds({
      options,
      record,
      save,
      stillAt: (item) => item.origin === repos.get(id)?.origin,
    });
  const scheduler = new Batches({
    ...options,
    approved: (task, head) => approvals.get(task) === head,
    live: () => true,
    repos,
    forgeFor: createForgeResolver({}),
    naming: () => null,
    runsNoChecks: () => false,
    story: async () => undefined,
    sentBack: () => {},
    addressMoved: () => {},
    held: () => {},
    note: () => {},
  });
  async function move(changes: BatchChange[]) {
    const next = await combine(changes);
    const current = record();
    await git.pushBatch({
      repoDir: at.home,
      branch,
      head: next.head,
      expected: required(current.open).head,
    });
    save(id, combined(current, next, { branch, at: AT, origin: at.bare }));
    return next;
  }
  const place = () => standing(record(), blocked.taskId, blocked.head);
  return {
    approvals,
    merged,
    at,
    branch,
    first,
    parent,
    blocked,
    report,
    repo,
    record,
    save,
    move,
    reload,
    place,
    wakes,
    settled,
    scheduler,
  };
}

describe("reconciling an already-directed exclusion", () => {
  it("reopens the ordinary line in approval order when the clash disappears after a reload", async () => {
    const home = await excluded();
    await home.move([home.report]);
    home.save(home.repo.id, { ...home.record(), line: [{ ...home.parent, at: 1_000 }] });
    await home.reload().reconcileExcluded(home.repo);
    expect(home.record().line.map(({ taskId }) => taskId)).toEqual([
      home.parent.taskId,
      home.blocked.taskId,
    ]);
    expect(home.place()).toEqual({ state: "waiting", place: "line" });
    expect(home.record().rebuilds?.[0]).toMatchObject({ on: home.first.head, retired: true });
    expect(home.settled).toEqual([[home.blocked.taskId]]);
    expect(home.wakes).toEqual([]);
  });

  it("applies only the approved difference from a merged parent on the replacement tip", async () => {
    const home = await excluded();
    const child = {
      ...change(home.at, {
        taskId: "report-currency",
        title: "fix(report): include the currency",
        from: home.parent.head,
        approvedAt: 6_000,
        files: { "src/report.ts": "export const rows = ['date', 'total', 'currency'];\n" },
      }),
      approval: "report-currency",
      after: home.parent.taskId,
      base: home.parent.branch,
    };
    home.merged.set(home.parent.taskId, home.parent.head);
    home.approvals.set(child.taskId, child.head);
    const first = await home.move([home.blocked, home.report, child]);
    expect(first.leftOut.map(({ change }) => change.taskId)).toContain(child.taskId);
    home.save(home.repo.id, toldRebuild(home.record(), child, AT).record);
    const replacement = await home.move([home.blocked]);
    expect(await git.versionsClash(home.at.home, replacement.head, child.head)).toBe(true);
    expect(
      await git.versionsClash(home.at.home, replacement.head, child.head, home.parent.head),
    ).toBe(false);
    await home.reload().reconcileExcluded(home.repo);
    expect(standing(home.record(), child.taskId, child.head)).toEqual({
      state: "waiting",
      place: "line",
    });
    expect(home.wakes).toEqual([]);
  });

  it("gives a single usable target after member changes and only replaces unavailable SHA-only targets", async () => {
    const home = await excluded();
    const replacement = await home.move([home.parent]);
    await home.reload().reconcileExcluded(home.repo);
    await home.reload().reconcileExcluded(home.repo);
    expect(home.wakes.map(({ on }) => on)).toEqual([replacement.head]);
    const tree = run(home.at.home, "rev-parse", `${replacement.head}^{tree}`);
    const descendant = run(
      home.at.home,
      "commit-tree",
      tree,
      "-p",
      replacement.head,
      "-m",
      "Retain prior version",
    );
    await git.pushBatch({
      repoDir: home.at.home,
      branch: home.branch,
      head: descendant,
      expected: replacement.head,
    });
    home.save(home.repo.id, {
      ...home.record(),
      open: { ...required(home.record().open), head: descendant },
    });
    await home.reload().reconcileExcluded(home.repo);
    expect(home.wakes.map(({ on }) => on)).toEqual([replacement.head]);
    const rewritten = run(
      home.at.home,
      "commit-tree",
      tree,
      "-p",
      replacement.base,
      "-m",
      "Rewrite story without its old commit",
    );
    await git.pushBatch({
      repoDir: home.at.home,
      branch: home.branch,
      head: rewritten,
      expected: descendant,
    });
    home.save(home.repo.id, {
      ...home.record(),
      open: { ...required(home.record().open), head: rewritten },
    });
    await home.reload().reconcileExcluded(home.repo);
    await home.reload().reconcileExcluded(home.repo);
    expect(home.wakes.map(({ on }) => on)).toEqual([replacement.head, rewritten]);
    expect(home.record().rebuilds?.[0]?.earlier?.map(({ on }) => on)).toEqual([
      home.first.head,
      replacement.head,
    ]);
  });

  it("routes an invalidated carrier to one usable target without lifting a hold", async () => {
    const home = await excluded();
    run(home.at.work, "fetch", "origin", home.branch);
    const child = {
      ...change(home.at, {
        taskId: "report-rebuilt",
        title: "fix(report): include the invoice number",
        approvedAt: 6_000,
        from: home.first.head,
        files: { "src/report.ts": "export const rows = ['date', 'total', 'due', 'invoice'];\n" },
      }),
      approval: "report-rebuilt",
      onBatch: {
        head: home.first.head,
        members: home.first.members.map(({ taskId, head }) => ({ taskId, head })),
      },
    };
    home.approvals.set(child.taskId, child.head);
    const prior = await home.move([home.parent, child]);
    expect(prior.leftOut[0]?.reason).toBe(git.LEFT_OUT_WORDS.batchChanged(home.first.head));
    home.save(home.repo.id, toldRebuild(home.record(), child, AT).record);
    const next = await home.move([home.report]);
    const record = home.record();
    const open = required(record.open);
    home.save(home.repo.id, {
      ...record,
      open: {
        ...open,
        hold: { at: AT, head: open.head, checks: ["report tests"], reason: "checks" },
      },
    });
    await home.reload().reconcileExcluded(home.repo);
    expect(home.wakes).toEqual([]);
    home.save(home.repo.id, { ...home.record(), open });
    await home.reload().reconcileExcluded(home.repo);
    await home.reload().reconcileExcluded(home.repo);
    expect(standing(home.record(), child.taskId, child.head)).toMatchObject({
      state: "left-out",
      rebuild: { head: next.head },
    });
    expect(home.wakes.filter(({ taskId }) => taskId === child.taskId)).toEqual([
      { taskId: child.taskId, on: next.head },
    ]);
    expect(home.record().open?.members.map(({ taskId }) => taskId)).toEqual([home.report.taskId]);
  });

  it("does not queue a late push based on an old target over the approved version", async () => {
    const home = await excluded();
    run(home.at.work, "fetch", "origin", home.branch);
    await home.move([home.report]);
    const open = required(home.record().open);
    home.save(home.repo.id, { ...home.record(), open: { ...open, number: 31 } });
    await home.scheduler.pass(home.repo.id);
    expect(home.place()).toEqual({ state: "waiting", place: "line" });
    const late = change(home.at, {
      taskId: home.blocked.taskId,
      title: home.blocked.title,
      approvedAt: home.blocked.at,
      from: home.first.head,
      files: {
        "src/parser.ts": "export const parse = (text: string) => Date.parse(text.trim());\n",
      },
    });
    await home.scheduler.revise(home.repo.id, late);
    await home.scheduler.enqueue(home.repo.id, late);
    await home.scheduler.pass(home.repo.id);
    expect(home.record().line.find(({ taskId }) => taskId === home.blocked.taskId)?.head).toBe(
      home.blocked.head,
    );
    expect(standing(home.record(), late.taskId, late.head)).toBeUndefined();
  });

  it.each(["revocation", "generation move", "temporarily unreadable"] as const)(
    "does not admit after %s during the Git read",
    async (event) => {
      const home = await excluded();
      const current = await home.move([home.report]);
      let newer: string | undefined;
      const read = git.readBatchBranches;
      const spy = vi.spyOn(git, "readBatchBranches").mockImplementationOnce(async (input) => {
        const result = await read(input);
        if (event === "revocation") home.approvals.delete(home.blocked.taskId);
        if (event === "generation move") {
          newer = (await home.move([home.parent])).head;
        }
        if (event === "temporarily unreadable") throw new Error("The remote stopped answering");
        return result;
      });
      await home.reload().reconcileExcluded(home.repo);
      expect(home.place()).toMatchObject({ state: "left-out", rebuild: { head: home.first.head } });
      expect(home.settled).toEqual([]);
      spy.mockRestore();
      if (event === "revocation") return;
      if (event === "generation move") {
        await home.reload().reconcileExcluded(home.repo);
        expect(home.record().line).toEqual([]);
        expect(home.wakes.map(({ on }) => on)).toEqual([newer]);
        return;
      }
      await home.reload().reconcileExcluded(home.repo);
      expect(home.place()).toEqual({ state: "waiting", place: "line" });
      expect(home.record().open?.head).toBe(current.head);
    },
  );
});
