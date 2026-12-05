/**
 * Starts a spent allowance stopped (INF-8950 finding 2, docs/routing.md "A
 * start a spent allowance stops"): one card and one first mate wake per
 * computer and level whatever number of tasks it stops, and the captain's
 * answer on that card holding for later starts until the allowance resets.
 * Each case drives a real CrewSupervisor and a real Router through the crew
 * harness and reads the cards, the wakes and the sessions it opened.
 */
import * as m from "@shared/i18n/messages.generated";
import type { CatalogModelView } from "@shared/quota";
import { describe, expect, it, vi } from "vitest";
import {
  fakeCrewmate,
  fakeCrewTimersEachTest,
  intentOf,
  setup,
  tick,
} from "../../../tests/helpers/crewHarness";
import type { QuotaService } from "../quota/quotaService";
import { Router } from "../routing/router";
import type { openInMemoryDatabase } from "../storage/db";
import { DecisionStore } from "../storage/decisionStore";
import { SettingsStore } from "../storage/settingsStore";
import { spentStartCard, spentStartCardId } from "./spentStarts";

fakeCrewTimersEachTest();

const opus = { provider: "anthropic-claude", id: "claude-opus-5-5" };
const haiku = { provider: "anthropic-claude", id: "claude-haiku-5-5" };
const HOUR = 60 * 60 * 1000;
const CARD = spentStartCardId("local", "high");
const HEAD = "0123456789abcdef0123456789abcdef01234567";

/**
 * This Mac's sign-in to Claude: Opus at high and medium with its allowance
 * spent until `resetsAtMs`, and Haiku at low with room. A high task's ladder
 * reaches medium and stops there, so no model takes it.
 */
function spentClaudeRouter(
  db: ReturnType<typeof openInMemoryDatabase>,
  reading: { resetsAtMs: number | undefined; haikuLeft?: number },
) {
  const slots: Record<string, string[]> = {
    [`${opus.provider}/${opus.id}`]: ["high", "medium"],
    [`${haiku.provider}/${haiku.id}`]: ["low"],
  };
  const slotsOf = (model: { provider: string; id: string }) =>
    slots[`${model.provider}/${model.id}`] ?? [];
  // The ranked row as the placed-work ranking leaves it, with the reading's reset.
  const catalog = [
    {
      provider: "claude",
      id: opus.id,
      label: "Claude Opus 5.5",
      effectivePercentRemaining: 0,
      get resetsAtMs() {
        return reading.resetsAtMs;
      },
    },
    {
      provider: "claude",
      id: haiku.id,
      label: "Claude Haiku 5.5",
      get effectivePercentRemaining() {
        return reading.haikuLeft ?? 64;
      },
    },
  ] as CatalogModelView[];
  return new Router({
    settings: new SettingsStore(db),
    decisions: new DecisionStore(db),
    quota: {
      latestModels: () => ({ generatedAt: "now", models: catalog }),
      latest: () => undefined,
    } as unknown as QuotaService,
    availableModels: () => [opus, haiku],
    slots: {
      routable: (available: { provider: string; id: string }[]) => ({
        models: available.flatMap((model) => slotsOf(model).map((slot) => ({ ...model, slot }))),
        note: "",
      }),
      slotsOf,
      namedSlots: (named: string) => slots[named] ?? [],
      reasoningChoice: () => undefined,
      nameOf: () => undefined,
    } as unknown as import("../routing/modelSlots").ModelSlots,
  });
}

function world(resetIn = 3 * HOUR, extras: Parameters<typeof setup>[1] = {}) {
  const resetsAt = Date.now() + resetIn;
  const reading: { resetsAtMs: number | undefined; haikuLeft?: number } = { resetsAtMs: resetsAt };
  const harness = setup(fakeCrewmate(), {
    ...extras,
    realRouter: (db) => spentClaudeRouter(db, reading),
    accountlessServes: () => false,
    accounts: {
      selectForSpawn: () => "acct_claude",
      reselectForResume: () => ({ changed: false }),
      labelOf: () => "Claude",
    },
  });
  const commission = (title: string) =>
    harness.supervisor.intake.commission({
      title,
      intent: intentOf(title.toLowerCase()),
      shape: { intelligence: "high" },
    });
  const spentWakes = () => harness.ops.filter((line) => line.includes("allowance for hard tasks"));
  const card = () => harness.cards().find((shown) => shown.id === CARD);
  return { ...harness, resetsAt, reading, commission, spentWakes, card };
}

describe("a start a spent allowance stops", () => {
  it("raises one card and tells the first mate once, naming the cause and every task it stopped", async () => {
    const { commission, spentWakes, card, ops, sessionSpecs } = world();
    const first = await commission("Rework the sync engine");
    const second = await commission("Port the settings screen");
    await first.started;
    await second.started;
    await tick();
    expect(sessionSpecs).toHaveLength(0);
    expect(card()?.title).toBe(m.cardSpentStartTitle({ where: m.cardSpentStartHere() }));
    expect(card()?.body).toContain("Rework the sync engine");
    expect(card()?.body).toContain("Port the settings screen");
    expect(card()?.actions?.map((action) => action.label)).toEqual([
      m.cardSpentStartRun({ model: "Claude Haiku 5.5" }),
      m.cardSpentStartLeave(),
    ]);
    // Neither task is told one by one as a failed start.
    expect(ops.filter((line) => line.includes("tries it again"))).toEqual([]);
    expect(spentWakes()).toEqual([]);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(spentWakes()).toHaveLength(1);
    expect(spentWakes()[0]).toContain("Claude Haiku 5.5");
    expect(spentWakes()[0]).toContain('"Rework the sync engine"');
    expect(spentWakes()[0]).toContain('"Port the settings screen"');
  });

  it("starts every stopped task on the captain's model and holds it for later starts until the reset", async () => {
    const { commission, supervisor, sessionSpecs, card, tasks, spentWakes } = world();
    const first = await commission("Rework the sync engine");
    await first.started;
    await tick();
    supervisor.cardActions.act(CARD, "run-0");
    await vi.waitFor(() => expect(sessionSpecs).toHaveLength(1));
    expect(sessionSpecs[0]?.model).toEqual(haiku);
    expect(tasks.get(first.taskId)?.shape?.override_model_id).toBe(`${haiku.provider}/${haiku.id}`);
    expect(card()).toBeUndefined();
    // A later start that joins the wait goes to the same model without a card.
    const later = await commission("Port the settings screen");
    await later.started;
    await vi.waitFor(() => expect(sessionSpecs).toHaveLength(2));
    expect(sessionSpecs[1]?.model).toEqual(haiku);
    expect(card()).toBeUndefined();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(spentWakes()).toEqual([]);
  });

  // INF-9185 F4: told one by one, so none waits silently, naming the captain's Leave them.
  it("tells later starts one by one after the captain chose to leave them, naming that choice", async () => {
    const { commission, supervisor, sessionSpecs, card, spentWakes } = world();
    const first = await commission("Rework the sync engine");
    await first.started;
    await tick();
    supervisor.cardActions.act(CARD, "leave");
    await tick();
    const later = await commission("Port the settings screen");
    await later.started;
    await tick();
    expect(sessionSpecs).toHaveLength(0);
    expect(card()).toBeUndefined();
    const told = spentWakes().filter((line) => line.includes('"Port the settings screen"'));
    expect(told).toHaveLength(1);
    expect(told[0]).toContain("The captain chose Leave them on the app's card");
  });

  // INF-9185 F1, the captain's pick c: a Review carefully press that finds no model asks on the card too.
  it("asks on the card when a Review carefully press finds no model, listing nothing it kept", async () => {
    const { supervisor, sessionSpecs, card, workspace, tasks } = world();
    const builder = await supervisor.intake.commission({
      title: "Fix the meter test",
      intent: intentOf("fix it"),
      shape: { intelligence: "low" },
    });
    await builder.started;
    await tick();
    vi.mocked(workspace.branchHead).mockResolvedValue(HEAD);
    // The press's own call (`reviewFromCard`): nobody waits behind it, so its record goes.
    await expect(
      supervisor.intake.commissionReview(
        { title: "Review: Fix the meter test", intent: intentOf("fix it") },
        builder.taskId,
      ),
    ).rejects.toThrow(/allowance for hard tasks is spent/);
    await tick();
    expect(tasks.list().filter((task) => task.title.startsWith("Review"))).toEqual([]);
    expect(sessionSpecs).toHaveLength(1);
    expect(card()?.body).toContain(
      "Claude has used up its allowance for hard tasks on this computer, so work could not start there.",
    );
    expect(card()?.actions?.[0]?.label).toBe(m.cardSpentStartRun({ model: "Claude Haiku 5.5" }));
  });

  // INF-9185 F1, the captain's pick c: model selection holds the answer for every start, a review press included.
  it("starts a review pressed after the captain's answer on the captain's model", async () => {
    const { supervisor, sessionSpecs, card, workspace, spentWakes } = world();
    const builder = await supervisor.intake.commission({
      title: "Fix the meter test",
      intent: intentOf("fix it"),
      shape: { intelligence: "high" },
    });
    await builder.started;
    await tick();
    supervisor.cardActions.act(CARD, "run-0");
    await vi.waitFor(() => expect(sessionSpecs).toHaveLength(1));
    vi.mocked(workspace.branchHead).mockResolvedValue(HEAD);
    // A review routes at high, the level whose allowance is spent.
    const review = await supervisor.intake.commission({
      title: "Review",
      intent: intentOf("review it"),
      shape: { review_of: builder.taskId },
    });
    await review.started;
    await vi.waitFor(() => expect(sessionSpecs).toHaveLength(2));
    expect(sessionSpecs[1]?.model).toEqual(haiku);
    expect(card()).toBeUndefined();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(spentWakes()).toEqual([]);
  });

  // INF-9185 F13: the captain's Run on ends at the reset.
  it("starts nothing on the captain's model after the reset and asks again", async () => {
    const { commission, supervisor, sessionSpecs, card, resetsAt, reading } = world();
    const first = await commission("Rework the sync engine");
    await first.started;
    await tick();
    supervisor.cardActions.act(CARD, "run-0");
    await vi.waitFor(() => expect(sessionSpecs).toHaveLength(1));
    await vi.advanceTimersByTimeAsync(resetsAt - Date.now() + 60_000);
    // Spent again by the next reading, with its next reset.
    reading.resetsAtMs = resetsAt + 5 * HOUR;
    const later = await commission("Port the settings screen");
    await later.started;
    await tick();
    expect(sessionSpecs).toHaveLength(1);
    expect(card()?.body).toContain("Port the settings screen");
  });

  // INF-9185 F2, the captain's pick b: with no reset time, the choice covers only the listed tasks.
  it("with no reading of the reset, runs only the listed tasks on the captain's model and asks again for a later one", async () => {
    const { commission, supervisor, sessionSpecs, card, reading } = world();
    reading.resetsAtMs = undefined;
    const first = await commission("Rework the sync engine");
    await first.started;
    await tick();
    expect(card()?.body).toContain(m.cardSpentStartRoomUnread({ models: "Claude Haiku 5.5" }));
    supervisor.cardActions.act(CARD, "run-0");
    await vi.waitFor(() => expect(sessionSpecs).toHaveLength(1));
    expect(sessionSpecs[0]?.model).toEqual(haiku);
    const later = await commission("Port the settings screen");
    await later.started;
    await tick();
    expect(sessionSpecs).toHaveLength(1);
    expect(card()?.body).toContain("Port the settings screen");
    expect(card()?.body).not.toContain("Rework the sync engine");
  });

  // INF-9185 F2: a note with no room and no reset reading ends its wait, so a later stop is told too.
  it("with no room and no reading of the reset, tells the first mate again about a later stop", async () => {
    const { commission, card, reading, spentWakes } = world();
    reading.resetsAtMs = undefined;
    reading.haikuLeft = 0;
    const first = await commission("Rework the sync engine");
    await first.started;
    await tick();
    expect(card()?.body).toContain(m.cardSpentStartNoRoomUnread());
    expect(card()?.actions?.map((action) => action.label)).toEqual([]);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(spentWakes()).toHaveLength(1);
    const later = await commission("Port the settings screen");
    await later.started;
    await tick();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(spentWakes()).toHaveLength(2);
    expect(spentWakes()[1]).toContain("Port the settings screen");
  });

  // INF-9185 F5: a monthly allowance resets past setTimeout's longest delay.
  it("keeps the card up until a reset forty days away", async () => {
    const { commission, card } = world(40 * 24 * HOUR);
    const first = await commission("Rework the sync engine");
    await first.started;
    await tick();
    await vi.advanceTimersByTimeAsync(30 * 24 * HOUR);
    expect(card()).toBeDefined();
    await vi.advanceTimersByTimeAsync(10 * 24 * HOUR);
    await tick();
    expect(card()).toBeUndefined();
  });

  // INF-9185 F3: a restart forgets the answer, so a card it left would have buttons that do nothing.
  // F14: its reason names the restart, since the allowance is usually still spent.
  it("withdraws a card a previous run left when the app starts, saying the app restarted", async () => {
    const { card, cardStore } = world(3 * HOUR, {
      savedCards: [
        {
          id: CARD,
          author: "host",
          title: "This computer's allowance stopped tasks",
          body: "<p>Rework the sync engine</p>",
          meta: "app",
          status: "ready",
          priority: 10,
          createdAt: Date.now(),
          actions: [],
        },
      ],
    });
    await tick();
    expect(card()).toBeUndefined();
    expect(cardStore.resolutionOf(CARD)?.action).toBe(
      "The app restarted; the next stopped start asks again",
    );
  });
});

// INF-9185 F6: a weekly reset never reads as today's.
describe("the spent-start card's reset", () => {
  it("names the weekday of a reset days away", () => {
    // Friday 4 December 2026, 9am, and the following Monday, 5pm, in this computer's time.
    const now = new Date(2026, 11, 4, 9).getTime();
    const monday = new Date(2026, 11, 7, 17).getTime();
    const card = spentStartCard(
      {
        deviceId: "local",
        who: "This computer",
        where: "This computer",
        bucket: "high",
        spent: { providers: ["anthropic-claude"], resetsAt: monday, room: [] },
      },
      ["Rework the sync engine"],
      now,
    );
    expect(card.body).toContain("Mon");
    expect(card.body).toContain("5:00");
  });

  it("takes the card down at the reset and tells the first mate the tasks still waiting", async () => {
    const { commission, card, spentWakes, resetsAt } = world();
    const first = await commission("Rework the sync engine");
    await first.started;
    await tick();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(spentWakes()).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(resetsAt - Date.now());
    await tick();
    expect(card()).toBeUndefined();
    expect(spentWakes()).toHaveLength(2);
    expect(spentWakes()[1]).toContain("reset");
    expect(spentWakes()[1]).toContain('"Rework the sync engine"');
  });
});
