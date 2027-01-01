import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { CrewBrief } from "./crewBrief";

// Review of #758: a runbook's template words reach only a crewmate whose own pull request is in a
// project whose files hold a pull request template at the story's base, and nothing is read for
// any other task.
const TEMPLATE = ".github/pull_request_template.md";

/** A real project whose first commit holds `files`; `main` is its base. */
function project(files: string[], later: string[] = []) {
  const dir = scratchDir("inf-template-fact-");
  const run = (...args: string[]) =>
    execFileSync("git", ["-C", dir, ...args])
      .toString()
      .trim();
  run("init", "-q", "-b", "main");
  run("config", "user.email", "t@example.com");
  run("config", "user.name", "T");
  const commit = (names: string[]) => {
    for (const name of names) {
      mkdirSync(dirname(join(dir, name)), { recursive: true });
      writeFileSync(join(dir, name), "x\n");
    }
    run("add", ".");
    run("commit", "-qm", "files");
    return run("rev-parse", "HEAD");
  };
  const base = commit(files);
  const next = later.length ? commit(later) : base;
  return { dir, base, next };
}

type How = {
  delivery?: string;
  repoDelivery?: "direct-pr" | "queue-pr";
  host?: string;
  checkTarget?: object;
  asks?: boolean;
  /** The story's base is the project's first commit, before the later files; else the newest commit. */
  baseAtFirst?: boolean;
  /** The story's base cannot be found. */
  failBase?: boolean;
  /** The project's folder cannot be read, whatever base the story has. */
  failListing?: boolean;
  /** The task's working copy is on another computer. */
  placed?: boolean;
};

async function factFor(files: string[], how: How = {}, later: string[] = []) {
  const { dir, base, next } = project(files, later);
  const repo = {
    id: "shop",
    name: "shop",
    path: how.failListing ? `${dir}-missing` : dir,
    delivery: how.repoDelivery ?? "direct-pr",
    host: { kind: how.host ?? "github", name: "github.com" },
  };
  const record = {
    id: "t1",
    repoId: "shop",
    ...(how.placed ? { deviceId: "work-computer" } : {}),
    shape: { ...(how.delivery ? { delivery_ask: how.delivery } : {}) },
    ...(how.checkTarget ? { delivery: { checkTarget: how.checkTarget } } : {}),
  };
  // The base itself is `ChangePublication.storyBase`'s, tested with the publication's own cases.
  const storyBase = vi.fn(async () => {
    if (how.failBase) throw new Error("fatal: not a commit");
    return how.baseAtFirst ? base : next;
  });
  const brief = new CrewBrief(
    {
      tasks: { get: () => record },
      repos: { get: () => repo },
      runbooks: { asksTemplate: () => how.asks ?? true },
      storyBase,
    } as never,
    {} as never,
  );
  await brief.readTemplate("t1", how.delivery ?? "direct-pr");
  const procedure = { delivery: how.delivery ?? "direct-pr", rigor: "standard" } as never;
  return {
    fact: brief.runbookFacts("t1", procedure, "pi").pullRequestTemplate,
    note: brief.templateNote("t1"),
    asked: storyBase.mock.calls.length > 0,
  };
}

describe("the pull request template fact", () => {
  it("holds for a pull request in a project whose files hold a template", async () => {
    expect((await factFor([TEMPLATE, "README.md"])).fact).toBe(true);
    expect(
      (await factFor([".gitlab/merge_request_templates/Default.md"], { host: "gitlab" })).fact,
    ).toBe(true);
  });

  it("does not hold where the project has none, or the template is a docs page", async () => {
    expect((await factFor(["README.md", ".github/CODEOWNERS"])).fact).toBe(false);
    expect((await factFor(["docs/guide/pull_request_template.md"])).fact).toBe(false);
  });

  it("reads the files at the story's base, not at the newest commit", async () => {
    // The template is added after the story's base.
    expect((await factFor(["README.md"], {}, [TEMPLATE])).fact).toBe(true);
    expect((await factFor(["README.md"], { baseAtFirst: true }, [TEMPLATE])).fact).toBe(false);
  });

  it("gives the crewmate the template's names, with its instructions", async () => {
    const { note } = await factFor([TEMPLATE]);
    expect(note).toContain('filled in by default: ".github/pull_request_template.md"');
  });

  it("marks a template found for a copy on another computer as this computer's reading", async () => {
    const { note } = await factFor([TEMPLATE], { placed: true });
    expect(note).toContain("filled in by default");
    expect(note).toContain("check its own files before relying on it");
    expect((await factFor([TEMPLATE])).note).not.toContain("check its own files");
  });

  it("says a failed listing of the project's files, and does not drop it as no template", async () => {
    const { fact, note } = await factFor([TEMPLATE], { failListing: true });
    expect(fact).toBe(false);
    expect(note).toContain("Could not read the project's files");
  });

  it("says so, and does not claim a template, where the story's base could not be found", async () => {
    const { fact, note } = await factFor([TEMPLATE], { failBase: true });
    expect(fact).toBe(false);
    expect(note).toContain("Could not read the project's files");
    expect(note).toContain("fatal: not a commit");
  });

  it("reads nothing on a host with no documented templates", async () => {
    expect(await factFor([TEMPLATE], { host: "bitbucket" })).toMatchObject({
      fact: false,
      asked: false,
    });
  });

  it("does not hold, and reads nothing, for a change with no pull request of its own", async () => {
    for (const how of [{ delivery: "local" }, { repoDelivery: "queue-pr" as const }]) {
      expect(await factFor([TEMPLATE], how)).toMatchObject({ fact: false, asked: false });
    }
  });

  it("does not hold for a selected review of someone else's pull request", async () => {
    const review = { owner: "x", name: "y", headRepo: "contributor/y" };
    expect(await factFor([TEMPLATE], { checkTarget: review })).toMatchObject({
      fact: false,
      asked: false,
    });
  });

  it("reads nothing while no runbook that is on has a template section", async () => {
    expect(await factFor([TEMPLATE], { asks: false })).toMatchObject({
      fact: false,
      asked: false,
    });
  });
});
