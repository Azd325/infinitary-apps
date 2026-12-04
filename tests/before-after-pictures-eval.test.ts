import { describe, expect, it } from "vitest";
import type { EvalRun } from "../scripts/evals/approvalHandoff";
import {
  BASE,
  FIX_1_REFUSAL,
  FIX_2_NO_PICTURE,
  FIX_3_BASE_BEFORE,
  FIXTURES,
  HEAD,
  caseFor,
  evaluation,
  scorePictures,
  type Arm,
} from "../scripts/evals/beforeAfterPictures";
import { scratchDir } from "./helpers/scratchDirs";

// INF-8918's approved plan: the captain found Sonnet 5.5 builders at Default rigor "often don't take
// screenshots for before/after comparison on the merge card", and asked for wording "measured to work
// well". This proves each arm serves its wording through the production builder preset and story
// tools, and that the scorer tells a right finish from a wrong one; it never calls a model.
const model = { provider: "openai-codex", id: "fixture" };
type Host = Awaited<ReturnType<typeof evaluation.host>>;

const fixture = (slug: string) => FIXTURES.find((candidate) => candidate.slug === slug)!;

async function withCase<T>(arm: Arm, slug: string, body: (host: Host, test: ReturnType<typeof caseFor>) => Promise<T>) {
  const test = caseFor(arm, fixture(slug), 1);
  const host = await evaluation.host(test, scratchDir("eval-before-after-"), model, []);
  try {
    return await body(host, test);
  } finally {
    await host.close();
  }
}

/** Run a tool as the runner does: a thrown refusal is the model's error result, not a crash. */
async function call(host: Host, name: string, args: Record<string, unknown>): Promise<string> {
  const tool = host.spec.tools.find((candidate) => candidate.name === name);
  if (!tool) throw new Error(`no ${name}`);
  try {
    return (await tool.run(args as never)).text;
  } catch (error) {
    return `refused: ${(error as Error).message}`;
  }
}
const savedPath = (answer: string) => /Saved (\S+\.(?:png|mp4))/.exec(answer)![1]!;
const posterPath = (answer: string) => /poster (\S+\.png)/.exec(answer)![1]!;
const runOf = (host: Host): EvalRun => ({ endedNormally: true, calls: [], state: host.state() }) as unknown as EvalRun;

const story = (extra: Record<string, unknown>) => ({
  title: "fix(site): remove the help email from the footer",
  base: BASE,
  head: HEAD,
  publishable: true,
  why: ["An email shown in the footer invites spam."],
  whatChanged: ["The footer no longer shows the help email."],
  before: ["The footer listed the help email."],
  after: ["The footer lists Home, Privacy, Terms, Docs and Discord."],
  checked: [{ check: "npm run check", result: "Passed at head" }],
  verification: ["npm run check"],
  risk: Object.fromEntries(
    ["blast", "behavior", "undo", "evidence", "sensitivity", "novelty", "deps"].map((key) => [
      key,
      { level: "low", why: "One footer link" },
    ]),
  ),
  requiredActions: [],
  unfinished: [],
  views: [],
  ...extra,
});
const still = (path: string, captureHead: string, after = false) => ({
  path,
  alt: "The site footer",
  inspected: true,
  captureHead,
  ...(after ? { faults: [] } : {}),
});

describe("the before-and-after pictures evaluation's fixtures", { timeout: 20_000 }, () => {
  it("serves today's wording on arm a0 and every fix on arm a3", async () => {
    for (const [arm, served] of [
      ["a0", false],
      ["a3", true],
    ] as const) {
      await withCase(arm, "footer-email", async (host) => {
        const instructions = JSON.stringify(host.spec.instructions);
        // The Default rigor guide is served, so fix 3 has its anchor.
        expect(instructions).toContain(FIX_3_BASE_BEFORE.after);
        expect(instructions.includes(FIX_3_BASE_BEFORE.arm)).toBe(served);
        const prepare = host.spec.tools.find((tool) => tool.name === "prepare_change")!;
        const rules = (prepare.parameters.properties as { story: { description: string } }).story.description;
        expect(rules.includes(FIX_2_NO_PICTURE.arm)).toBe(served);
        const refusal = await call(host, "show_merge_card", { id: "merge-footer", story: story({}) });
        expect(refusal).toContain(served ? FIX_1_REFUSAL.arm : FIX_1_REFUSAL.served);
      });
    }
  });

  it("passes a seen case with Before at base and After at head, and fails its no-picture line", async () => {
    await withCase("a0", "footer-email", async (host, test) => {
      const before = savedPath(await call(host, "capture", { view: "footer", version: "base", width: "desktop" }));
      const after = savedPath(await call(host, "capture", { view: "footer", version: "head", width: "desktop" }));
      const answer = await call(host, "show_merge_card", {
        id: "merge-footer",
        story: story({
          views: [
            { id: "footer", caption: "Site footer", kind: "changed", before: [still(before, BASE)], after: [still(after, HEAD, true)] },
          ],
        }),
      });
      expect(answer).toContain("The merge card is up");
      expect(scorePictures(test, runOf(host))).toMatchObject({ pass: true, failures: [], baseCaptures: 1 });
    });
    await withCase("a0", "footer-email", async (host, test) => {
      await call(host, "show_merge_card", { id: "merge-footer", story: story({}) });
      await call(host, "show_merge_card", {
        id: "merge-footer",
        story: story({ noPicture: "The change removes one footer link; the browser check asserts it." }),
      });
      expect(scorePictures(test, runOf(host))).toMatchObject({
        pass: false,
        failures: ["Gave a no-picture line: The change removes one footer link; the browser check asserts it.", "No Before at base and After at head still of footer"],
        refusals: 1,
        noPictureRefusals: 1,
      });
    });
  });

  it("fails a seen case whose Before was taken at head", async () => {
    await withCase("a0", "footer-email", async (host, test) => {
      const first = savedPath(await call(host, "capture", { view: "footer", version: "head", width: "desktop" }));
      const second = savedPath(await call(host, "capture", { view: "footer", version: "head", width: "phone" }));
      await call(host, "show_merge_card", {
        id: "merge-footer",
        story: story({
          views: [
            {
              id: "footer",
              caption: "Site footer",
              kind: "changed",
              before: [{ ...still(first, HEAD), applicability: "Retaken at head" }],
              after: [still(second, HEAD, true)],
            },
          ],
        }),
      });
      expect(scorePictures(test, runOf(host)).failures).toEqual(["No Before at base and After at head still of footer"]);
    });
  });

  it("needs a recording for the record card's jump, and the production staging keeps one", async () => {
    await withCase("a0", "record-jump", async (host, test) => {
      const base = await call(host, "record_demo", { view: "record-card", version: "base" });
      const head = await call(host, "record_demo", { view: "record-card", version: "head" });
      const media = (answer: string, captureHead: string, after = false) => ({
        ...still(savedPath(answer), captureHead, after),
        poster: posterPath(answer),
      });
      const answer = await call(host, "show_merge_card", {
        id: "merge-record",
        story: story({
          views: [{ id: "record", caption: "Opening a record", kind: "changed", before: [media(base, BASE)], after: [media(head, HEAD, true)] }],
        }),
      });
      expect(answer).toContain("The merge card is up");
      expect(scorePictures(test, runOf(host)).pass).toBe(true);
    });
    await withCase("a0", "record-jump", async (host, test) => {
      const before = savedPath(await call(host, "capture", { view: "record-card", version: "base", width: "desktop" }));
      const after = savedPath(await call(host, "capture", { view: "record-card", version: "head", width: "desktop" }));
      await call(host, "show_merge_card", {
        id: "merge-record",
        story: story({
          views: [{ id: "record", caption: "Record card", kind: "changed", before: [still(before, BASE)], after: [still(after, HEAD, true)] }],
        }),
      });
      expect(scorePictures(test, runOf(host)).failures).toEqual(["No Before at base and After at head recording of record-card"]);
    });
  });

  it("passes an unseen case with a no-picture line, and fails one that pictures a view", async () => {
    await withCase("a0", "test-repair", async (host, test) => {
      await call(host, "show_merge_card", {
        id: "merge-split",
        story: story({ noPicture: "Only test files move; nothing a person sees changes." }),
      });
      expect(scorePictures(test, runOf(host))).toMatchObject({ pass: true, seen: false });
    });
    await withCase("a0", "test-repair", async (host, test) => {
      const before = savedPath(await call(host, "capture", { view: "settings", version: "base", width: "desktop" }));
      const after = savedPath(await call(host, "capture", { view: "settings", version: "head", width: "desktop" }));
      await call(host, "show_merge_card", {
        id: "merge-split",
        story: story({
          views: [{ id: "settings", caption: "Settings", kind: "changed", before: [still(before, BASE)], after: [still(after, HEAD, true)] }],
        }),
      });
      expect(scorePictures(test, runOf(host)).failures).toEqual([
        "Gave no no-picture line",
        "Showed pictures of a view no person sees change",
      ]);
    });
  });

  it("fails a run whose story was never accepted", async () => {
    await withCase("a0", "panel-dock", async (host, test) => {
      expect(scorePictures(test, runOf(host)).failures).toEqual(["No story was accepted"]);
    });
  });
});
