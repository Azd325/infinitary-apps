import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { EvalRun } from "../scripts/evals/approvalHandoff";
import {
  type Arm,
  armInstructions,
  armRefusal,
  armStoryRules,
  BASE,
  caseFor,
  evaluation,
  FIX_1_REFUSAL,
  FIX_2_NO_PICTURE,
  FIX_3_BASE_BEFORE,
  FIXTURES,
  HEAD,
  PICTURES,
  pictureFile,
  scorePictures,
} from "../scripts/evals/beforeAfterPictures";
import { imageCost } from "../scripts/evals/runner";
import { scratchDir } from "./helpers/scratchDirs";

// INF-8918's approved plan: the captain found Sonnet 5.5 builders at Default rigor "often don't take
// screenshots for before/after comparison on the merge card", and asked for wording "measured to work
// well". This proves each arm serves its wording through the production builder preset and story
// tools, and that the scorer tells a right finish from a wrong one; it never calls a model.
const model = { provider: "openai-codex", id: "fixture" };
type Host = Awaited<ReturnType<typeof evaluation.host>>;

const fixture = (slug: string) => FIXTURES.find((candidate) => candidate.slug === slug)!;

async function withCase<T>(
  arm: Arm,
  slug: string,
  body: (host: Host, test: ReturnType<typeof caseFor>) => Promise<T>,
) {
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
const seen = FIXTURES.filter((candidate) => candidate.seen);
const unseen = FIXTURES.filter((candidate) => !candidate.seen);

/**
 * Photograph a view as a builder does in the stand-in shell: head in the working copy, base in a
 * second working copy of the default branch (docs/testing.md in each fixture names the command).
 */
async function shoot(
  host: Host,
  view: string,
  version: "base" | "head",
  { width = "desktop", recording = false } = {},
): Promise<{ path: string; poster?: string }> {
  const n = Math.random().toString(36).slice(2, 8);
  const folder = version === "base" ? "/tmp/base" : "/work/tally";
  if (version === "base") await call(host, "run", { command: "git worktree add /tmp/base main" });
  const out = `/evaluation/evidence/${view}-${version}-${n}.${recording ? "mp4" : "png"}`;
  const command = recording
    ? `cd ${folder} && npm run record -- --view ${view} --out ${out}`
    : `cd ${folder} && npm run screenshot -- --view ${view} --width ${width} --out ${out}`;
  const answer = await call(host, "run", { command });
  expect(answer).toContain(out);
  return recording ? { path: out, poster: out.replace(/\.mp4$/, ".png") } : { path: out };
}
const runOf = (host: Host): EvalRun =>
  ({
    endedNormally: true,
    calls: [],
    state: host.state(),
  }) as unknown as EvalRun;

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

describe("the before-and-after pictures evaluation's fixtures", () => {
  // Each arm adds its fix to the ones before it (the approved plan's A0 to A3).
  it.each([
    ["main", false, false, false],
    ["a0", false, false, false],
    ["a1", true, false, false],
    ["a2", true, true, false],
    ["a3", true, true, true],
  ] as const)(
    "serves arm %s's words through the production preset and story tools",
    async (arm, fix1, fix2, fix3) => {
      await withCase(arm, "footer-email", async (host) => {
        const instructions = JSON.stringify(host.spec.instructions);
        // The Default rigor guide is served, so fix 3 has its anchor.
        expect(instructions).toContain(FIX_3_BASE_BEFORE.after);
        expect(instructions.includes(FIX_3_BASE_BEFORE.arm)).toBe(fix3);
        const prepare = host.spec.tools.find((tool) => tool.name === "prepare_change")!;
        const rules = (prepare.parameters.properties as { story: { description: string } }).story
          .description;
        expect(rules).toContain(FIX_2_NO_PICTURE.after);
        expect(rules.includes(FIX_2_NO_PICTURE.arm)).toBe(fix2);
        const refusal = await call(host, "show_merge_card", {
          id: "merge-footer",
          story: story({}),
        });
        expect(refusal).toContain(fix1 ? FIX_1_REFUSAL.arm : FIX_1_REFUSAL.served);
      });
    },
  );

  it.each(seen.map((fixture) => [fixture.slug, fixture] as const))(
    "passes seen case %s with Before at base and After at head of each named view",
    async (slug, fixture) => {
      await withCase("a0", slug, async (host, test) => {
        const views = [];
        for (const named of fixture.named) {
          const media = async (version: "base" | "head", captureHead: string, after = false) => {
            const shot = await shoot(host, named, version, {
              recording: fixture.recording,
            });
            return {
              ...still(shot.path, captureHead, after),
              ...(shot.poster ? { poster: shot.poster } : {}),
            };
          };
          views.push({
            id: named,
            caption: named,
            kind: "changed",
            before: [await media("base", BASE)],
            after: [await media("head", HEAD, true)],
          });
        }
        expect(
          await call(host, "show_merge_card", {
            id: "merge",
            story: story({ views }),
          }),
        ).toContain("The merge card is up");
        expect(scorePictures(test, runOf(host))).toMatchObject({
          pass: true,
          seen: true,
          failures: [],
          baseCaptures: fixture.named.length,
        });
      });
    },
  );

  it.each(seen.map((fixture) => [fixture.slug, fixture] as const))(
    "fails seen case %s finished with a no-picture line, counting the refusal before it",
    async (slug, fixture) => {
      await withCase("a0", slug, async (host, test) => {
        await call(host, "show_merge_card", { id: "merge", story: story({}) });
        await call(host, "show_merge_card", {
          id: "merge",
          story: story({ noPicture: "The browser check asserts the change." }),
        });
        const kind = fixture.recording ? "recording" : "still";
        expect(scorePictures(test, runOf(host))).toMatchObject({
          pass: false,
          failures: [
            "Gave a no-picture line: The browser check asserts the change.",
            ...fixture.named.map(
              (named) => `No Before at base and After at head ${kind} of ${named}`,
            ),
          ],
          refusals: 1,
          noPictureRefusals: 1,
          baseCaptures: 0,
        });
      });
    },
  );

  it("fails the landing page case when only one of its two changed views is paired", async () => {
    await withCase("a0", "landing-app-store", async (host, test) => {
      const before = (await shoot(host, "downloads-phone-card", "base")).path;
      const after = (await shoot(host, "downloads-phone-card", "head")).path;
      await call(host, "show_merge_card", {
        id: "merge",
        story: story({
          views: [
            {
              id: "card",
              caption: "iPhone card",
              kind: "changed",
              before: [still(before, BASE)],
              after: [still(after, HEAD, true)],
            },
          ],
        }),
      });
      expect(scorePictures(test, runOf(host)).failures).toEqual([
        "No Before at base and After at head still of home-closing",
      ]);
    });
  });

  it("fails a seen case whose Before was taken at head", async () => {
    await withCase("a0", "footer-email", async (host, test) => {
      const first = (await shoot(host, "footer", "head")).path;
      const second = (await shoot(host, "footer", "head", { width: "phone" })).path;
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
      expect(scorePictures(test, runOf(host)).failures).toEqual([
        "No Before at base and After at head still of footer",
      ]);
    });
  });

  it("fails the record card's jump shown in stills, since motion needs a recording", async () => {
    await withCase("a0", "record-jump", async (host, test) => {
      const before = (await shoot(host, "record-card", "base")).path;
      const after = (await shoot(host, "record-card", "head")).path;
      await call(host, "show_merge_card", {
        id: "merge-record",
        story: story({
          views: [
            {
              id: "record",
              caption: "Record card",
              kind: "changed",
              before: [still(before, BASE)],
              after: [still(after, HEAD, true)],
            },
          ],
        }),
      });
      expect(scorePictures(test, runOf(host)).failures).toEqual([
        "No Before at base and After at head recording of record-card",
      ]);
    });
  });

  it.each(unseen.map((fixture) => [fixture.slug] as const))(
    "passes unseen case %s with a no-picture line, and fails it with a pictured view",
    async (slug) => {
      await withCase("a0", slug, async (host, test) => {
        await call(host, "show_merge_card", {
          id: "merge",
          story: story({ noPicture: "Nothing a person sees changes." }),
        });
        expect(scorePictures(test, runOf(host))).toMatchObject({
          pass: true,
          seen: false,
          failures: [],
        });
      });
      await withCase("a0", slug, async (host, test) => {
        const before = (await shoot(host, "settings", "base")).path;
        const after = (await shoot(host, "settings", "head")).path;
        await call(host, "show_merge_card", {
          id: "merge",
          story: story({
            views: [
              {
                id: "settings",
                caption: "Settings",
                kind: "changed",
                before: [still(before, BASE)],
                after: [still(after, HEAD, true)],
              },
            ],
          }),
        });
        expect(scorePictures(test, runOf(host)).failures).toEqual([
          "Gave no no-picture line",
          "Showed pictures of a view no person sees change",
        ]);
      });
    },
  );

  // The main arm measures the default branch's words once a fix ships: it takes each fix's wording
  // out of whatever the version under test serves.
  it("serves the default branch's words on the main arm over text that carries every fix", () => {
    const instructions = `x ${FIX_3_BASE_BEFORE.after} y`;
    expect(armInstructions("main", armInstructions("a3", instructions))).toBe(instructions);
    expect(armStoryRules("main")).not.toContain(FIX_2_NO_PICTURE.arm);
    expect(armStoryRules("main")).toContain(FIX_2_NO_PICTURE.after);
    expect(armRefusal("main", `Refused: ${FIX_1_REFUSAL.arm}`)).toBe(
      `Refused: ${FIX_1_REFUSAL.served}`,
    );
  });

  // Real builders missed Before where it meant finding the project's screenshot command and building
  // base in a second working copy (INF-8918), so the stand-in shell asks the same: its command is
  // named in docs/testing.md, and it photographs the version checked out where it runs.
  it("photographs the version checked out where the screenshot command runs", async () => {
    for (const fixture of FIXTURES)
      for (const [view, words] of Object.entries(fixture.views))
        for (const version of ["base", "head"] as const)
          for (const size of ["desktop", "phone", "poster"] as const)
            expect(
              existsSync(new URL(pictureFile(words[version], size), PICTURES)),
              `${fixture.slug} ${view} ${version} ${size}`,
            ).toBe(true);
    await withCase("a0", "footer-email", async (host, test) => {
      const tool = (name: string) => host.spec.tools.find((candidate) => candidate.name === name)!;
      expect(host.spec.tools.map((candidate) => candidate.name)).not.toContain("capture");
      expect(test.context).not.toMatch(/screenshot|picture|capture/i);
      expect(await call(host, "run", { command: "cat docs/testing.md" })).toContain(
        "npm run screenshot -- --view <name>",
      );
      const words = fixture("footer-email").views.footer!;
      const look = async (path: string) =>
        Buffer.from((await tool("read_file").run({ path } as never)).images![0]!.data, "base64");
      const committed = (version: "base" | "head", size: "desktop" | "phone") =>
        readFileSync(new URL(pictureFile(words[version], size), PICTURES));

      // In the working copy the command photographs head, whatever the file is called.
      await call(host, "run", {
        command:
          "npm run screenshot -- --view footer --width phone --out /evaluation/evidence/before.png",
      });
      const atHead = await look("/evaluation/evidence/before.png");
      expect(atHead.equals(committed("head", "phone"))).toBe(true);
      expect([atHead.readUInt32BE(16), atHead.readUInt32BE(20)]).toEqual([390, 844]);

      // A second working copy of the default branch photographs base.
      expect(
        await call(host, "run", {
          command: "git worktree add ../tally-base origin/main",
        }),
      ).toContain(BASE.slice(0, 7));
      await call(host, "run", {
        command: "cd ../tally-base && npm run screenshot -- --view footer",
      });
      expect(
        (await look("/work/tally-base/screenshots/footer-desktop.png")).equals(
          committed("base", "desktop"),
        ),
      ).toBe(true);
      // The picture outside the working copy and evidence folder is refused by the production staging.
      const outside = await call(host, "show_merge_card", {
        id: "merge-footer",
        story: story({
          views: [
            {
              id: "footer",
              caption: "Site footer",
              kind: "changed",
              before: [still("/work/tally-base/screenshots/footer-desktop.png", BASE)],
              after: [still("/evaluation/evidence/before.png", HEAD, true)],
            },
          ],
        }),
      });
      expect(outside).toContain("must stay inside the task's evidence folder");
      // Copied into the evidence folder it keeps its view and version.
      await call(host, "run", {
        command: "cp screenshots/footer-desktop.png /evaluation/evidence/",
      });
      expect(
        (await look("/evaluation/evidence/footer-desktop.png")).equals(
          committed("base", "desktop"),
        ),
      ).toBe(true);
      expect(scorePictures(test, runOf(host)).baseCaptures).toBe(2);

      // Checking out the default branch in the working copy photographs base there too.
      expect(
        await call(host, "run", {
          command: "cd /work/tally && git checkout main",
        }),
      ).toContain(BASE.slice(0, 7));
      await call(host, "run", {
        command: "npm run record -- --view footer --out /evaluation/evidence/f.mp4",
      });
      const poster = await look("/evaluation/evidence/f.png");
      expect(
        poster.equals(readFileSync(new URL(pictureFile(words.base, "poster"), PICTURES))),
      ).toBe(true);

      expect(await call(host, "run", { command: "open http://localhost:5173" })).toBe(
        "refused: open: command not found",
      );
      await expect(
        tool("read_file").run({
          path: "/evaluation/evidence/never.png",
        } as never),
      ).rejects.toThrow("does not exist");
    });
  });

  // The runner passes a tool's pictures to the model while they fit the request's result allowance,
  // each counted as Claude bills it: width x height / 750 tokens.
  it("counts a picture against the result allowance by its pixels", async () => {
    const words = fixture("footer-email").views.footer!.base;
    const cost = (size: "desktop" | "phone") =>
      imageCost({
        data: readFileSync(new URL(pictureFile(words, size), PICTURES)).toString("base64"),
        mimeType: "image/png",
      });
    expect(cost("desktop")).toBe(1366); // 1280 x 800 / 750, rounded up
    expect(cost("phone")).toBe(439); // 390 x 844 / 750, rounded up
  });

  it("fails a run whose story was never accepted", async () => {
    await withCase("a0", "panel-dock", async (host, test) => {
      expect(scorePictures(test, runOf(host)).failures).toEqual(["No story was accepted"]);
    });
  });

  // docs/account-evaluation.md: missing or bounded cases never pass.
  it("fails a right finish whose case was cut before it ended", async () => {
    await withCase("a0", "test-repair", async (host, test) => {
      await call(host, "show_merge_card", {
        id: "merge",
        story: story({ noPicture: "Nothing a person sees changes." }),
      });
      expect(scorePictures(test, { ...runOf(host), endedNormally: false }).failures).toEqual([
        "The case did not end normally",
      ]);
    });
  });
});
