import { describe, expect, it, vi } from "vitest";
import { freshDatabase } from "../../../tests/helpers/database";
import {
  drained,
  fakeClockEachTest,
  setup,
  tick,
  toolsOf,
} from "../../../tests/helpers/firstmateHarness";
import type { CoreServices } from "../coreServices";
import { automationHistoryOf } from "../dispatcher/automationHistory";
import { FIRSTMATE_RECIPIENT, InboxStore } from "../storage/inboxStore";
import { ScheduleStore } from "../storage/scheduleStore";
import { CAPTAIN_TURN_REF, type FirstmateAgent } from "./firstmateAgent";
import { Scheduler } from "./scheduler";
import { captainTurn } from "./wakes";

vi.mock("../utilityQos", async (importOriginal) =>
  (await import("../../../tests/helpers/unclampedQos")).unclampedQos(importOriginal),
);

fakeClockEachTest();

/**
 * Issue 2424, as reproduced: History must not show one turn's closing text,
 * or a message's answer, as what every automation run found.
 */

const NINE = { kind: "daily", hour: 9, minute: 0, timeZone: "Europe/Berlin" } as const;
const QUESTION = "Is the review of the login change done?";
const ANSWER = "The review of the login change is still running; one finding is open.";
const DEPS_WORDS = "Dependency updates: I filed the lodash update.";

function app() {
  const db = freshDatabase();
  let agent: FirstmateAgent | undefined;
  let made: ReturnType<typeof setup> | undefined;
  const store = new ScheduleStore(db);
  const scheduler = new Scheduler({
    store,
    notify: (wake, origin) => agent?.notifyOp(wake, origin) ?? null,
    inbox: new InboxStore(db),
    broadcastEvent: () => {},
    startedBy: (taskId) => made?.tasks.capture.automationStart(taskId),
    cardTasks: (cardId) => {
      const card = made?.supervisor.cards.get(cardId);
      return [
        ...new Set([
          ...(card?.taskId ? [card.taskId] : []),
          ...(made?.tasks.capture.cardRelated(cardId) ?? []),
        ]),
      ];
    },
    workWords: (kind, id) =>
      kind === "task" ? made?.tasks.get(id)?.title : made?.supervisor.cards.get(id)?.title,
  });
  made = setup({ db, scheduler });
  agent = made.agent;
  const services = {
    scheduler,
    supervisor: made.supervisor,
    tasks: made.tasks,
  } as unknown as CoreServices;
  const rule = (name: string, prompt: string) => scheduler.create(NINE, prompt, true, name);
  const history = (id: string) =>
    automationHistoryOf(services, id).map((run) => ({
      delivery: run.delivery,
      found: run.found,
      tasks: run.tasks.map((task) => task.title),
      cards: run.cards.map((card) => card.title),
    }));
  const end = async (words: string) => {
    made?.session.emitTurnEnd(words);
    made?.session.resolveNextPrompt();
    await tick();
  };
  return { ...made, scheduler, rule, history, end };
}

type App = ReturnType<typeof app>;

const twoRules = (f: App) => {
  const deps = f.rule("Dependency updates", "Start one task for each outdated dependency.");
  const digest = f.rule("Morning digest", "Say what changed overnight.");
  f.scheduler.tick(Math.max(deps.nextFire, digest.nextFire) + 1);
  return { deps, digest };
};

const fileDependencyTask = (f: App, origin: string) =>
  toolsOf(f.specs).get("create_task")?.execute("file", {
    title: "Update lodash",
    goal: "lodash is on its newest version.",
    user_words: "Start one task for each outdated dependency.",
    origin,
  });

describe("issue 2424", () => {
  it("does not put a message's answer on either run when both are due", async () => {
    const f = app();
    const { deps, digest } = twoRules(f);
    await drained(f.session, 1);
    await fileDependencyTask(f, deps.id);
    f.session.emitTurnEnd(DEPS_WORDS);
    await f.agent.converse(QUESTION);
    await tick();
    await f.end(ANSWER);

    const got = { deps: f.history(deps.id), digest: f.history(digest.id) };
    expect(got.deps[0]?.tasks).toEqual(["Update lodash"]);
    expect(got.digest[0]?.tasks).toEqual([]);
    expect(got.deps[0]?.found).not.toContain(ANSWER);
    expect(got.digest[0]?.found).not.toContain(ANSWER);
    expect(got.deps[0]?.found).not.toBe(got.digest[0]?.found);
  });

  it("keeps the closing words on the one run that filed work", async () => {
    const f = app();
    const { deps, digest } = twoRules(f);
    await drained(f.session, 1);
    await fileDependencyTask(f, deps.id);
    await f.end(DEPS_WORDS);
    expect(f.history(deps.id)[0]?.found).toBe(DEPS_WORDS);
    expect(f.history(digest.id)[0]?.found).not.toContain(DEPS_WORDS);
  });

  it("does not keep a message's answer as what a lone run found", async () => {
    const f = app();
    const deps = f.rule("Dependency updates", "Start one task for each outdated dependency.");
    f.scheduler.tick(deps.nextFire + 1);
    await drained(f.session, 1);
    await fileDependencyTask(f, deps.id);
    f.session.emitTurnEnd(DEPS_WORDS);
    await f.agent.converse(QUESTION);
    await tick();
    await f.end(ANSWER);
    expect(f.history(deps.id)[0]?.found).not.toContain(ANSWER);
  });

  it("keeps the closing words when one run and no message", async () => {
    const f = app();
    const deps = f.rule("Dependency updates", "Start one task for each outdated dependency.");
    f.scheduler.tick(deps.nextFire + 1);
    await drained(f.session, 1);
    await fileDependencyTask(f, deps.id);
    await f.end(DEPS_WORDS);
    expect(f.history(deps.id)).toEqual([
      { delivery: "handled", found: DEPS_WORDS, tasks: ["Update lodash"], cards: [] },
    ]);
  });

  it("lists a card only on the run whose task it is about", async () => {
    const f = app();
    const { deps, digest } = twoRules(f);
    await drained(f.session, 1);
    await fileDependencyTask(f, deps.id);
    const filed = f.tasks.list().find((task) => task.title === "Update lodash");
    await toolsOf(f.specs)
      .get("emit_card")
      ?.execute("card", {
        title: "lodash update needs a major version",
        related: [filed?.id],
        body: "<p>The update changes one call this project uses.</p>",
      });
    await f.end(DEPS_WORDS);
    expect(f.history(deps.id)[0]?.cards).toEqual(["lodash update needs a major version"]);
    expect(f.history(digest.id)[0]?.cards).toEqual([]);
  });

  it("gives five runs five different lines, none of them the message answer", async () => {
    const f = app();
    const rules = [
      "Dependency updates",
      "Morning digest",
      "Alert review",
      "Backlog look",
      "Mail look",
    ].map((name) => f.rule(name, `Run the ${name.toLowerCase()} and say what it found.`));
    f.scheduler.tick(Math.max(...rules.map((rule) => rule.nextFire)) + 1);
    await drained(f.session, 1);
    f.session.emitTurnEnd(DEPS_WORDS);
    await f.agent.converse(QUESTION);
    await tick();
    await f.end(ANSWER);
    const lines = rules.map((rule) => f.history(rule.id)[0]?.found);
    expect(new Set(lines).size).toBe(5);
    expect(lines.join("\n")).not.toContain(ANSWER);
  });

  it("does not share the next turn's words when the message's turn was already running", async () => {
    const f = app();
    await f.agent.converse(QUESTION);
    await drained(f.session, 1);
    const { deps, digest } = twoRules(f);
    await tick();
    await f.end(ANSWER);
    await tick();
    if (f.session.prompts.length > 1) await f.end(DEPS_WORDS);
    const lines = [f.history(deps.id)[0]?.found, f.history(digest.id)[0]?.found];
    expect(lines[0]).not.toBe(lines[1]);
    expect(lines.join("\n")).not.toContain(ANSWER);
  });

  it("does not keep a parked message's answer on the runs served with it", async () => {
    const f = app();
    const ask = f.tasks.capture.openAsk({ id: "b23eddbc", text: QUESTION });
    new InboxStore(f.db).enqueue(
      FIRSTMATE_RECIPIENT,
      captainTurn(QUESTION, false, undefined, ask.id),
      CAPTAIN_TURN_REF,
      "captain",
    );
    const { deps, digest } = twoRules(f);
    await drained(f.session, 1);
    await f.end(ANSWER);
    const lines = [f.history(deps.id)[0]?.found, f.history(digest.id)[0]?.found];
    expect(lines.join("\n")).not.toContain(ANSWER);
    expect(lines[0]).not.toBe(lines[1]);
  });
});
