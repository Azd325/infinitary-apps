/**
 * INF-9547's approved plan (question 1: wake), checked across every kind of
 * card button: "Words typed beside any card button reach exactly one reader,
 * once: the card's author when it hears the choice, otherwise the first
 * mate." A bounded check: each card kind below, by its author and its
 * button's effect, is pressed with each shape of field - the words alone,
 * and the words beside a note, a file, a picture or all three - on a real
 * CrewSupervisor through the crew harness, and the case counts every turn
 * the crewmate and the first mate were handed that holds the words. Who
 * should hear is typed per kind from the plan, never read from the code.
 */
import type { CardNote } from "@shared/cardNotes";
import { type Card, type CardAction, withAnythingElse } from "@shared/cards";
import type { TaskBrowserFact } from "@shared/taskBrowser";
import { describe, expect, it, vi } from "vitest";
import {
  completionBody,
  fakeCrewmate,
  fakeCrewTimersEachTest,
  intentOf,
  SETTLE_DISCARD,
  SETTLE_MERGE,
  setup,
  tick,
} from "../../../tests/helpers/crewHarness";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { initAttachmentsDir } from "../attachments";
import { initOverflowDir } from "../overflow";
import { BROWSER_SIGN_IN_STEP, EMIT_CARD_TOOL } from "../pi/cardTool";
import { bindTool } from "../session/tools";
import type { CrewmateSpec } from "./crewSession";

fakeCrewTimersEachTest();

// The smallest real PNG: one transparent pixel.
const PIXEL =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HJ3AAAAAC0lEQVR42mNkAAIAAAoAAv/lxKUAAAAASUVORK5CYII=";

const NOTE: CardNote = {
  start: 0,
  key: "p:0",
  kind: "paragraph",
  excerpt: "Keep the current layout",
  comment: "Use the wider column here",
  line: 1,
};

/** What the card's field sends beside the words, as a press carries it. */
const FIELDS = {
  "words alone": {},
  "words and a note": { notes: [NOTE] },
  "words and a file": { files: [{ name: "crash.log", text: "panic: closed early" }] },
  "words and a picture": { images: [{ mimeType: "image/png", data: PIXEL, name: "screen.png" }] },
  "words, a note, a file and a picture": {
    notes: [NOTE],
    files: [{ name: "crash.log", text: "panic: closed early" }],
    images: [{ mimeType: "image/png", data: PIXEL, name: "screen.png" }],
  },
} as const;

type Reader = "crewmate" | "firstmate";

/** A crewmate's task, its session waiting, with the stand-ins a merge and a browser read. */
async function crewTask(title: string, browserGone = false) {
  initAttachmentsDir(scratchDir("words-reader-attachments-"));
  initOverflowDir(scratchDir("words-reader-overflow-"));
  const crewmate = fakeCrewmate();
  const stopped: TaskBrowserFact = {
    state: "stopped",
    site: "aurora.example",
    url: "http://aurora.example/signin",
    stopped: "crewmate",
    at: Date.now(),
    session: "run-1",
    generation: 2,
  };
  const open: TaskBrowserFact = {
    state: "open",
    site: "aurora.example",
    url: "http://aurora.example/signin",
    title: "Sign in",
    session: "run-1",
    generation: 2,
  };
  const shown: { fact: TaskBrowserFact } = { fact: open };
  const browsers = {
    forTask: () => ({}),
    fact: () => shown.fact,
    withCaptain: () => false,
    requestHelp: vi.fn(async () => ({
      ok: true as const,
      handle: { session: "run-1", generation: 2 },
    })),
    takeControl: vi.fn(async () => ({
      ok: false as const,
      text: "This browser stopped before you had control.",
    })),
    savedSignInFor: vi.fn(() => undefined),
    markSavedSignInFailed: vi.fn(() => false),
    grantSavedSignIn: vi.fn(async () => ({ ok: true as const })),
  };
  const h = setup(crewmate, browserGone ? { browsers: browsers as never } : {});
  (h.workspace.taskWorkStatus as ReturnType<typeof vi.fn>).mockResolvedValue({
    dirty: false,
    unlandedCommits: 1,
  });
  const { taskId } = await h.supervisor.intake.commission({
    title,
    intent: intentOf(title.toLowerCase()),
    shape: { rigor_ask: "quick" },
  });
  await tick();
  vi.spyOn(h.supervisor.facts, "taskAutonomy").mockReturnValue(false);
  const emitCard = bindTool(EMIT_CARD_TOOL, h.specs.at(-1) as CrewmateSpec);
  const endTurn = async () => {
    crewmate.emit({ type: "turn_end", taskId });
    crewmate.finishPrompt();
    await tick();
  };
  const open_ = () => h.cardStore.listOpen().find((card) => card.taskId === taskId) as Card;
  /** The task's browser stops after its request card went up, before the press. */
  const stopBrowser = () => {
    shown.fact = stopped;
  };
  return { ...h, crewmate, taskId, emitCard, endTurn, openCard: open_, stopBrowser };
}

type Built = Awaited<ReturnType<typeof crewTask>> & { cardId: string; actionId: string };

const ASK = [
  { id: "two", label: "Two columns", default: true },
  { id: "keep", label: "Keep it" },
] satisfies CardAction[];

/**
 * Every card kind the emit boundary and the host make, by author and the
 * pressed button's effect, with who hears its choice by the plan's words.
 */
const KINDS: { name: string; reader: Reader; build: () => Promise<Built> }[] = [
  {
    name: "a crewmate's choice with no effect",
    reader: "crewmate",
    build: async () => {
      const h = await crewTask("Redesign the settings page");
      await h.emitCard.run({ title: "Which layout", body: "<p>Pick one.</p>", actions: ASK });
      await h.endTurn();
      return { ...h, cardId: h.openCard().id, actionId: "two" };
    },
  },
  {
    name: "a crewmate merge card's Merge",
    reader: "firstmate",
    build: async () => {
      const h = await crewTask("Ship the settings page");
      h.specs[0]?.onCard?.({
        requiredActions: [],
        title: "The settings page is ready to merge",
        body: completionBody("<p>The settings page uses two columns.</p>"),
        actions: [
          { id: "land", label: "Merge", default: true, effect: SETTLE_MERGE },
          { id: "discard", label: "Discard", danger: true, effect: SETTLE_DISCARD },
        ],
      });
      await h.endTurn();
      return { ...h, cardId: h.openCard().id, actionId: "merge" };
    },
  },
  {
    name: "a crewmate merge card's Discard",
    reader: "firstmate",
    build: async () => {
      const h = await crewTask("Ship the settings page");
      h.specs[0]?.onCard?.({
        requiredActions: [],
        title: "The settings page is ready to merge",
        body: completionBody("<p>The settings page uses two columns.</p>"),
        actions: [
          { id: "land", label: "Merge", default: true, effect: SETTLE_MERGE },
          { id: "discard", label: "Discard", danger: true, effect: SETTLE_DISCARD },
        ],
      });
      await h.endTurn();
      return { ...h, cardId: h.openCard().id, actionId: "discard" };
    },
  },
  {
    name: "a crewmate's button that opens Settings",
    reader: "firstmate",
    build: async () => {
      const h = await crewTask("Sign in to the forge");
      await h.emitCard.run({
        title: "Sign in to the forge in Settings",
        body: "<p>The forge needs your sign-in.</p>",
        actions: [
          {
            id: "open",
            label: "Open Settings",
            default: true,
            effect: { kind: "open", target: "settings" },
          },
          { id: "later", label: "Later" },
        ],
      });
      await h.endTurn();
      return { ...h, cardId: h.openCard().id, actionId: "open" };
    },
  },
  {
    name: "a crewmate's open-browser button whose browser is gone",
    reader: "crewmate",
    build: async () => {
      const h = await crewTask("Help me book a flight to Lisbon", true);
      await h.emitCard.run({
        title: "Sign in to aurora.example to continue the booking",
        body: "<p>Aurora needs your account to hold the fare, so I paused the browser on its sign-in page.</p>",
        browser_handoff: {
          site: "aurora.example",
          reason: "Aurora needs your account to hold the fare",
          after: "fill in the passenger details",
        },
        actions: [
          { id: "leave", label: "Leave waiting" },
          {
            id: "sign-in",
            label: BROWSER_SIGN_IN_STEP,
            default: true,
            effect: { kind: "open", target: "browser" },
          },
        ],
      });
      await h.endTurn();
      h.stopBrowser();
      return { ...h, cardId: h.openCard().id, actionId: "sign-in" };
    },
  },
  {
    name: "the first mate's choice with no effect",
    reader: "firstmate",
    build: async () => {
      const h = await crewTask("Redesign the settings page");
      const cardId = h.supervisor.cards.addFirstmateCard({
        id: "fm-layout",
        title: "Pick the settings layout",
        body: "<p>Pick one.</p>",
        actions: ASK,
      });
      h.supervisor.cards.closeOut({ kind: "firstmate" }, "turn-end");
      return { ...h, cardId, actionId: "two" };
    },
  },
  {
    name: "the first mate's button that opens Settings",
    reader: "firstmate",
    build: async () => {
      const h = await crewTask("Redesign the settings page");
      const cardId = h.supervisor.cards.addFirstmateCard({
        id: "fm-settings",
        title: "Open Settings to sign in again",
        body: "<p>Your sign-in ended.</p>",
        actions: [
          {
            id: "open",
            label: "Open Settings",
            default: true,
            effect: { kind: "open", target: "settings" },
          },
          { id: "later", label: "Later" },
        ],
      });
      h.supervisor.cards.closeOut({ kind: "firstmate" }, "turn-end");
      return { ...h, cardId, actionId: "open" };
    },
  },
  {
    name: "an app card's own button that nobody answers",
    reader: "firstmate",
    build: async () => {
      const h = await crewTask("Redesign the settings page");
      h.supervisor.hostOps.setPluginConsent({ add: vi.fn(), decline: vi.fn() } as never);
      h.supervisor.cards.hostCards.raiseHostCard({
        id: "card-plugin-weather",
        title: "Add the weather plugin?",
        meta: "the app",
        body: "<p>It asks to read your tasks.</p>",
        actions: [
          {
            id: "decline",
            label: "Not now",
            effect: { kind: "host", op: "decline-plugin", arg: "weather" },
          },
        ],
      });
      return { ...h, cardId: "card-plugin-weather", actionId: "decline" };
    },
  },
  {
    name: "an app card the first mate answers, its plain choice",
    reader: "firstmate",
    build: async () => {
      const h = await crewTask("Redesign the settings page");
      h.supervisor.cards.hostCards.raiseHostCard({
        id: "card-app-firstmate",
        title: "Your first mate paused",
        meta: "the app",
        body: "<p>Pick one.</p>",
        answeredBy: "firstmate",
        actions: ASK,
      });
      return { ...h, cardId: "card-app-firstmate", actionId: "two" };
    },
  },
  {
    name: "an app card for a crewmate's ask, its plain choice",
    reader: "crewmate",
    build: async () => {
      const h = await crewTask("Wire up the checkout");
      h.supervisor.cards.hostCards.raiseHostCard({
        id: "card-app-asker",
        taskId: h.taskId,
        title: "Keep the Stripe test key",
        meta: "the app",
        body: "<p>Pick one.</p>",
        answeredBy: "crewmate",
        actions: ASK,
      });
      return { ...h, cardId: "card-app-asker", actionId: "two" };
    },
  },
  {
    name: "an app card for a crewmate's ask, its own button",
    reader: "crewmate",
    build: async () => {
      const h = await crewTask("Wire up the checkout");
      h.supervisor.hostOps.setPluginConsent({ add: vi.fn(), decline: vi.fn() } as never);
      h.supervisor.cards.hostCards.raiseHostCard({
        id: "card-app-asker-op",
        taskId: h.taskId,
        title: "Add the weather plugin for this task?",
        meta: "the app",
        body: "<p>It asks to read your tasks.</p>",
        answeredBy: "crewmate",
        actions: [
          {
            id: "decline",
            label: "Not now",
            effect: { kind: "host", op: "decline-plugin", arg: "weather" },
          },
        ],
      });
      return { ...h, cardId: "card-app-asker-op", actionId: "decline" };
    },
  },
  {
    name: "an app card nobody reads, its plain choice",
    reader: "firstmate",
    build: async () => {
      const h = await crewTask("Redesign the settings page");
      h.supervisor.cards.hostCards.raiseHostCard({
        id: "card-app-nobody",
        title: "A new version is ready",
        meta: "the app",
        body: "<p>Pick one.</p>",
        actions: ASK,
      });
      return { ...h, cardId: "card-app-nobody", actionId: "two" };
    },
  },
];

const CASES = KINDS.flatMap((kind) =>
  Object.entries(FIELDS).map(([field, carried]) => ({ kind, field, carried })),
);

describe("words typed beside any card button reach exactly one reader, once", () => {
  it.each(CASES)("$kind.name, with $field", async ({ kind, field, carried }) => {
    const h = await kind.build();
    const words = `Words for ${kind.name} with ${field}`;
    const before = { ops: h.ops.length, steers: h.crewmate.steer.mock.calls.length };
    const prompts = h.crewmate.promptCalls.length;
    h.supervisor.cardActions.act(h.cardId, h.actionId, "chrome", {
      answers: withAnythingElse([], words),
      ...carried,
    });
    await tick();
    await tick();
    const heard = {
      firstmate: h.ops.slice(before.ops).filter((line) => line.includes(words)).length,
      crewmate: [
        ...h.crewmate.steer.mock.calls.slice(before.steers).map((call) => String(call[0])),
        ...h.crewmate.promptCalls.slice(prompts),
      ].filter((text) => text.includes(words)).length,
    };
    expect(heard).toEqual({
      firstmate: kind.reader === "firstmate" ? 1 : 0,
      crewmate: kind.reader === "crewmate" ? 1 : 0,
    });
  });
});
