import { describe, expect, it, vi } from "vitest";
import { AT, change, host, PARSER, run } from "../../../tests/helpers/combineHost";
import { combine } from "./combine";
import { stackRefsStand } from "./stackReplay";

vi.mock("../utilityQos", async (original) =>
  (await import("../../../tests/helpers/unclampedQos")).unclampedQos(original),
);
vi.setConfig({ testTimeout: 40_000 });

// Intent: the approved host-apply plan keeps only the child's work, credit and order across a pure parent replay.
describe("an approved child on an earlier parent", () => {
  it("composes every clean or changed parent with zero or one intervening member, with or without a child clash", async () => {
    const at = host();
    const main = run(at.work, "rev-parse", "origin/main");
    const retired = change(at, {
      taskId: "retired",
      title: "feat: add a legacy report",
      files: { "src/legacy.ts": "export const legacy = true;\n" },
      approvedAt: 1,
    });
    const original = change(at, { ...PARSER, from: retired.head });
    const csv = { "src/csv.ts": "export const csv = true;\n" };
    const own = change(at, {
      taskId: "csv",
      title: "feat: export CSV",
      author: "Grace Crew",
      from: original.head,
      approvedAt: 3000,
      files: csv,
    });
    const child = {
      ...own,
      base: original.branch,
      after: original.taskId,
      admission: { approval: "csv-click", base: original.head },
    };
    const third = change(at, {
      taskId: "download",
      title: "feat: download CSV",
      approvedAt: 4000,
      from: child.head,
      files: { "src/download.ts": "export const download = true;\n" },
    });
    const above = { ...third, base: child.branch, after: child.taskId };
    for (const clean of [false, true]) {
      const parent = change(
        at,
        clean
          ? PARSER
          : { ...PARSER, files: { "src/parser.ts": "export const parse = Date.parse;\n" } },
      );
      for (const between of [false, true])
        for (const clash of [false, true]) {
          const mid = change(at, {
            taskId: "report",
            title: "feat: export the report",
            approvedAt: 2000,
            files: clash
              ? { "src/csv.ts": "export const csv = false;\n" }
              : { "src/json.ts": "export const json = true;\n" },
          });
          const members = [parent, ...(between ? [mid] : [])];
          const combined = await combine({
            repoDir: at.home,
            defaultBranch: "main",
            at: AT,
            changes: [...members, child, above],
            stackReplay: () => ({
              original: { head: original.head, base: retired.head },
              steps: [{ head: parent.head, base: main }],
            }),
          });
          const accepted = clean && !(between && clash);
          expect(combined.members.map((m) => m.head)).toEqual(
            [...members, ...(accepted ? [child, above] : [])].map((c) => c.head),
          );
          const names = [
            "src/parser.ts",
            "src/report.ts",
            ...(between ? [clash ? "src/csv.ts" : "src/json.ts"] : []),
            ...(accepted ? ["src/csv.ts", "src/download.ts"] : []),
          ].sort();
          expect(run(at.home, "ls-tree", "-r", "--name-only", combined.head).split("\n")).toEqual(
            names,
          );
          if (clean && !between && !clash) {
            // A blob id and an unrelated commit are real objects but neither is the parent's admitted base.
            const unavailable = run(at.home, "rev-parse", `${child.head}:src/csv.ts`);
            for (const wrong of [unavailable, child.head]) {
              const refused = await combine({
                repoDir: at.home,
                defaultBranch: "main",
                at: AT,
                changes: [parent, child],
                stackReplay: () => ({
                  original: { head: original.head, base: wrong },
                  steps: [{ head: parent.head, base: main }],
                }),
              });
              expect(refused.members.map((c) => c.head)).toEqual([parent.head]);
            }
          }
          if (accepted) {
            const commit = combined.members.find((m) => m.head === child.head)?.commit ?? "";
            expect(run(at.home, "show", "--format=%an", "--name-only", commit)).toBe(
              "Grace Crew\n\nsrc/csv.ts",
            );
            expect(run(at.home, "show", `${commit}:src/csv.ts`)).toBe(csv["src/csv.ts"].trim());
            expect(run(at.home, "rev-parse", `${commit}^`)).toBe(
              combined.members[members.length - 1]?.commit,
            );
          } else {
            expect(combined.waiting?.map((c) => c.head)).toEqual([above.head]);
            expect(combined.leftOut.map((l) => l.ahead)).toEqual([clean ? mid.taskId : undefined]);
          }
          expect(run(at.bare, "rev-parse", child.branch)).toBe(own.head);
        }
    }
  });
});

// A child may already contain both approved versions; it needs no host-side parent substitution.
it("uses the contained parent rather than replaying from a stale admission", async () => {
  const at = host();
  const old = change(at, PARSER);
  const parent = change(at, {
    ...PARSER,
    from: old.head,
    files: { "src/zone.ts": "export const zone = 'UTC';\n" },
  });
  const csv = change(at, {
    taskId: "csv",
    title: "feat: export CSV",
    from: parent.head,
    files: { "src/csv.ts": "export const csv = true;\n" },
    approvedAt: 3000,
  });
  const child = {
    ...csv,
    after: parent.taskId,
    base: parent.branch,
    admission: { approval: "csv-click", base: old.head },
  };
  const result = await combine({
    repoDir: at.home,
    defaultBranch: "main",
    at: AT,
    changes: [parent, child],
  });
  expect(result.members.map((m) => m.head)).toEqual([parent.head, child.head]);
  expect(run(at.home, "diff", "--name-only", `${result.head}^`, result.head)).toBe("src/csv.ts");
});

// A silent carrier advertisement says nothing about whether the approved ref moved.
it("aborts an interrupted carrier read instead of reporting a changed ref", async () => {
  const at = host();
  const parent = change(at, PARSER);
  run(at.home, "config", "protocol.ext.allow", "always");
  await expect(stackRefsStand(at.home, "ext::sleep 60", [parent], 500)).rejects.toMatchObject({
    killed: true,
  });
});

// Intent: INF-9159's approved plan (positions 2, 4 and 24/29 of PR #545): separate a mixed-base
// child's own authored range from its older-batch carrier constraints, verifying both in Git.
describe("mixed-base child descending from an older batch and its approved parent", () => {
  it("reproduces 0 -> 1 -> 10 conflicts across parent, kept-files and translation positions, keeping own credit", async () => {
    const at = host();
    const locales = ["ar", "de", "en", "es", "fr", "ja", "ko", "pt-BR", "zh-Hans"];
    const baseFiles: Record<string, string> = {
      "src/core/placed/placedSessions.ts": "export const placed = ['base'];\n",
      "src/p1.ts": "export const p1 = 0;\n",
      "src/p2.ts": "export const p2 = 0;\n",
      "src/p3.ts": "export const p3 = 0;\n",
      "src/p4.ts": "export const p4 = 0;\n",
    };
    for (const loc of locales) baseFiles[`i18n/${loc}.json`] = `{"sub":"base-${loc}"}\n`;
    run(at.work, "checkout", "--quiet", "-B", "main", "origin/main");
    for (const [file, text] of Object.entries(baseFiles)) {
      const full = `${at.work}/${file}`;
      run(at.work, "rev-parse", "--git-dir");
      const { mkdirSync, writeFileSync } = await import("node:fs");
      const { dirname } = await import("node:path");
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, text);
    }
    run(at.work, "add", ".");
    run(at.work, "commit", "-qm", "chore: seed shared files");
    run(at.work, "push", "--quiet", "origin", "HEAD:refs/heads/main");

    // Older batch (#521-like) carrying m0; parent builds on it, then child builds on parent.
    const m0 = change(at, {
      taskId: "old-member",
      title: "feat: old batch member",
      files: { "src/old.ts": "export const old = 1;\n" },
      approvedAt: 100,
    });
    const oldBatch = await combine({
      repoDir: at.home,
      defaultBranch: "main",
      changes: [m0],
      at: AT,
    });
    run(at.home, "push", "--quiet", "origin", `${oldBatch.head}:refs/heads/infinitary-batch/521`);
    run(at.work, "fetch", "--quiet", "origin", "infinitary-batch/521");
    // m0's batch merged onto main, and another change touched p1..p4 on main before parent rebased.
    run(at.work, "checkout", "--quiet", "-B", "main", "origin/main");
    const { writeFileSync } = await import("node:fs");
    writeFileSync(`${at.work}/src/old.ts`, "export const old = 1;\n");
    writeFileSync(`${at.work}/src/p1.ts`, "export const p1 = 'main';\n");
    writeFileSync(`${at.work}/src/p2.ts`, "export const p2 = 'main';\n");
    writeFileSync(`${at.work}/src/p3.ts`, "export const p3 = 'main';\n");
    writeFileSync(`${at.work}/src/p4.ts`, "export const p4 = 'main';\n");
    run(at.work, "add", ".");
    run(at.work, "commit", "-qm", "feat: merged old batch and main updates");
    run(at.work, "push", "--quiet", "origin", "HEAD:refs/heads/main");

    // Parent built on oldBatch.head modifying p1..p4 to match main + its own extra file.
    const cleanParent = change(at, {
      taskId: "parent-8739",
      title: "feat: parent change",
      author: "Parent Author",
      from: oldBatch.head,
      approvedAt: 200,
      files: {
        "src/p1.ts": "export const p1 = 'main';\n",
        "src/p2.ts": "export const p2 = 'main';\n",
        "src/p3.ts": "export const p3 = 'main';\n",
        "src/p4.ts": "export const p4 = 'main';\n",
        "src/parentExtra.ts": "export const parentExtra = true;\n",
      },
    });
    // Child built on parent.head (so oldBatch.head -> parent.head -> child.head), marked onBatch.
    const childFiles: Record<string, string> = {
      "src/core/placed/placedSessions.ts": "export const placed = ['base', 'antigravity'];\n",
      "src/childOnly.ts": "export const childOnly = true;\n",
    };
    for (const loc of locales) childFiles[`i18n/${loc}.json`] = `{"sub":"child-${loc}"}\n`;
    const childOnCleanParent = {
      ...change(at, {
        taskId: "child-8756",
        title: "feat: antigravity child",
        author: "Grace Crew",
        from: cleanParent.head,
        approvedAt: 300,
        files: childFiles,
      }),
      after: cleanParent.taskId,
      base: cleanParent.branch,
      onBatch: { head: oldBatch.head, members: [{ taskId: m0.taskId, head: m0.head }] },
    };

    const mergedWith = (taskId: string) => (taskId === m0.taskId ? m0.head : undefined);

    // Position 2 (immediately after parent): 0 conflicts and only child's own credit/files.
    const pos2 = await combine({
      repoDir: at.home,
      defaultBranch: "main",
      at: AT,
      changes: [cleanParent, childOnCleanParent],
      mergedWith,
    });
    expect(pos2.leftOut).toEqual([]);
    expect(pos2.members.map((m) => m.taskId)).toEqual([
      cleanParent.taskId,
      childOnCleanParent.taskId,
    ]);
    const childCommit = pos2.members[1]?.commit ?? "";
    expect(run(at.home, "show", "--format=%an", "--no-patch", childCommit)).toBe("Grace Crew");
    const changedAtPos2 = run(at.home, "diff", "--name-only", `${childCommit}^`, childCommit).split(
      "\n",
    );
    expect(changedAtPos2).not.toContain("src/parentExtra.ts");
    expect(changedAtPos2).toContain("src/childOnly.ts");

    // Position 4 (kept-files member edits placedSessions.ts): 1 genuine conflict naming keptFiles.
    const keptFiles = change(at, {
      taskId: "pos4-kept-files",
      title: "feat: kept files",
      approvedAt: 250,
      files: { "src/core/placed/placedSessions.ts": "export const placed = ['base', 'kept'];\n" },
    });
    const pos4 = await combine({
      repoDir: at.home,
      defaultBranch: "main",
      at: AT,
      changes: [cleanParent, keptFiles, childOnCleanParent],
      mergedWith,
    });
    expect(pos4.members.map((m) => m.taskId)).toEqual([cleanParent.taskId, keptFiles.taskId]);
    expect(pos4.leftOut).toHaveLength(1);
    expect(pos4.leftOut[0]).toMatchObject({
      change: { taskId: childOnCleanParent.taskId },
      ahead: keptFiles.taskId,
      stackFrom: cleanParent.head,
      clash: true,
    });

    // Position 24/29 (translation member edits all 9 locale files): 10 total conflicting paths.
    const transFiles: Record<string, string> = {};
    for (const loc of locales) transFiles[`i18n/${loc}.json`] = `{"sub":"reasoning-${loc}"}\n`;
    const pos24Member = change(at, {
      taskId: "pos24-translations",
      title: "feat: custom reasoning levels",
      approvedAt: 260,
      files: transFiles,
    });
    const pos24 = await combine({
      repoDir: at.home,
      defaultBranch: "main",
      at: AT,
      changes: [cleanParent, keptFiles, pos24Member, childOnCleanParent],
      mergedWith,
    });
    expect(pos24.leftOut).toHaveLength(1);
    expect(pos24.leftOut[0]).toMatchObject({
      change: { taskId: childOnCleanParent.taskId },
      ahead: keptFiles.taskId,
      stackFrom: cleanParent.head,
      clash: true,
    });
    // Verify exact conflicting path count (1 + 9 = 10) using git merge-tree with parent base.
    let conflictOutput = "";
    try {
      run(
        at.home,
        "merge-tree",
        "--write-tree",
        "--name-only",
        "--no-messages",
        `--merge-base=${cleanParent.head}`,
        pos24.head,
        childOnCleanParent.head,
      );
    } catch (caught) {
      conflictOutput = String((caught as { stdout?: unknown }).stdout ?? "");
    }
    const conflictingPaths = conflictOutput.trim().split("\n").slice(1).filter(Boolean);
    expect(conflictingPaths).toHaveLength(10);

    // Unmet carrier constraint (m0 neither ahead nor merged) still refuses the child as batchChanged.
    const missingCarrier = await combine({
      repoDir: at.home,
      defaultBranch: "main",
      at: AT,
      changes: [cleanParent, childOnCleanParent],
    });
    expect(missingCarrier.leftOut).toHaveLength(1);
    expect(missingCarrier.leftOut[0]?.reason).toContain(oldBatch.head);
  });

  it("refuses the narrower parent range when oldBatch and parent are incomparable", async () => {
    const at = host();
    const m0 = change(at, {
      taskId: "old-member",
      title: "feat: old batch member",
      files: { "src/old.ts": "export const old = 1;\n" },
      approvedAt: 100,
    });
    const oldBatch = await combine({
      repoDir: at.home,
      defaultBranch: "main",
      changes: [m0],
      at: AT,
    });
    run(at.home, "push", "--quiet", "origin", `${oldBatch.head}:refs/heads/infinitary-batch/522`);
    run(at.work, "fetch", "--quiet", "origin", "infinitary-batch/522");
    // Parent branches directly from main (does NOT contain oldBatch.head).
    const parent = change(at, {
      taskId: "parent-side",
      title: "feat: parent on main",
      files: { "src/parent.ts": "export const parent = 1;\n" },
      approvedAt: 200,
    });
    // Child merges parent and oldBatch (incomparable bases), plus adds a file on oldBatch's side.
    run(at.work, "checkout", "--quiet", "-B", "fm/incomparable", oldBatch.head);
    run(at.work, "merge", "--quiet", "--no-ff", parent.head, "-m", "merge parent");
    const { writeFileSync } = await import("node:fs");
    writeFileSync(`${at.work}/src/child.ts`, "export const child = 1;\n");
    run(at.work, "add", "src/child.ts");
    run(at.work, "commit", "-qm", "feat: child work");
    run(at.work, "push", "--quiet", "origin", "HEAD:refs/heads/fm/incomparable");
    const childHead = run(at.work, "rev-parse", "HEAD");
    const child = {
      taskId: "child-incomp",
      branch: "fm/incomparable",
      head: childHead,
      title: "feat: child on incomparable bases",
      body: "",
      at: 300,
      after: parent.taskId,
      base: parent.branch,
      onBatch: { head: oldBatch.head, members: [{ taskId: m0.taskId, head: m0.head }] },
    };
    // Because oldBatch.head is not an ancestor of parent.head, combine does NOT narrow to parent.head;
    // it uses onBatch.head and therefore sees parent's file as part of onBatch..child.
    const result = await combine({
      repoDir: at.home,
      defaultBranch: "main",
      at: AT,
      changes: [m0, parent, child],
    });
    expect(result.members.map((m) => m.taskId)).toEqual([m0.taskId, parent.taskId, child.taskId]);
    // Because parent is not an ancestor chain over oldBatch, authoredFrom was NOT used:
    // verify `appliedParent` is absent and no narrower parent shortcut was taken.
    expect(result.members[2]?.appliedParent).toBeUndefined();
  });
});
