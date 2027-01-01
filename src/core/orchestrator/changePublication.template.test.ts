import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { StagedChangePresentation } from "@shared/changePresentation";
import { describe, expect, it, vi } from "vitest";
import { FakeForge, insertTask, setup } from "../../../tests/helpers/prCiHarness";
import { storyFixture } from "../../../tests/helpers/savedStory";

// Integration cohort (docs/test-cohorts.md): real git, each case well under
// vitest's 5 s default, so the file sets no budget.

// This file chains real git and is not about the utility-QoS clamp, so what
// the product spawns runs at this run's own priority (tests/helpers/unclampedQos.ts).
vi.mock("../utilityQos", async (importOriginal) =>
  (await import("../../../tests/helpers/unclampedQos")).unclampedQos(importOriginal),
);

// Outside request #694: prepare_change's answer names the project's pull request
// template as it stands at the story's base.
describe("a prepared story names the project's pull request template", () => {
  async function project(
    files: string[],
    delivery: "direct-pr" | "queue-pr" = "direct-pr",
    /** The task's working copy is on another computer, at `head()` there. */
    placed?: { head: () => string | undefined },
  ) {
    const forge = Object.assign(new FakeForge(), {
      storyDestination: async () => storyFixture().destination,
    });
    forge.change = null;
    const at = setup({
      forge,
      ...(placed
        ? {
            checkedOut: async () => {
              const head = placed.head();
              return head ? { branch: "fm/task-ab12cd34", head, dirty: false } : null;
            },
          }
        : {}),
    });
    const { repo } = await at.repos.setup({
      kind: "init",
      name: "story-template",
    });
    at.repos.configure(repo.id, {
      origin: "https://github.com/x/y.git",
      delivery,
    });
    insertTask(at.tasks, {
      repoId: repo.id,
      repoDir: repo.path,
      worktreeDir: repo.path,
      ...(placed ? { deviceId: "remote-mac" } : {}),
    });
    const run = (...args: string[]) =>
      execFileSync("git", ["-C", repo.path, ...args])
        .toString()
        .trim();
    run("config", "user.email", "test@example.com");
    run("config", "user.name", "Test");
    const commit = (path: string) => {
      mkdirSync(join(repo.path, path, ".."), { recursive: true });
      writeFileSync(join(repo.path, path), "## Related issue\n");
      run("add", path);
      run("commit", "-m", `docs: add ${path}`);
    };
    for (const path of files) commit(path);
    const base = run("rev-parse", "HEAD");
    run("checkout", "-b", "fm/task-ab12cd34");
    // Added by the change itself, so not the project's template at its base.
    commit("docs/pull_request_template.md");
    const head = run("rev-parse", "HEAD");
    at.readHead.mockResolvedValue(head);
    const { taskId, revision, destination, ...rest } = storyFixture();
    const story: StagedChangePresentation = {
      ...rest,
      title: "fix: make the change",
      base,
      head,
    };
    const prepare = () => at.service.publication.prepareStory("ab12cd34", story);
    const walk = (given: StagedChangePresentation | null = story) =>
      at.service.mergeCard.walk("ab12cd34", given ?? undefined);
    return { run, base, repo, prepare, walk, story, at };
  }

  it("names the default template and the choices at the story's base", async () => {
    const { prepare } = await project([
      ".github/pull_request_template.md",
      ".github/PULL_REQUEST_TEMPLATE/release.md",
    ]);
    const { said, revision } = await prepare();
    expect(revision).toBe(1);
    expect(said).toContain(
      'The project has a pull request template at the story\'s base, filled in by default: ".github/pull_request_template.md". Others to choose from: ".github/PULL_REQUEST_TEMPLATE/release.md". Where the story\'s own headings do not answer its questions, the answers go in the story\'s projectText before the first publication',
    );
    expect(said).not.toContain("docs/pull_request_template.md");
  });

  it("says nothing of a template where the base holds none", async () => {
    const { prepare } = await project([".github/CODEOWNERS"]);
    const { said, revision } = await prepare();
    expect(revision).toBe(1);
    expect(said).not.toContain("template");
  });

  it("says the files could not be read rather than that there is no template", async () => {
    const { run, base, repo, prepare } = await project([".github/pull_request_template.md"]);
    // A damaged project: the folder's listing at the base is gone, its commits are not.
    const tree = run("rev-parse", `${base}:.github`);
    rmSync(join(repo.path, ".git", "objects", tree.slice(0, 2), tree.slice(2)));
    const { said, revision } = await prepare();
    expect(revision).toBe(1);
    expect(said).toContain(
      "Could not read the project's files at the story's base to look for a pull request template (",
    );
  });

  // Review of #758: a batch takes each story without its projectText, so nobody reads the answers.
  it("says nothing of a template where the change merges in a batch of the project's own", async () => {
    const { prepare } = await project([".github/pull_request_template.md"], "queue-pr");
    const { said, revision } = await prepare();
    expect(revision).toBe(1);
    expect(said).not.toContain("template");
  });

  // Review of #758: a review of someone else's pull request posts its story as a comment on
  // theirs, and projectText goes into it, so it would post a second template there.
  it("says nothing of a template while the task reviews another contributor's pull request", async () => {
    const { prepare, at } = await project([".github/pull_request_template.md"]);
    at.tasks.delivery.recordPermissionRecords("ab12cd34", {
      checkTarget: {
        id: "mr1",
        kind: "github",
        host: "github.com",
        owner: "x",
        name: "y",
        number: 151,
        headSha: "0".repeat(40),
        headRepo: "contributor/y",
        base: "main",
        branch: "fm/task-ab12cd34",
      },
    } as never);
    const { said } = await prepare();
    expect(said).not.toContain("template");
  });

  // Review of #758: show_merge_card prepares the story itself, so its answer names the template too.
  it("names the template in show_merge_card's own answer, where prepare_change was not called", async () => {
    const { walk } = await project([".github/pull_request_template.md"]);
    const { did } = await walk();
    expect(did.join("\n")).toContain(
      'The project has a pull request template at the story\'s base, filled in by default: ".github/pull_request_template.md".',
    );
  });

  it("names the template on the brief route kept for work already running", async () => {
    const { walk, story } = await project([".github/pull_request_template.md"]);
    const { did } = await walk({ ...story, brief: true });
    expect(did.join("\n")).toContain("pull request template");
  });

  it("names the template where show_merge_card reuses a story saved before its first publication", async () => {
    const { prepare, walk } = await project([".github/pull_request_template.md"]);
    await prepare();
    const { did } = await walk(null);
    expect(did.join("\n")).toContain('filled in by default: ".github/pull_request_template.md"');
  });

  it("names none in show_merge_card's answer where the base holds none", async () => {
    const { walk } = await project([".github/CODEOWNERS"]);
    const { did } = await walk();
    expect(did.join("\n")).toContain("Prepared story revision 1");
    expect(did.join("\n")).not.toContain("template");
  });

  // Review of #758: the crewmate's instructions and the first publication read the template at one base.
  describe("the base its instructions are read at (storyBase)", () => {
    const addOnMain = (run: (...a: string[]) => string, repoPath: string, branch = "main") => {
      run("checkout", "-q", branch);
      mkdirSync(join(repoPath, ".github"), { recursive: true });
      writeFileSync(join(repoPath, ".github/pull_request_template.md"), "## Later\n");
      run("add", ".");
      run("commit", "-qm", "docs: a template added later");
      const tip = run("rev-parse", "HEAD");
      run("checkout", "-q", "fm/task-ab12cd34");
      return tip;
    };

    it("is where the task's branch was cut, not a target that moved on", async () => {
      const { at, run, base, repo } = await project(["README.md"]);
      const tip = addOnMain(run, repo.path);
      expect(tip).not.toBe(base);
      expect(await at.service.publication.storyBase("ab12cd34")).toBe(base);
    });

    it("is origin's copy of the target, not a local commit that is not pushed", async () => {
      const { at, run, base, repo } = await project(["README.md"]);
      run("update-ref", "refs/remotes/origin/main", base);
      addOnMain(run, repo.path);
      // The task started from the local working branch, which is ahead of origin with the template.
      run("checkout", "-q", "-B", "fm/task-ab12cd34", "main");
      run("commit", "-q", "--allow-empty", "-m", "fix: make the change");
      expect(await at.service.publication.storyBase("ab12cd34")).toBe(base);
    });

    it("keeps a valid saved base when the target ref is not there", async () => {
      const { at, base, repo, prepare } = await project(["README.md"]);
      await prepare();
      at.repos.configure(repo.id, { workingBranch: "gone" });
      expect(await at.service.publication.storyBase("ab12cd34")).toBe(base);
    });

    it("keeps a saved base for a copy on another computer, which it can check against that copy's commit", async () => {
      let there: string | undefined;
      const { at, base, repo, prepare } = await project(["README.md"], "direct-pr", {
        head: () => there,
      });
      there = base;
      at.repos.configure(repo.id, { workingBranch: "main" });
      await prepare();
      expect(await at.service.publication.storyBase("ab12cd34")).toBe(base);
    });

    // Review of #758: a task on another computer is found at the commit where its copy left the target.
    it("is where a copy on another computer left the target, with no saved story", async () => {
      let there: string | undefined;
      const { at, run, base, repo } = await project(["README.md"], "direct-pr", {
        head: () => there,
      });
      const tip = addOnMain(run, repo.path);
      there = run("rev-parse", "fm/task-ab12cd34");
      at.repos.configure(repo.id, { workingBranch: "main" });
      expect(tip).not.toBe(base);
      expect(await at.service.publication.storyBase("ab12cd34")).toBe(base);
    });

    it("reads a held checkout against the target it left, not the target's later tip, with no target named", async () => {
      let there: string | undefined;
      const { at, run, base, repo } = await project(["README.md"], "direct-pr", {
        head: () => there,
      });
      addOnMain(run, repo.path);
      there = run("rev-parse", "fm/task-ab12cd34");
      const measured = await at.service.publication.storyBase("ab12cd34");
      expect(measured).toBe(base);
      expect(await at.service.publication.templateNote("ab12cd34", measured)).toBe("");
    });

    it("names the template for a copy on another computer in a project that has one", async () => {
      let there: string | undefined;
      const { at, run, repo } = await project([".github/pull_request_template.md"], "direct-pr", {
        head: () => there,
      });
      there = run("rev-parse", "fm/task-ab12cd34");
      at.repos.configure(repo.id, { workingBranch: "main" });
      const base = await at.service.publication.storyBase("ab12cd34");
      expect(await at.service.publication.templateNote("ab12cd34", base)).toContain(
        '".github/pull_request_template.md"',
      );
    });

    it("names none for a copy on another computer in a project that has none", async () => {
      let there: string | undefined;
      const { at, run, repo } = await project([".github/CODEOWNERS"], "direct-pr", {
        head: () => there,
      });
      there = run("rev-parse", "fm/task-ab12cd34");
      at.repos.configure(repo.id, { workingBranch: "main" });
      const base = await at.service.publication.storyBase("ab12cd34");
      expect(await at.service.publication.templateNote("ab12cd34", base)).toBe("");
    });

    it("is the target's tip as last fetched when the copy on another computer cannot be read", async () => {
      const { at, run, repo } = await project(["README.md"], "direct-pr", {
        head: () => undefined,
      });
      const tip = addOnMain(run, repo.path);
      at.repos.configure(repo.id, { workingBranch: "main" });
      expect(await at.service.publication.storyBase("ab12cd34")).toBe(tip);
    });

    it("is the target's tip as last fetched when this computer does not hold the copy's commit", async () => {
      const { at, run, repo } = await project(["README.md"], "direct-pr", {
        head: () => "b".repeat(40),
      });
      const tip = addOnMain(run, repo.path);
      at.repos.configure(repo.id, { workingBranch: "main" });
      expect(await at.service.publication.storyBase("ab12cd34")).toBe(tip);
    });

    it("fails, rather than guessing, when the copy on another computer answers with an error", async () => {
      const { at, repo } = await project(["README.md"], "direct-pr", {
        head: () => {
          throw new Error("the work computer refused");
        },
      });
      at.repos.configure(repo.id, { workingBranch: "main" });
      await expect(at.service.publication.storyBase("ab12cd34")).rejects.toThrow("refused");
    });

    it("skips a saved base the project no longer holds, as a first publication does", async () => {
      const { at, base, prepare } = await project(["README.md"]);
      await prepare();
      const gone = "a".repeat(40);
      at.tasks.delivery.updateChangePresentation(
        "ab12cd34",
        (saved) => ({
          ...saved,
          revisions: (saved?.revisions ?? []).map((revision) => ({
            ...revision,
            base: gone,
          })),
          receipts: saved?.receipts ?? [],
        }),
        "fm/task-ab12cd34",
      );
      expect(await at.service.publication.storyBase("ab12cd34")).toBe(base);
    });
  });
});
