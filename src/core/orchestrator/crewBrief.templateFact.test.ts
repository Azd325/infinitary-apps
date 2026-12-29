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
  run("branch", "fm/task-t1", base);
  run("branch", "release", base);
  const next = later.length ? commit(later) : base;
  return { dir, base, next, run };
}

type How = {
  delivery?: string;
  repoDelivery?: "direct-pr" | "queue-pr";
  host?: string;
  into?: string;
  checkTarget?: object;
  asks?: boolean;
  /** The story already saved at the project's first commit, whatever the branches say now. */
  saved?: boolean;
  /** The approved version the work is built on, where it is not the project's own first commit. */
  builtOn?: "first";
  failBase?: boolean;
  /** The local main is ahead of origin's, which stands at the project's first commit. */
  originBehind?: boolean;
  /** The task already has its branch, cut at the project's first commit. */
  branched?: boolean;
};

async function factFor(files: string[], how: How = {}, later: string[] = []) {
  const { dir, base, next, run } = project(files, later);
  // Origin has the first commit only; the local main is ahead with what `later` adds.
  if (how.originBehind) run("update-ref", "refs/remotes/origin/main", base);
  const repo = {
    id: "shop",
    name: "shop",
    path: how.failBase ? `${dir}-missing` : dir,
    delivery: how.repoDelivery ?? "direct-pr",
    host: { kind: how.host ?? "github", name: "github.com" },
  };
  const record = {
    id: "t1",
    repoId: "shop",
    ...(how.branched ? { branch: "fm/task-t1" } : {}),
    shape: {
      ...(how.delivery ? { delivery_ask: how.delivery } : {}),
      ...(how.into ? { into: how.into } : {}),
    },
    ...(how.checkTarget ? { delivery: { checkTarget: how.checkTarget } } : {}),
  };
  const brief = new CrewBrief(
    {
      tasks: {
        get: () => record,
        graph: { startedOn: () => (how.builtOn ? { head: base } : undefined) },
        delivery: {
          changePresentation: () => (how.saved ? { revisions: [{ base }] } : undefined),
        },
      },
      repos: { get: () => repo },
      runbooks: { asksTemplate: () => how.asks ?? true },
    } as never,
    {} as never,
  );
  await brief.readTemplate("t1", how.delivery ?? "direct-pr");
  const procedure = { delivery: how.delivery ?? "direct-pr", rigor: "standard" } as never;
  return {
    fact: brief.runbookFacts("t1", procedure, "pi").pullRequestTemplate,
    note: brief.templateNote("t1"),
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

  it("reads the base its saved story has before the branch tips", async () => {
    expect((await factFor(["README.md"], { saved: true }, [TEMPLATE])).fact).toBe(false);
    expect((await factFor([TEMPLATE], { saved: true }, ["README.md"])).fact).toBe(true);
  });

  it("gives the crewmate the template's names, with its instructions", async () => {
    const { note } = await factFor([TEMPLATE]);
    expect(note).toContain('filled in by default: ".github/pull_request_template.md"');
  });

  it("says a failed read, and does not drop it as no template", async () => {
    const { dir } = project([TEMPLATE]);
    const brief = new CrewBrief(
      {
        tasks: {
          get: () => ({ id: "t1", repoId: "shop", shape: {} }),
          graph: { startedOn: () => undefined },
          delivery: { changePresentation: () => undefined },
        },
        repos: {
          get: () => ({
            id: "shop",
            name: "shop",
            path: `${dir}-missing`,
            delivery: "direct-pr",
            host: { kind: "github", name: "github.com" },
          }),
        },
        runbooks: { asksTemplate: () => true },
      } as never,
      {} as never,
    );
    await brief.readTemplate("t1", "direct-pr");
    expect(brief.templateNote("t1")).toContain("Could not read the project's files");
    expect(
      brief.runbookFacts("t1", { delivery: "direct-pr", rigor: "standard" } as never, "pi")
        .pullRequestTemplate,
    ).toBe(false);
  });

  it("says so, and does not claim a template, where the base itself could not be found", async () => {
    const { fact, note } = await factFor([TEMPLATE], { failBase: true });
    expect(fact).toBe(false);
    expect(note).toContain("Could not read the project's files");
  });

  it("reads where the task's branch was cut, not a template its target added after", async () => {
    expect((await factFor(["README.md"], { branched: true }, [TEMPLATE])).fact).toBe(false);
    expect((await factFor([TEMPLATE], { branched: true }, ["README.md"])).fact).toBe(true);
  });

  it("reads origin's copy of the target, not a local commit that has not been pushed", async () => {
    expect((await factFor(["README.md"], { originBehind: true }, [TEMPLATE])).fact).toBe(false);
    expect((await factFor(["README.md"], {}, [TEMPLATE])).fact).toBe(true);
  });

  it("reads the approved version the work is built on before the branch tips", async () => {
    // The approved parent holds no template; the branch tip adds one.
    expect((await factFor(["README.md"], { builtOn: "first" }, [TEMPLATE])).fact).toBe(false);
    expect((await factFor(["README.md"], {}, [TEMPLATE])).fact).toBe(true);
  });

  it("reads nothing on a host with no documented templates", async () => {
    expect(await factFor([TEMPLATE], { host: "bitbucket" })).toMatchObject({
      fact: false,
      note: undefined,
    });
  });

  it("does not hold, and reads nothing, for a change with no pull request of its own", async () => {
    for (const how of [{ delivery: "local" }, { repoDelivery: "queue-pr" as const }]) {
      expect(await factFor([TEMPLATE], how)).toMatchObject({ fact: false, note: undefined });
    }
  });

  it("does not hold for a selected review of someone else's pull request", async () => {
    const review = { owner: "x", name: "y", headRepo: "contributor/y" };
    expect(await factFor([TEMPLATE], { checkTarget: review })).toEqual({
      fact: false,
      note: undefined,
    });
  });

  it("reads nothing while no runbook that is on has a template section", async () => {
    expect(await factFor([TEMPLATE], { asks: false })).toMatchObject({
      fact: false,
      note: undefined,
    });
  });
});
