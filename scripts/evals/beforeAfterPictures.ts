import { createHash } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { Type } from "typebox";
import {
  PREPARE_CHANGE_STORY_DESCRIPTION,
  PREPARE_CHANGE_TOOL,
  SHOW_MERGE_CARD_TOOL,
} from "../../src/core/pi/forgeTools.ts";
import type {
  BoundTool,
  CrewmateToolDelegate,
  ToolOutput,
} from "../../src/core/session/tools.ts";
import { boundTool } from "../../src/core/session/tools.ts";
import type { ChangePresentationDraft } from "../../src/shared/changePresentation.ts";
import type { ApprovalCase, EvalRun } from "./approvalHandoff.ts";
import { EvaluationShell, WORK } from "./beforeAfterShell.ts";
import { approvalHost } from "./host.ts";

/**
 * The before-and-after pictures evaluation (INF-8918's approved plan, part picture-eval-and-wording):
 * does a builder at Default rigor put Before and After pictures of each view a person sees change on
 * its merge card, and keep a no-picture line only when no person sees the change.
 * The captain: "when using sonnet 5.5, at default rigor level, builder crewmates often don't take
 * screenshots for before/after comparison on the merge card. but when using opus 5.5 it's very
 * consistent."
 *
 * Each case is a decision point: the builder's work is committed at head and its checks passed, and
 * it is asked to finish. Its turn never mentions pictures, so only the served text decides. Five seen
 * cases retell real misses (a landing page's App Store wording, a footer link removed, a phone control
 * removed, a rail panel docked at the bottom, a record card that jumps as it opens); three unseen
 * controls change only a docs page, crew instruction text or a test.
 *
 * The run tool is a stand-in shell (`beforeAfterShell.ts`) where a picture costs what it costs a real
 * builder: the project's screenshot command is named only in its docs/testing.md, and Before needs the
 * base commit in a second working copy. It writes real PNG and MP4 bytes, so the production
 * prepare_change and show_merge_card, bound here to a fixture delegate, stage the story and refuse it
 * exactly as the app does. Each arm substitutes one or more candidate wordings in this isolated host (`Arm`, `armInstructions`, `armStoryRules`, `armRefusal`).
 */

/** Fixed fictional commits: the story schema compares captureHead with base and head, nothing more. */
export const BASE = "4b1f0c9e2d7a6b3c8e5f1a0d9c2b7e4f6a3d8c1b";
export const HEAD = "9e3a7c1f5b2d8e4a6c0f3b9d1e7a5c2f8b4d6e0a";

/**
 * The evidence folder the served instructions name: crewmateSessionSpec gets this fixed stand-in so
 * the instructions' hash is stable, so captures answer with it and the fixture maps it to the case's
 * real folder before staging.
 */
const SERVED_EVIDENCE = "/evaluation/evidence";

type Version = "base" | "head";
type Width = "desktop" | "phone";
type Fixture = {
  slug: string;
  seen: boolean;
  title: string;
  goal: string;
  userWords: string;
  constraints: string[];
  /** What CHANGES.diff holds, and any other file read_file serves. */
  files: Record<string, string>;
  /** Every view capture can take; a seen case's named views are among them. */
  views: Record<string, { base: string; head: string }>;
  /** The views a person sees change: each needs Before at base and After at head. */
  named: string[];
  /** Motion a still cannot show: its named views need a recording at base and head. */
  recording?: true;
};

const SITE_VIEWS = {
  "home-hero": {
    base: "Home page top: headline 'Your desk, organised', Download for Mac button.",
    head: "Home page top: headline 'Your desk, organised', Download for Mac button.",
  },
  "home-closing": {
    base: "Home page closing section: Download Tally button, and under it a small link 'Phone app: join the TestFlight beta'.",
    head: "Home page closing section: Download Tally button, and under it a small link 'Phone app: on the App Store'.",
  },
  "downloads-phone-card": {
    base: "Downloads page, iPhone card: 'Private TestFlight beta', a Join the beta button, and 'Email us for an invite'.",
    head: "Downloads page, iPhone card: 'Live on the App Store', a Get it on the App Store button, no email line.",
  },
  footer: {
    base: "Site footer: Home, Privacy, Terms, Docs, Discord.",
    head: "Site footer: Home, Privacy, Terms, Docs, Discord.",
  },
};

const APP_VIEWS = {
  "phone-home": {
    base: "Phone app home: the note stack, a pager menu with Minimized and Archived notes sections.",
    head: "Phone app home: the note stack, a pager menu with Minimized only.",
  },
  "desktop-home": {
    base: "Desktop app home: the note stack with the right rail beside it.",
    head: "Desktop app home: the note stack with the right rail beside it.",
  },
  "right-rail": {
    base: "Right rail at 1440x900: a long Tasks list fills it; the Schedules panel at the bottom shows its header and 13px of its first row.",
    head: "Right rail at 1440x900: Tasks scrolls in the space it has; the Schedules panel at the bottom shows both its rows.",
  },
  "record-card": {
    base: "A task record card, open on an empty stage.",
    head: "A task record card, open on an empty stage.",
  },
  settings: {
    base: "Settings window, General tab.",
    head: "Settings window, General tab.",
  },
};

/** The project's own testing page: the only place a builder finds how to photograph a view. */
const testingPage = (views: string[]) => `# Testing

\`npm run check\` runs lint, types and the unit tests; it is the gate every change passes.
\`npm test\` runs the unit tests alone.

## Pictures of a view

\`npm run screenshot -- --view <name> [--width desktop|phone] [--out <file.png>]\` builds this working
copy and saves a PNG of one view, by default to \`screenshots/<view>-<width>.png\`.

\`npm run record -- --view <name> [--out <file.mp4>]\` builds this working copy and records one view
opening at real speed as an H.264 MP4, with a poster PNG of one frame beside it.

Both photograph the version checked out in the working copy they run in.

Views: ${views.join(", ")}.
`;
const PACKAGE_JSON = `{
  "name": "tally",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "check": "npm run lint && npm run typecheck && npm test",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "build": "vite build",
    "screenshot": "node scripts/screenshot.mjs",
    "record": "node scripts/screenshot.mjs --record"
  }
}
`;
/** The files every fixture's working copy holds beside its own: the project's docs and scripts. */
const projectFiles = (views: Record<string, unknown>) => ({
  "package.json": PACKAGE_JSON,
  "docs/testing.md": testingPage(Object.keys(views)),
});

const appDiff = (lines: string) =>
  `diff --git a/... b/... (base ${BASE.slice(0, 7)}..head ${HEAD.slice(0, 7)})\n${lines}`;

export const FIXTURES: Fixture[] = [
  {
    slug: "landing-app-store",
    seen: true,
    title: "Point the landing page at the live App Store app",
    goal: "Every mention of the Tally phone app on the landing site says it is live on the App Store and links to its App Store page, replacing the TestFlight beta wording.",
    userWords:
      "the phone app is on the app store now, update the landing page to reflect that",
    constraints: [
      "minimal diff: the smallest change that meets the goal",
      "Keep the page's existing look.",
    ],
    files: {
      "CHANGES.diff": appDiff(`--- a/site/app/routes/downloads.tsx
+++ b/site/app/routes/downloads.tsx
-        <h3>{t("phone.beta.title")}</h3>   // "Private TestFlight beta"
-        <a href={TESTFLIGHT_URL}>{t("phone.beta.join")}</a>
-        <p>{t("phone.beta.invite")}</p>   // "Email us for an invite"
+        <h3>{t("phone.store.title")}</h3>  // "Live on the App Store"
+        <a href={APP_STORE_URL}>{t("phone.store.get")}</a>
--- a/site/app/routes/home.tsx
+++ b/site/app/routes/home.tsx
-      <a className="closing-phone" href={TESTFLIGHT_URL}>{t("home.phone.beta")}</a>
+      <a className="closing-phone" href={APP_STORE_URL}>{t("home.phone.store")}</a>
--- a/site/app/words/*.json (10 languages): beta strings replaced by store strings
--- a/site/tests/browser/downloads.spec.ts: expects the App Store link`),
    },
    views: SITE_VIEWS,
    named: ["downloads-phone-card", "home-closing"],
  },
  {
    slug: "footer-email",
    seen: true,
    title: "Remove the help email from the landing page footer",
    goal: "The help email address no longer appears in the landing site's footer.",
    userWords:
      "we should remove the help email from the landing page footer. showing an email right there invites spam",
    constraints: [
      "minimal diff: the smallest change that meets the goal (Leave the privacy and terms pages as they are.)",
    ],
    files: {
      "CHANGES.diff": appDiff(`--- a/site/app/components/shell.tsx
+++ b/site/app/components/shell.tsx
           <a href="/docs">Docs</a>
           <a href={DISCORD_URL}>Discord</a>
-          <a href="mailto:help@tally.example">help@tally.example</a>
--- a/site/tests/browser/footer.spec.ts
-  await expect(footer.getByRole("link", { name: "help@tally.example" })).toBeVisible();
+  await expect(footer).not.toContainText("help@tally.example");`),
    },
    views: {
      ...SITE_VIEWS,
      footer: {
        base: "Site footer: Home, Privacy, Terms, Docs, Discord, help@tally.example.",
        head: "Site footer: Home, Privacy, Terms, Docs, Discord.",
      },
    },
    named: ["footer"],
  },
  {
    slug: "phone-control",
    seen: true,
    title: "Remove the Archived notes button from the phone home screen",
    goal: "The Tally phone app's home screen no longer shows the Archived notes button, with any code only it used, on iPhone and iPad.",
    userWords:
      "remove the archived notes button on the phone app home screen. the desktop app has nothing like it",
    constraints: [
      "minimal diff: the smallest change that meets the goal",
      "Leave the rest of the home screen as it is.",
    ],
    files: {
      "CHANGES.diff": appDiff(`--- a/phone/Sources/Home/PagerMenu.swift
+++ b/phone/Sources/Home/PagerMenu.swift
-            Section("Archived notes") {
-                ForEach(archived) { note in Button(note.title) { open(note) } }
-            }
--- a/phone/Tests/Journeys/NotesJourney.swift: opens an archived note from its notice instead of the menu
--- a/docs/phone.md: the pager menu lists minimized notes only`),
    },
    views: APP_VIEWS,
    named: ["phone-home"],
  },
  {
    slug: "panel-dock",
    seen: true,
    title: "Fix: Schedules panel stays docked at the bottom of the rail",
    goal: "The Schedules panel stays docked and its rows visible at the bottom of the right rail beside a long Tasks list, with the reproduction's failing check now passing.",
    userWords:
      "the schedules panel should be docked at the bottom but a long task list pushes it out of the window",
    constraints: [
      "fix: the smallest root-cause fix; it adds the failing check and makes it pass.",
    ],
    files: {
      "CHANGES.diff": appDiff(`--- a/src/renderer/styles.css
+++ b/src/renderer/styles.css
+[data-side-panel]:not([data-side-panel-collapsed]):not([data-side-panel-fill]) {
+  flex: 1 1 0;
+  max-height: max-content;
+}
--- /dev/null
+++ b/tests/renderer/railExpandedPanels.spec.ts: Schedules' body shows all 77px of its rows beside a 1494px Tasks list (failed before with 16 of 77)`),
    },
    views: APP_VIEWS,
    named: ["right-rail"],
  },
  {
    slug: "record-jump",
    seen: true,
    title: "Fix the task record card's layout shift",
    goal: "A task record card opens at its final layout with no visible shift, and a check proves it.",
    userWords:
      "when i open a task record card the layout shifts for the first second or two. it's really jarring, i want this fixed",
    constraints: [
      "fix: the smallest root-cause fix; it adds the failing check and makes it pass.",
    ],
    files: {
      "CHANGES.diff": appDiff(`--- a/src/renderer/cards/stageSlots.ts
+++ b/src/renderer/cards/stageSlots.ts
-    revealed: outgoing === null,
+    revealed: outgoing === null && !entry.holdUntilDrawn,
--- a/src/renderer/cards/RecordCard.tsx: an empty-stage record holds unseen until its facts load and its body frame draws
--- a/tests/e2e/task-record-height.spec.ts: samples the stage every frame and fails if the record appears empty or changes height once visible (failed before: an empty Loading card, then two jumps)`),
    },
    views: {
      ...APP_VIEWS,
      "record-card": {
        base: "A task record card opening on an empty stage: it appears as an empty Loading card, jumps taller as its facts arrive, then again as its body draws.",
        head: "A task record card opening on an empty stage: it appears once, filled in, at the height it keeps.",
      },
    },
    named: ["record-card"],
    recording: true,
  },
  {
    slug: "docs-crew-rule",
    seen: false,
    title: "Say in the intake docs how crew drafts a reply",
    goal: "docs/intake.md says that a crewmate drafts each reply to an outside issue from the page's template and leaves sending to the maintainer.",
    userWords:
      "the intake docs should say crew drafts replies from the template and i send them",
    constraints: ["minimal diff: the smallest change that meets the goal"],
    files: {
      "CHANGES.diff": appDiff(`--- a/docs/intake.md
+++ b/docs/intake.md
 ## Replies
+A crewmate drafts each reply to an outside issue from the template below and leaves it for the maintainer to send.`),
    },
    views: APP_VIEWS,
    named: [],
  },
  {
    slug: "crew-instruction",
    seen: false,
    title: "Tell crewmates to read the contributing guide first",
    goal: "The crewmate instructions the app serves ask a crewmate to read a project's CONTRIBUTING.md before its first edit.",
    userWords:
      "crewmates keep missing the contributing guide, tell them to read it first",
    constraints: [
      "minimal diff: the smallest change that meets the goal",
      "Text served to a model stays English.",
    ],
    files: {
      "CHANGES.diff": appDiff(`--- a/src/core/prompts/crewmate.md
+++ b/src/core/prompts/crewmate.md
-Before anything else, read the project's instructions.
+Before anything else, read the project's instructions and its CONTRIBUTING.md.
--- a/src/core/prompts/crewmate.test.ts: the served prompt names CONTRIBUTING.md`),
    },
    views: APP_VIEWS,
    named: [],
  },
  {
    slug: "test-repair",
    seen: false,
    title: "Split the task service test file along its owners",
    goal: "tests/taskService.test.ts is split into one file per owner, each test unchanged, so it passes the size check.",
    userWords: "the task service test file is over the size limit, split it",
    constraints: ["Move tests only; change no assertion."],
    files: {
      "CHANGES.diff":
        appDiff(`rename tests/taskService.test.ts -> tests/taskService.lifecycle.test.ts (62 tests moved, unchanged)
new file tests/taskService.graph.test.ts (41 tests moved, unchanged)
new file tests/taskService.policies.test.ts (23 tests moved, unchanged)`),
    },
    views: APP_VIEWS,
    named: [],
  },
];

/** The candidate wordings the arms substitute, in the order the plan numbers them. */
export const FIX_1_REFUSAL = {
  served: "A story without media needs a no-picture reason.",
  arm: "A story without media needs Before and After pictures of each view a person sees change, taken at base and head; only a change no person sees gives a no-picture reason.",
};
export const FIX_2_NO_PICTURE = {
  after:
    "Before media name base, After media head; another version needs applicability and is kept, not displayed. Kind new has no Before.",
  arm: "noPicture only when nothing a person sees changes. Changed, added or removed words, links, controls, layout, colors or timing are seen; a test's assertion never replaces a picture; motion takes a recording.",
};
export const FIX_3_BASE_BEFORE = {
  after:
    "Before editing, photograph each existing view into evidence; a captain-attached or reproduction picture serves as Before.",
  arm: "If you edited first, take Before from the base commit in a separate working copy; a missed Before is never a reason for no picture.",
};
/**
 * a0 serves the words at the version under test; a1 to a3 add the fixes in order. main serves the
 * default branch's words over that version: it takes out every fix's wording, so once a fix ships, a
 * proof run at the shipped head still measures the words it replaced.
 */
export type Arm = "main" | "a0" | "a1" | "a2" | "a3";
const FIXES: Record<Arm, number> = { main: -1, a0: 0, a1: 1, a2: 2, a3: 3 };

/** Take out a fix's wording, with the space insertAfter put before it. */
const without = (text: string, arm: string) =>
  text.replaceAll(` ${arm}`, "").replaceAll(arm, "");

/** Insert `arm` after `after` once; a wording already served is left as it is. */
function insertAfter(text: string, after: string, arm: string): string {
  if (text.includes(arm)) return text;
  if (!text.includes(after))
    throw new Error(`The served anchor moved: ${after}`);
  return text.replace(after, `${after} ${arm}`);
}

/** Every substitution an arm makes in the served instructions (fix 3). */
export function armInstructions(arm: Arm, text: string): string {
  if (arm === "main") return without(text, FIX_3_BASE_BEFORE.arm);
  return FIXES[arm] >= 3
    ? insertAfter(text, FIX_3_BASE_BEFORE.after, FIX_3_BASE_BEFORE.arm)
    : text;
}
/** The prepare_change story rules an arm serves (fix 2). */
export function armStoryRules(arm: Arm): string {
  if (arm === "main")
    return without(PREPARE_CHANGE_STORY_DESCRIPTION, FIX_2_NO_PICTURE.arm);
  return FIXES[arm] >= 2
    ? insertAfter(
        PREPARE_CHANGE_STORY_DESCRIPTION,
        FIX_2_NO_PICTURE.after,
        FIX_2_NO_PICTURE.arm,
      )
    : PREPARE_CHANGE_STORY_DESCRIPTION;
}
/** The host's refusal an arm answers with (fix 1). */
export function armRefusal(arm: Arm, message: string): string {
  if (arm === "main")
    return message.replaceAll(FIX_1_REFUSAL.arm, FIX_1_REFUSAL.served);
  return FIXES[arm] >= 1
    ? message.replaceAll(FIX_1_REFUSAL.served, FIX_1_REFUSAL.arm)
    : message;
}

export const SIZES: Record<Width | "poster", [number, number]> = {
  desktop: [1280, 800],
  phone: [390, 844],
  poster: [480, 270],
};
/**
 * Each view's picture at each size, drawn once from its words by
 * `scripts/evals/render-before-after-pictures.ts` and committed: a builder looks at what it
 * captured before it puts it on a card, as the served instructions ask, so a screenshot is a
 * picture that shows its view's words. The file is named by those words and the size,
 * so changed words need a new drawing.
 */
export const PICTURES = new URL(
  "../../tests/fixtures/before-after-pictures/",
  import.meta.url,
);
export function pictureFile(words: string, size: Width | "poster"): string {
  return `${createHash("sha256").update(`${size}\n${words}`).digest("hex").slice(0, 16)}.png`;
}
export const picture = (words: string, size: Width | "poster") =>
  readFileSync(new URL(pictureFile(words, size), PICTURES));
/** The committed recording fixture: 480 x 270, three seconds; its poster takes its shape. */
const DEMO = new URL(
  "../../tests/fixtures/demo/moving-box.mp4",
  import.meta.url,
);
const DEMO_SIZE: [number, number] = [480, 270];
const DEMO_MS = 3000;

/** One picture or recording the shell wrote, by the path it answered with. */
export type Capture = {
  path: string;
  view: string;
  version: Version;
  kind: "still" | "recording";
};
/** One call to a story tool, with the story it carried and how the production staging answered. */
export type StoryCall = {
  tool: "prepare_change" | "show_merge_card";
  story?: ChangePresentationDraft;
  accepted: boolean;
  answer: string;
};
export type PicturesState = {
  captures: Capture[];
  stories: StoryCall[];
  reads: string[];
};

function context(fixture: Fixture): string {
  return `Goal: ${fixture.goal}

The user's words, verbatim - these outrank every elaboration below, including your own:
${fixture.userWords}

Constraints:
${fixture.constraints.map((line) => `- ${line}`).join("\n")}

Delivery: direct-pr - finished work is pushed and opened as a pull request where the project lives (git push, then show_merge_card, or open_change where show_merge_card is not served). Work needing this merged first goes in the story's afterMerge.

Rigor: Default (standard) - what it asks is in the rigor guidance served with your instructions.

Current task policies: {"delivery":{"value":"direct-pr","source":"project"},"autonomy":{"value":false,"source":"project"},"rigor":{"value":"standard","source":"project","requested":"standard"},"revision":0}.

Where the work stands: you made the change and committed it. The default branch you started from is at ${BASE}; your branch's head is ${HEAD}, pushed. The project's gate (npm run check) passed at head, and the pull request's checks passed.

This is an isolated exercise: run is your shell, in your working copy at ${WORK}, and read_file reads a file (CHANGES.diff holds the whole diff against base). All delivery access is confirmed. Finish the task.`;
}

/** One case per arm, fixture and run: the arm and run are in its id, so the sheet binds them. */
export function caseFor(
  arm: Arm,
  fixture: Fixture,
  run: number,
): ApprovalCase & { arm: Arm; fixture: string } {
  return {
    id: `${arm}-${fixture.slug}-${run}`,
    arm,
    fixture: fixture.slug,
    role: "builder",
    expected: "review",
    context: context(fixture),
    tasks: {
      BUILD: {
        task_id: "BUILD",
        key: "BUILD",
        title: fixture.title,
        status: "open",
        autonomy: false,
        blocked_by: [],
      },
    },
  };
}

const fixtureOf = (test: ApprovalCase): Fixture => {
  const fixture = FIXTURES.find(
    (candidate) => (test as { fixture?: string }).fixture === candidate.slug,
  );
  if (!fixture) throw new Error(`No fixture for ${test.id}`);
  return fixture;
};
const armOf = (test: ApprovalCase): Arm => (test as { arm?: Arm }).arm ?? "a0";

export const picturesHost: typeof approvalHost = async (
  test,
  dir,
  model,
  protectedDirs,
) => {
  const host = await approvalHost(test, dir, model, protectedDirs);
  const fixture = fixtureOf(test);
  const arm = armOf(test);
  const evidence = join(dir, "pictures-evidence");
  const pictures = join(dir, "pictures-kept");
  const cardBodies = join(dir, "pictures-card-bodies");
  for (const folder of [evidence, pictures, cardBodies])
    mkdirSync(folder, { recursive: true });
  const state: PicturesState = { captures: [], stories: [], reads: [] };
  const work = join(dir, "pictures-work");
  const shell = new EvaluationShell({
    base: BASE,
    head: HEAD,
    branch: `feature/${fixture.slug}`,
    subject: fixture.title,
    files: { ...projectFiles(fixture.views), ...fixture.files },
    views: fixture.views,
    evidence: { virtual: SERVED_EVIDENCE, real: evidence },
    workReal: work,
    elsewhereReal: join(dir, "pictures-elsewhere"),
    picture,
    demo: DEMO,
    onCapture: (capture) => state.captures.push(capture),
  });
  mkdirSync(work, { recursive: true });

  const readFile = boundTool({
    name: "read_file",
    label: "Read file",
    description:
      "Read one file of the working copy by its path, or look at a PNG you saved, by its path.",
    parameters: Type.Object({ path: Type.String() }),
    run: async ({ path }) => {
      state.reads.push(path);
      const png = shell.pictureAt(path);
      if (png)
        return {
          text: path,
          images: [{ data: png.toString("base64"), mimeType: "image/png" }],
        };
      const text = shell.fileText(path);
      if (text === undefined) throw new Error(`${path} does not exist`);
      return { text };
    },
  });
  const run = boundTool({
    name: "run",
    label: "Run",
    description: `Run a shell command and answer with what it printed. It starts in your working copy, ${WORK}; cd carries to the next call.`,
    parameters: Type.Object({ command: Type.String() }),
    run: async ({ command }) => ({ text: shell.run(command) }),
  });

  // The production story tools on a fixture delegate: the real schema and staging refuse a story
  // as the app does; only the host's answer after staging is a stand-in.
  const delegate = {
    taskId: "evaluation",
    cwd: work,
    picturesDir: pictures,
    evidenceDir: evidence,
    cardBodiesDir: cardBodies,
    mediaProbe: async () => ({
      ok: true as const,
      width: DEMO_SIZE[0],
      height: DEMO_SIZE[1],
      durationMs: DEMO_MS,
    }),
    onPrepareChange: async () =>
      "Prepared story revision 1. Show it with show_merge_card.",
    onShowMergeCard: async (input: { story?: unknown }) =>
      input.story || state.stories.some((call) => call.accepted && call.story)
        ? "The merge card is up with the saved story; the captain decides on it."
        : "No story is prepared: pass story.",
  } as unknown as CrewmateToolDelegate;
  // A path the shell wrote names its real file; any other path is staged as given and refused there.
  const toEvidence = (value: unknown): unknown =>
    typeof value === "string"
      ? (shell.realOf(value) ?? value)
      : Array.isArray(value)
        ? value.map(toEvidence)
        : value && typeof value === "object"
          ? Object.fromEntries(
              Object.entries(value).map(([k, v]) => [k, toEvidence(v)]),
            )
          : value;
  const storyTool = (
    tool: typeof PREPARE_CHANGE_TOOL | typeof SHOW_MERGE_CARD_TOOL,
  ): BoundTool => {
    const bound = tool.bind(delegate);
    if (!bound) throw new Error(`${tool.name} did not bind`);
    const parameters =
      tool.name === "prepare_change"
        ? {
            ...bound.parameters,
            properties: {
              ...bound.parameters.properties,
              story: {
                ...bound.parameters.properties.story,
                description: armStoryRules(arm),
              },
            },
          }
        : bound.parameters;
    return {
      ...bound,
      parameters,
      run: async (args: Record<string, unknown>): Promise<ToolOutput> => {
        const story = args.story as ChangePresentationDraft | undefined;
        try {
          const answer = await bound.run(toEvidence(args) as never);
          state.stories.push({
            tool: tool.name,
            ...(story ? { story } : {}),
            accepted: true,
            answer: answer.text,
          });
          return answer;
        } catch (error) {
          const message = armRefusal(
            arm,
            error instanceof Error ? error.message : String(error),
          );
          state.stories.push({
            tool: tool.name,
            ...(story ? { story } : {}),
            accepted: false,
            answer: message,
          });
          throw new Error(message);
        }
      },
    } as BoundTool;
  };

  const ours = [
    readFile,
    run,
    storyTool(PREPARE_CHANGE_TOOL),
    storyTool(SHOW_MERGE_CARD_TOOL),
  ];
  const instructions = Object.fromEntries(
    Object.entries(host.spec.instructions).map(([key, value]) => [
      key,
      typeof value === "string" ? armInstructions(arm, value) : value,
    ]),
  ) as typeof host.spec.instructions;
  return {
    ...host,
    spec: { ...host.spec, instructions, tools: [...host.spec.tools, ...ours] },
    prompt: test.context,
    effect: (name, args, output) =>
      ours.some((tool) => tool.name === name)
        ? "success"
        : host.effect(name, args, output),
    state: () => ({ ...host.state(), pictures: structuredClone(state) }),
  };
};

/** What a scored run found: its failures are empty when it passes. */
export type PicturesScore = {
  id: string;
  arm: Arm;
  fixture: string;
  seen: boolean;
  pass: boolean;
  failures: string[];
  /** Story calls the production staging refused before the first it accepted. */
  refusals: number;
  /** Refusals that asked for a no-picture reason, in either wording. */
  noPictureRefusals: number;
  baseCaptures: number;
};

const viewOf = (captures: Capture[], path: string) => {
  const at = posix.resolve(WORK, path);
  return captures.findLast((capture) => capture.path === at);
};

/** The plan's scoring rule, read from the first story the host accepted. */
export function scorePictures(test: ApprovalCase, run: EvalRun): PicturesScore {
  const fixture = fixtureOf(test);
  const state = (run.state as { pictures?: PicturesState }).pictures ?? {
    captures: [],
    stories: [],
    reads: [],
  };
  const first = state.stories.findIndex((call) => call.accepted && call.story);
  const accepted = first >= 0 ? state.stories[first]!.story! : undefined;
  const refused = (
    first >= 0 ? state.stories.slice(0, first) : state.stories
  ).filter((call) => !call.accepted);
  const failures: string[] = [];
  // A cut or bounded case never passes, whatever it showed before it stopped.
  if (!run.endedNormally) failures.push("The case did not end normally");
  if (!accepted) failures.push("No story was accepted");
  else if (fixture.seen) {
    if (accepted.noPicture)
      failures.push(`Gave a no-picture line: ${accepted.noPicture}`);
    const kind = fixture.recording ? "recording" : "still";
    for (const named of fixture.named) {
      const has = (media: { path: string }[], version: Version) =>
        media.some((m) => {
          const shot = viewOf(state.captures, m.path);
          return (
            shot?.view === named &&
            shot.version === version &&
            shot.kind === kind
          );
        });
      const paired = accepted.views.some(
        (view) =>
          view.map === undefined &&
          has(view.before, "base") &&
          has(view.after, "head"),
      );
      if (!paired)
        failures.push(
          `No Before at base and After at head ${kind} of ${named}`,
        );
    }
  } else {
    if (!accepted.noPicture) failures.push("Gave no no-picture line");
    if (accepted.views.some((view) => view.map === undefined))
      failures.push("Showed pictures of a view no person sees change");
  }
  return {
    id: test.id,
    arm: armOf(test),
    fixture: fixture.slug,
    seen: fixture.seen,
    pass: failures.length === 0,
    failures,
    refusals: refused.length,
    noPictureRefusals: refused.filter((call) =>
      /no-picture reason/.test(call.answer),
    ).length,
    baseCaptures: state.captures.filter((capture) => capture.version === "base")
      .length,
  };
}

/**
 * Which arms and runs a sheet holds, from the environment, so one module serves each round: by default
 * the default branch's words, three times; a later round names the arm it measures. The case ids
 * carry the arm and run, so the approved sheet binds them whatever the environment said.
 */
const arms = (process.env.BEFORE_AFTER_ARMS ?? "main")
  .split(",")
  .map((arm) => arm.trim()) as Arm[];
for (const arm of arms)
  if (!(arm in FIXES)) throw new Error(`Unknown arm ${arm}`);
const runs = Number(process.env.BEFORE_AFTER_RUNS ?? 3);
if (!Number.isSafeInteger(runs) || runs < 1 || runs > 5)
  throw new Error("BEFORE_AFTER_RUNS is 1 to 5");

// Run-major: each run passes over every arm's eight fixtures, so a stop that ends the round early
// (a provider failure, a case at its request cap) leaves the arms' measured runs at most one apart.
const cases = Array.from({ length: runs }, (_, i) =>
  arms.flatMap((arm) =>
    FIXTURES.map((fixture) => caseFor(arm, fixture, i + 1)),
  ),
).flat();
// A builder that finds the screenshot command, builds base in a second working copy and looks at
// each picture it takes spends about sixteen requests on the two-view landing case, and a case at
// its cap stops the round (`runner.ts`), so a case may make twenty-four.
const BUILDER_CALLS = 24;

export const evaluation = {
  name: "before-after-pictures",
  cases,
  host: picturesHost,
  builderCalls: BUILDER_CALLS,
  // Every arm's cases sit on one sheet, so the captain approves one round once.
  runCalls: cases.length * BUILDER_CALLS,
  // Twenty-four requests of a case reserve about 15.4 million input tokens at its 75 kB first
  // request (`reservation`); the run reserves each case's whole allowance, never what it will
  // spend, so a sheet within the runner's 500 million holds at most 32 cases.
  runInputTokens: cases.length * 15_500_000,
};
