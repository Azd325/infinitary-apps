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
  into?: string;
  checkTarget?: object;
  asks?: boolean;
};

async function factFor(files: string[], how: How = {}, later: string[] = []) {
  const { dir, base, next } = project(files, later);
  const repo = {
    id: "shop",
    name: "shop",
    path: dir,
    delivery: how.repoDelivery ?? "direct-pr",
    host: { kind: how.host ?? "github", name: "github.com" },
  };
  const dispatchBase = vi.fn(async (_dir: string, _remote: string, opts: { named?: string }) => ({
    sha: opts.named ? base : next,
  }));
  const record = {
    id: "t1",
    repoId: "shop",
    shape: {
      ...(how.delivery ? { delivery_ask: how.delivery } : {}),
      ...(how.into ? { into: how.into } : {}),
    },
    ...(how.checkTarget ? { delivery: { checkTarget: how.checkTarget } } : {}),
  };
  const brief = new CrewBrief(
    {
      tasks: { get: () => record },
      repos: { get: () => repo },
      runbooks: { asksTemplate: () => how.asks ?? true },
      workspace: { dispatchBase },
    } as never,
    {} as never,
  );
  await brief.readTemplate("t1");
  const procedure = { delivery: how.delivery ?? "direct-pr", rigor: "standard" } as never;
  return {
    fact: brief.runbookFacts("t1", procedure, "pi").pullRequestTemplate,
    read: dispatchBase.mock.calls.length > 0,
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

  it("reads the story's base: a task that goes into another branch sees that branch's files", async () => {
    // `main` holds the template only on the later commit; `into` names the earlier one.
    expect((await factFor(["README.md"], {}, [TEMPLATE])).fact).toBe(true);
    expect((await factFor(["README.md"], { into: "release" }, [TEMPLATE])).fact).toBe(false);
  });

  it("does not hold, and reads nothing, for a change with no pull request of its own", async () => {
    for (const how of [{ delivery: "local" }, { repoDelivery: "queue-pr" as const }]) {
      expect(await factFor([TEMPLATE], how)).toEqual({ fact: false, read: false });
    }
  });

  it("does not hold for a selected review of someone else's pull request", async () => {
    const review = { owner: "x", name: "y", headRepo: "contributor/y" };
    expect(await factFor([TEMPLATE], { checkTarget: review })).toEqual({
      fact: false,
      read: false,
    });
  });

  it("reads nothing while no runbook that is on has a template section", async () => {
    expect(await factFor([TEMPLATE], { asks: false })).toEqual({ fact: false, read: false });
  });
});
