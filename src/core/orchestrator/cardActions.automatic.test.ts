/**
 * The app's own choice on a crewmate's decision card under the Decision
 * cards setting (docs/fleet.md, "Decision cards"). The captain's words on
 * the approved plan: "it should be a user choice per project or repo, so it
 * doesn't apply to everyone", the option is called "choose automatically",
 * and "make sure this can be overriden at task level". Each case raises a
 * card through a crewmate's turn and reads the record, the stage and what
 * the crewmate heard.
 */

import type { DecisionCards } from "@shared/decisionCards";
import * as m from "@shared/i18n/messages.generated";
import { pastCardEndingWords } from "@shared/pastCard";
import { describe, expect, it } from "vitest";
import {
  endTurn,
  fakeCrewmate,
  fakeCrewTimersEachTest,
  intentOf,
  setup,
  tick,
} from "../../../tests/helpers/crewHarness";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { EMIT_CARD_TOOL } from "../pi/cardTool";
import { bindTool } from "../session/tools";
import { seedProject } from "../workspace/seedProject";
import { automaticChoiceNoteId } from "./automaticChoice";
import type { CrewmateSpec } from "./crewSession";

fakeCrewTimersEachTest();

const PLAN_BODY = `<p>Two ways to store the meter readings.</p>
<fieldset data-inf-options-only><legend>Where readings live</legend>
<input type="radio" name="store" id="store-sqlite" value="sqlite" required data-inf-recommended><label for="store-sqlite">SQLite file</label>
<input type="radio" name="store" id="store-json" value="json" required><label for="store-json">JSON files</label>
</fieldset>`;

type Raised = {
  project: DecisionCards | undefined;
  task?: DecisionCards | null;
  body?: string;
  actions?: { id: string; label: string; default?: boolean; effect?: unknown }[];
};

async function raised(given: Raised) {
  const crewmate = fakeCrewmate();
  const h = setup(crewmate);
  seedProject(h.db, {
    id: "meter",
    name: "meter",
    path: scratchDir("infinitary-meter-"),
    origin: "https://github.com/meter-co/meter.git",
    delivery: "direct-pr",
  });
  if (given.project) h.repos.configure("meter", { decisionCards: given.project });
  const { taskId } = await h.supervisor.intake.commission({
    title: "Store the meter readings",
    intent: intentOf("store the meter readings"),
    repoId: "meter",
  });
  await tick();
  if (given.task !== undefined)
    h.tasks.updateFields(taskId, { policies: { decisionCards: given.task } }, "firstmate");
  const before = crewmate.promptCalls.length;
  await h.specs[0]?.onCard?.({
    title: "Pick the readings store",
    body: given.body ?? PLAN_BODY,
    actions: (given.actions ?? [
      { id: "build", label: "Build it", default: true },
      { id: "not-now", label: "Not now", declines: true },
    ]) as never,
  });
  await endTurn(crewmate, taskId, "The store question is up.");
  await tick();
  const card = h.supervisor.cards.snapshot().find((entry) => entry.taskId === taskId);
  const heard = crewmate.promptCalls.slice(before);
  return { ...h, crewmate, taskId, card, heard };
}

function quietNotes(h: Awaited<ReturnType<typeof raised>>) {
  return h.tasks
    .timeline(h.taskId)
    .filter((event) => event.kind === "note")
    .map((event) => event.text)
    .filter((text) => text.includes("Build it") && text.includes("Pick the readings store"));
}

describe("a crewmate's decision card under the Decision cards setting", () => {
  it("waits for the captain in a project left on Ask me, the default", async () => {
    const h = await raised({ project: undefined });
    expect(h.card?.title).toBe("Pick the readings store");
    expect(h.supervisor.cards.snapshot().map((card) => card.id)).not.toContain(
      automaticChoiceNoteId(h.card?.id ?? ""),
    );
    expect(quietNotes(h)).toEqual([]);
  });

  it("chooses the default action and the recommended answer in a project set to Choose automatically, as the app, and shows a note", async () => {
    const h = await raised({ project: "choose" });
    const shown = h.supervisor.cards.snapshot().filter((card) => card.taskId === h.taskId);
    // The decision is gone; the only card left is the app's note saying what it chose.
    expect(shown.map((card) => card.title)).toEqual([
      m.cardChosenAutomaticallyTitle({ title: "Pick the readings store" }),
    ]);
    const note = shown[0];
    expect(note?.actions).toEqual([]);
    expect(note?.body).toContain("Build it");
    expect(note?.body).toContain("Where readings live");
    expect(note?.body).toContain("SQLite file");
    const decisionId = note?.id.replace(/-chosen$/, "") ?? "";
    const past = h.supervisor.cards.past(decisionId);
    expect(past?.ending).toMatchObject({ how: "chose", by: "host", label: "Build it" });
    expect(past && pastCardEndingWords(past)).toBe(
      m.pastEndingChosenAutomatically({ label: "Build it" }),
    );
    const words = h.heard.join("\n");
    expect(words).toContain('the app chose "Build it" (build) automatically');
    expect(words).toContain("the user did not pick it");
    expect(words).toContain("sqlite");
  });

  it("chooses with no card in a project set to Choose quietly, and keeps the choice on the task", async () => {
    const h = await raised({ project: "quiet" });
    expect(h.supervisor.cards.snapshot().filter((card) => card.taskId === h.taskId)).toEqual([]);
    expect(quietNotes(h)).toEqual([
      m.taskNoteChosenQuietly({ title: "Pick the readings store", label: "Build it" }),
    ]);
    expect(h.heard.join("\n")).toContain("with no card");
  });

  it("follows the task's own setting over its project's, both ways", async () => {
    const asks = await raised({ project: "choose", task: "ask" });
    expect(asks.card?.title).toBe("Pick the readings store");
    const chooses = await raised({ project: undefined, task: "choose" });
    expect(chooses.card?.title).toBe(
      m.cardChosenAutomaticallyTitle({ title: "Pick the readings store" }),
    );
    expect(chooses.heard.join("\n")).toContain("under this task's Decision cards setting");
  });

  it("leaves a card that carries an effect for the captain", async () => {
    const h = await raised({
      project: "choose",
      body: "<p>The fix is ready.</p>",
      actions: [
        {
          id: "open",
          label: "Open settings",
          default: true,
          effect: { kind: "open", target: "settings" },
        },
        { id: "not-now", label: "Not now" },
      ],
    });
    expect(h.card?.title).toBe("Pick the readings store");
    expect(quietNotes(h)).toEqual([]);
  });

  it("leaves a card whose required question recommends nothing for the captain", async () => {
    const h = await raised({
      project: "quiet",
      body: PLAN_BODY.replace(" data-inf-recommended", ""),
    });
    expect(h.card?.title).toBe("Pick the readings store");
  });

  // The captain's answer on the plan: "Yes: Approve and build is taken too". A planner is an
  // answer task, so the choice closes it; its parts still start from the answers the app took.
  it("approves a planner's plan with its recommended answers, closes the planner, keeps the note and files the parts those answers pick", async () => {
    const crewmate = fakeCrewmate();
    const h = setup(crewmate, {
      classifier: {
        classify: async () =>
          ({ kind: "research", source: "classifier:test", version: "kc1" }) as const,
      },
    });
    seedProject(h.db, {
      id: "meter",
      name: "meter",
      path: scratchDir("infinitary-meter-"),
      origin: "https://github.com/meter-co/meter.git",
      delivery: "direct-pr",
    });
    h.repos.configure("meter", { decisionCards: "choose" });
    const { taskId } = await h.supervisor.intake.commission({
      title: "Plan the readings export",
      intent: { ...intentOf("plan the readings export"), constraints: [{ kind: "read-only" }] },
      repoId: "meter",
    });
    await tick();
    const emitCard = bindTool(EMIT_CARD_TOOL, h.specs.at(-1) as CrewmateSpec);
    await emitCard.run({
      id: "export-plan",
      title: "Export the readings in two parts",
      body: `<p>Part 1 adds the export. Part 2 shows it.</p>
<fieldset><legend>Where the export shows</legend>
<label><input type="radio" name="show" value="chart" required> As a chart</label>
<label><input type="radio" name="show" value="table" required data-inf-recommended> As a table</label>
<label><input type="radio" name="show" value="other" data-inf-write-in> Something else</label>
</fieldset>`,
      actions: [
        { id: "abandon", label: "Abandon", declines: true },
        { id: "build", label: "Approve and build", default: true },
      ],
      parts: [
        { id: "export", title: "Add the readings export", goal: "Export the readings.", needs: [] },
        {
          id: "chart",
          title: "Chart the export",
          goal: "Draw the export as a chart.",
          when: { question: "show", values: ["chart"] },
          needs: [{ on: "export" }],
        },
        {
          id: "table",
          title: "Tabulate the export",
          goal: "Show the export as a table.",
          when: { question: "show", values: ["table"] },
          review: "It changes what every reading page shows.",
          needs: [{ on: "export" }],
        },
      ],
    } as never);
    await endTurn(crewmate, taskId, "The plan is up.");
    await tick();

    expect(h.tasks.get(taskId)?.status).toBe("done");
    const shown = h.supervisor.cards.snapshot().filter((card) => card.taskId === taskId);
    expect(shown.map((card) => card.title)).toEqual([
      m.cardChosenAutomaticallyTitle({ title: "Export the readings in two parts" }),
    ]);
    expect(shown[0]?.body).toContain("As a table");

    const started = h.supervisor.startPlan(taskId);
    if ("refused" in started) throw new Error(started.refused);
    expect(started.filed.map((entry) => entry.id)).toEqual(["export", "table"]);
    const filed = (title: string) => h.tasks.list().find((row) => row.title === title);
    expect(filed("Chart the export")).toBeUndefined();
    expect(
      h.tasks.policiesOf(h.tasks.get(filed("Tabulate the export")?.id ?? ""))?.rigor.value,
    ).toBe("reviewed");
  });
});
