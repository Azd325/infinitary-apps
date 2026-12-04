import { describe, expect, it, vi } from "vitest";
import {
  fakeClockEachTest,
  notifyProse,
  setup,
  tick,
  toolsOf,
} from "../../../tests/helpers/firstmateHarness";
import { FIRSTMATE_RECIPIENT, InboxStore } from "../storage/inboxStore";
import type { TypedWake } from "./wakes";

// This file is not about the utility-QoS clamp, so what the product spawns
// runs at this run's own priority (tests/helpers/unclampedQos.ts).
vi.mock("../utilityQos", async (importOriginal) =>
  (await import("../../../tests/helpers/unclampedQos")).unclampedQos(importOriginal),
);

fakeClockEachTest();

const VIEW = { integrations: [], addable: [{ kind: "mcp", name: "MCP server" }] };
const EU = { kind: "mcp", name: "Acme EU", runs: "https://eu.mcp.acme.example/mcp" };
const US = { kind: "mcp", name: "Acme US", runs: "https://us.mcp.acme.example/mcp" };
const REFUSED = /^This action stays with the captain in Settings\./;

/** A crewmate's report on t1 as the host relays it, with the captain's words it read where the crewmate said they were typed. */
function report(captainWords?: { text: string; at: number }): TypedWake {
  return {
    facts: {
      kind: "report",
      task: { id: "t1", title: "Find the Acme MCP address" },
      crewmate: "crewmate",
      excerpt: "The address is found.",
      filed: [],
      cards: [],
      ...(captainWords ? { captainWords } : {}),
    },
  } as unknown as TypedWake;
}

function world() {
  const harness = setup({
    seedTasks: [{ id: "t1", title: "Find the Acme MCP address", status: "idle" }],
  });
  harness.agent.bindAppDispatch(
    async (channel) => (channel === "inf:integrations:list" ? VIEW : true) as never,
  );
  const add = async (value: typeof EU) =>
    (
      await toolsOf(harness.specs)
        .get("app_change")
        ?.execute("add", { action: "integration-add", value, evidence: "give me the form" })
    )?.content[0]?.text ?? "";
  const titles = () => harness.supervisor.cards.snapshot().map((card) => card.title);
  const end = async () => {
    harness.session.emitTurnEnd("Done.");
    harness.session.resolveNextPrompt();
    await tick();
  };
  return { ...harness, add, titles, end };
}

/**
 * The four MCP sign-in and handover problems an outside report found
 * (INF-8837), problems 3 and 4: the first mate's add-server offers, driven
 * through the real agent over a scripted session.
 */
describe("the first mate's offer of an MCP server that signs in", () => {
  it("puts each server's offer on its own card, and revises it when asked again", async () => {
    const { agent, add, titles, end } = world();
    await agent.converse("add the Acme MCP server for both the EU and the US region");
    await add(EU);
    await add(US);
    await add(EU);
    expect(titles().sort()).toEqual(["Add Acme EU", "Add Acme US"]);
    await end();
  });

  it("offers it on a report passing on the captain's words the host read", async () => {
    const { agent, db, session, add, titles, end } = world();
    new InboxStore(db).enqueueWake(
      FIRSTMATE_RECIPIENT,
      report({ text: "give me the filled-in form for Acme EU", at: Date.now() }),
      "crewmate-report",
      "t1",
    );
    agent.pokeInbox();
    await tick();
    expect(session.prompts).toHaveLength(1);
    await add(EU);
    expect(titles()).toEqual(["Add Acme EU"]);
    await end();
  });

  it("still refuses it on a report that passes on no words of the captain's", async () => {
    const { agent, db, session, add, titles, end } = world();
    new InboxStore(db).enqueueWake(FIRSTMATE_RECIPIENT, report(), "crewmate-report", "t1");
    agent.pokeInbox();
    await tick();
    expect(session.prompts).toHaveLength(1);
    expect(await add(EU)).toMatch(REFUSED);
    expect(titles()).toEqual([]);
    await end();
  });

  it("offers it once the captain's message steers into a report's turn", async () => {
    const { agent, db, session, add, titles, end } = world();
    notifyProse(
      db,
      agent,
      "[fm-op] crewmate 1 reported on task t1: the address is found.",
      "crewmate-report",
      "t1",
    );
    await tick();
    expect(session.prompts).toHaveLength(1);
    expect(await add(EU)).toMatch(REFUSED);
    await agent.converse("give me the filled-in form for Acme EU");
    expect(session.steers).toHaveLength(1);
    await add(EU);
    expect(titles()).toEqual(["Add Acme EU"]);
    await end();
  });
});
