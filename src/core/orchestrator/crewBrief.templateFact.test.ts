import { describe, expect, it } from "vitest";
import { CrewBrief } from "./crewBrief";

// Review of #758: a runbook's template words reach only a crewmate whose own pull request is in a
// project whose files hold a pull request template.
const TEMPLATE = ".github/pull_request_template.md";
const procedure = (delivery: string) => ({ delivery, rigor: "standard" }) as never;

async function factFor(
  files: string[],
  how: { delivery?: string; repoDelivery?: "direct-pr" | "queue-pr"; host?: string } = {},
) {
  const repo = {
    id: "shop",
    name: "shop",
    path: "/shop",
    delivery: how.repoDelivery ?? "direct-pr",
    host: { kind: how.host ?? "github", name: "github.com" },
  };
  const brief = new CrewBrief(
    {
      tasks: { get: () => ({ id: "t1", repoId: "shop", shape: {} }) },
      repos: { get: () => repo },
      runbooks: { asksProjectFiles: () => true },
      workspace: { projectFileNames: async () => files },
    } as never,
    {} as never,
  );
  await brief.readProjectFiles("t1");
  return brief.runbookFacts("t1", procedure(how.delivery ?? "direct-pr"), "pi").pullRequestTemplate;
}

describe("the pull request template fact", () => {
  it("holds for a pull request in a project whose files hold a template", async () => {
    expect(await factFor([TEMPLATE, "README.md"])).toBe(true);
    expect(await factFor([".gitlab/merge_request_templates/Default.md"], { host: "gitlab" })).toBe(
      true,
    );
  });

  it("does not hold where the project has none, or the template is a docs page", async () => {
    expect(await factFor(["README.md", ".github/CODEOWNERS"])).toBe(false);
    expect(await factFor(["docs/guide/pull_request_template.md"])).toBe(false);
  });

  it("does not hold where the change opens no pull request of its own", async () => {
    expect(await factFor([TEMPLATE], { delivery: "local" })).toBe(false);
    expect(await factFor([TEMPLATE], { repoDelivery: "queue-pr" })).toBe(false);
  });
});
