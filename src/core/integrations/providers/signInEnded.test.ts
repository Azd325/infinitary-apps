import { NOTICE_ACCEPTED } from "@shared/integrations";
import { afterEach, describe, expect, it, vi } from "vitest";
import { googleWorld } from "../../../../tests/helpers/googleWorld";
import { integrationKeys } from "../../../../tests/helpers/integrationKeys";
import { serveSignInNotes } from "../../../../tests/helpers/mcpSignInStandIn";
import { scratchDir } from "../../../../tests/helpers/scratchDirs";
import { hostEnv } from "../../hostEnv";
import { atUtilityQos } from "../../utilityQos";
import { IntegrationSettingsStore, IntegrationsService } from "../index";
import { mcpIntegration } from "./mcp/mcpIntegration";

// This file is not about the utility-QoS clamp, so what the product spawns
// runs at this run's own priority (tests/helpers/unclampedQos.ts).
vi.mock("../../utilityQos", async (importOriginal) =>
  (await import("../../../../tests/helpers/unclampedQos")).unclampedQos(importOriginal),
);

const cleanup: (() => void | Promise<void>)[] = [];
afterEach(async () => {
  for (const run of cleanup.splice(0).reverse()) await run();
});

/**
 * Its wait ends - Cancel, another sign-in, or the 15-minute limit - just as
 * the browser comes back: the moment the sign-in's lasting key reaches
 * Secrets, `end` ends its wait, and only then is the key kept.
 */
function endWaitAtKeep(secrets: ReturnType<typeof integrationKeys>, end: () => void) {
  const keep = secrets.keys.keepHidden.bind(secrets.keys);
  vi.spyOn(secrets.keys, "keepHidden").mockImplementationOnce((input) => {
    end();
    return keep(input);
  });
}

async function mcpWorld() {
  const root = scratchDir("mcp-sign-in-ended-");
  const secrets = integrationKeys();
  const standIn = await serveSignInNotes("modern");
  let service: IntegrationsService | undefined;
  const binding = mcpIntegration({
    root,
    env: () => hostEnv(),
    belowUi: (file, args) => atUtilityQos(file, args),
    cwd: () => root,
    version: "0.0.0-test",
    changed: () => service?.changed(),
    keys: secrets.keys,
    open: async (page) => {
      void standIn.browse(page);
    },
  });
  const integrations = new IntegrationsService({
    bindings: [binding],
    store: new IntegrationSettingsStore(root),
  });
  service = integrations;
  cleanup.push(
    () => standIn.close(),
    () => integrations.dispose(),
  );
  const add = () => integrations.add("mcp", { name: "Notes", runs: standIn.url }, true);
  return { integrations, secrets, standIn, add };
}

/**
 * INF-8837 problem 2's review: the time limit, like Cancel, only aborted the
 * wait, so a sign-in whose browser came back just before it ended could
 * still be saved after it. A sign-in whose wait ended is never saved: an
 * MCP server's is checked before it is saved, and Google's account is read
 * under the wait's own signal.
 */
describe("a sign-in whose wait ends as its browser comes back", () => {
  it("adds no MCP server and keeps no key", async () => {
    const world = await mcpWorld();
    endWaitAtKeep(world.secrets, () => world.integrations.cancelSignIn());
    await expect(world.add()).rejects.toThrow(/^The sign-in was cancelled\.$/);
    expect(world.integrations.view().integrations).toEqual([]);
    expect(await world.secrets.entries()).toEqual([]);
    expect(world.standIn.lasting.size).toBe(0);
  });

  // The order the written spec of these waits found without the check
  // (SignInWaits, EndedNeverSaves): A's browser comes back, B's sign-in
  // starts and ends A's wait, then A would save.
  it("adds no MCP server whose wait another server's sign-in ended", async () => {
    const world = await mcpWorld();
    let other: Promise<unknown> | undefined;
    endWaitAtKeep(world.secrets, () => {
      other = world.integrations.add("mcp", { name: "Studio", runs: world.standIn.url }, true);
    });
    await expect(world.add()).rejects.toThrow(/^The sign-in was cancelled\.$/);
    await other;
    expect(world.integrations.view().integrations.map((row) => row.name)).toEqual(["Studio"]);
    expect((await world.secrets.entries()).map((entry) => entry.label)).toEqual(["Studio sign-in"]);
    expect(world.standIn.lasting.size).toBe(1);
  });

  it("leaves an MCP server's earlier sign-in in place when it signs in again", async () => {
    const world = await mcpWorld();
    await world.add();
    const [earlier] = await world.secrets.entries();
    const lasting = [...world.standIn.lasting];
    endWaitAtKeep(world.secrets, () => world.integrations.cancelSignIn());
    await expect(world.integrations.signInAgain("mcp-notes")).rejects.toThrow(
      /^The sign-in was cancelled\.$/,
    );
    expect((await world.secrets.entries()).map((entry) => entry.ref)).toEqual([earlier?.ref]);
    expect([...world.standIn.lasting]).toEqual(lasting);
  });

  it("keeps no Google sign-in and no key", async () => {
    const world = await googleWorld(cleanup);
    endWaitAtKeep(world.keys, () => world.integrations.cancelSignIn());
    await expect(world.integrations.signIn("google", NOTICE_ACCEPTED)).rejects.toThrow(
      /^The sign-in was cancelled\.$/,
    );
    expect(world.integrations.view().integrations).toEqual([]);
    expect(await world.keys.entries()).toEqual([]);
    expect(world.google.issued()).toEqual([]);
  });
});
