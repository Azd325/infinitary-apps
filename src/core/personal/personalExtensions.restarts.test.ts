import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { deferred } from "../../../tests/helpers/deferred";
import {
  disposeRuntimes,
  harness,
  heldWaits,
  PANEL,
  type PersonalHarness,
  until,
} from "../../../tests/helpers/personalExtensionsHarness";
import { OfferedPanels } from "./offeredPanels";
import { PersonalExtensions } from "./personalExtensions";

// Each case starts several real panel processes; the last one rebuilds a panel
// once for each file operation (docs/test-cohorts/panel-restarts.md).
vi.setConfig({ testTimeout: 30_000 });

// This file chains real git and is not about the utility-QoS clamp, so what
// the product spawns runs at this run's own priority (tests/helpers/unclampedQos.ts).
vi.mock("../utilityQos", async (importOriginal) =>
  (await import("../../../tests/helpers/unclampedQos")).unclampedQos(importOriginal),
);

// Runs the test's own step before one file operation of a rebuild, so a
// process ends at that exact point with no clock.
const files = vi.hoisted(() => ({ before: null as (() => Promise<void>) | null }));
vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs/promises")>();
  const stepped = Object.fromEntries(
    (["mkdir", "readdir", "readFile", "rename", "rm", "stat", "writeFile"] as const).map((name) => {
      const run = actual[name] as (...args: unknown[]) => Promise<unknown>;
      return [
        name,
        async (...args: unknown[]) => {
          await files.before?.();
          return run(...args);
        },
      ];
    }),
  );
  return { ...actual, ...stepped };
});

afterEach(() => {
  files.before = null;
  disposeRuntimes();
});

const SERVER = [
  "export const actions = {",
  "  ping: () => 'pong',",
  "  pid: () => process.pid,",
  "  quit: () => process.exit(15),",
  "};",
].join("\n");

function seed(h: PersonalHarness, id: string, server = SERVER): void {
  h.write(`${id}/manifest.json`, JSON.stringify({ api: 2, title: id }));
  h.write(`${id}/panel.tsx`, PANEL);
  h.write(`${id}/server.ts`, server);
}

const seen = (service: PersonalExtensions, id: string) =>
  service.snapshot().extensions.find((extension) => extension.id === id);

const answers = async (service: PersonalExtensions, id: string) =>
  (await service.invoke(id, "ping", null)).ok;

/** Ends the panel's process as the system or another program does, and waits for the app to hear it. */
async function terminate(h: PersonalHarness, service: PersonalExtensions, id: string) {
  const said = await service.invoke(id, "pid", null);
  if (!said.ok) throw new Error(said.error);
  const heard = deferred<void>();
  const off = h.runtimes.onStop((runtime) => {
    if (runtime.identity.id === id) heard.resolve();
  });
  process.kill(said.result as number, "SIGTERM");
  await heard.promise;
  off();
}

// INF-25851, from outside issue #2766: a memory-short computer ended a
// person's panels from outside, and each stayed stopped until Retry.
describe("a panel whose process something outside it ended", () => {
  it("starts five again by themselves, and until then refuses their actions and shows no stop", async () => {
    const waits = heldWaits();
    const h = await harness(waits.watch);
    const ids = ["one", "two", "three", "four", "five"];
    for (const id of ids) seed(h, id);
    const service = await PersonalExtensions.start({ ...h, watch: false });
    await Promise.all(ids.map((id) => terminate(h, service, id)));
    expect(h.runtimes.running).toBe(0);
    for (const id of ids) {
      expect(seen(service, id)).toMatchObject({ server: null });
      expect(seen(service, id)?.stopped).toBeUndefined();
      expect(await service.invoke(id, "ping", null)).toEqual({
        ok: false,
        error: expect.stringMatching(/ended by SIGTERM; the app is starting the panel again/),
      });
    }
    expect(await service.lint("one")).toContain("starting again:");
    // A rebuild meanwhile starts nothing early.
    await service.refresh();
    expect(h.runtimes.running).toBe(0);

    waits.pass();
    await until(() => h.runtimes.running === ids.length);
    await service.refresh();
    expect(await Promise.all(ids.map((id) => answers(service, id)))).toEqual(ids.map(() => true));
    await service.dispose();
  });

  it("stays stopped after the third automatic start, until Retry, which counts from nothing", async () => {
    const waits = heldWaits();
    const h = await harness(waits.watch);
    seed(h, "meter");
    const service = await PersonalExtensions.start({ ...h, watch: false });
    for (let start = 1; start <= 3; start += 1) {
      await terminate(h, service, "meter");
      waits.pass();
      await until(() => h.runtimes.running === 1);
      await service.refresh();
    }
    await terminate(h, service, "meter");
    expect(waits.waiting).toBe(0);
    expect(seen(service, "meter")?.stopped).toMatchObject({ reason: "exited" });
    expect(await service.invoke("meter", "ping", null)).toMatchObject({
      error: expect.stringMatching(/ended by SIGTERM and stays stopped; Retry it/),
    });
    expect(await service.retry("meter")).toBe(true);
    expect(await answers(service, "meter")).toBe(true);
    await terminate(h, service, "meter");
    expect(waits.waiting).toBe(1);
    await service.dispose();
  });

  it("starts nothing for its own exit, even one whose code is a signal's number", async () => {
    const waits = heldWaits();
    const h = await harness(waits.watch);
    seed(h, "meter");
    const service = await PersonalExtensions.start({ ...h, watch: false });
    await service.invoke("meter", "quit", null);
    await until(() => seen(service, "meter")?.stopped !== undefined);
    expect(waits.waiting).toBe(0);
    expect(await service.lint("meter")).toContain("with exit code 15");
    await service.dispose();
  });
});

describe("a wait to start a panel again ends", () => {
  async function waiting() {
    const waits = heldWaits();
    const h = await harness(waits.watch);
    seed(h, "meter");
    const service = await PersonalExtensions.start({ ...h, watch: false });
    await terminate(h, service, "meter");
    expect(waits.waiting).toBe(1);
    return { waits, h, service };
  }

  it("with the app's quit", async () => {
    const { waits, h, service } = await waiting();
    await service.dispose();
    expect(waits.waiting).toBe(0);
    expect(h.runtimes.running).toBe(0);
  });

  it("with the switch, and on again leaves the panel stopped with its Retry", async () => {
    const { waits, h, service } = await waiting();
    await service.setEnabled(false);
    expect(waits.waiting).toBe(0);
    await service.setEnabled(true);
    expect(h.runtimes.running).toBe(0);
    expect(seen(service, "meter")?.stopped).toMatchObject({ reason: "exited" });
    expect(await service.retry("meter")).toBe(true);
    expect(await answers(service, "meter")).toBe(true);
    await service.dispose();
  });

  it("with Retry, which starts it once", async () => {
    const { waits, h, service } = await waiting();
    expect(await service.retry("meter")).toBe(true);
    expect(waits.waiting).toBe(0);
    expect(h.runtimes.running).toBe(1);
    await service.dispose();
  });

  it("with the panel's removal", async () => {
    const { waits, h, service } = await waiting();
    await service.remove("meter");
    expect(waits.waiting).toBe(0);
    expect(h.runtimes.running).toBe(0);
    await service.dispose();
  });
});

describe("a panel whose process ends while the app is busy with the panels", () => {
  // INF-19805: every panel loaded before the stops were listened for, so this one
  // showed no dot, and its Retry did nothing.
  it("shows its stop and answers Retry when it ends while the app starts", async () => {
    const h = await harness();
    const gate = join(h.workspaceDir, "..", "gate");
    const again = join(h.workspaceDir, "..", "again");
    const held = (path: string) => `existsSync(${JSON.stringify(path)})`;
    seed(
      h,
      "a-early",
      `import { existsSync } from "node:fs";\nif (!${held(again)}) setTimeout(() => process.exit(3), 0);\n${SERVER}`,
    );
    seed(
      h,
      "b-slow",
      `import { existsSync } from "node:fs";\nwhile (!${held(gate)}) await new Promise((next) => setTimeout(next, 10));\n${SERVER}`,
    );
    let pushedEarly = 0;
    h.runtimes.onStop(() => {
      pushedEarly = h.pushes.length;
      writeFileSync(gate, "");
    });
    const service = await PersonalExtensions.start({ ...h, watch: false });
    expect(existsSync(gate)).toBe(true);
    expect(pushedEarly).toBe(0);
    expect(seen(service, "a-early")).toMatchObject({ server: null, stopped: { reason: "exited" } });
    writeFileSync(again, "");
    expect(await service.retry("a-early")).toBe(true);
    expect(await answers(service, "a-early")).toBe(true);
    await service.dispose();
  });

  it("is sent to the window as stopped when it ends after the first list went out", async () => {
    const h = await harness();
    const gate = join(h.workspaceDir, "..", "gate");
    seed(
      h,
      "meter",
      `import { existsSync } from "node:fs";\nsetInterval(() => existsSync(${JSON.stringify(gate)}) && process.exit(3), 10);\n${SERVER}`,
    );
    const sent = () => JSON.stringify(h.pushes.at(-1)?.payload);
    // The start's last step, once its pass has sent the list.
    const last = vi.spyOn(OfferedPanels.prototype, "loadedAll").mockImplementation(async () => {
      expect(sent()).toContain('"meter"');
      expect(sent()).not.toContain('"exited"');
      const heard = deferred<void>();
      h.runtimes.onStop(() => heard.resolve());
      writeFileSync(gate, "");
      await heard.promise;
    });
    const service = await PersonalExtensions.start({ ...h, watch: false });
    last.mockRestore();
    expect(sent()).toContain('"exited"');
    await service.dispose();
  });

  it("never reads as running, ended at any file operation of a rebuild", async () => {
    const waits = heldWaits();
    const h = await harness(waits.watch);
    seed(h, "meter");
    const service = await PersonalExtensions.start({ ...h, watch: false });
    const wrong: number[] = [];
    let steps = 0;
    for (let ended = true; ended; ) {
      steps += 1;
      h.write("meter/panel.tsx", `${PANEL}\n// save ${steps}`);
      let step = 0;
      ended = false;
      files.before = async () => {
        step += 1;
        if (step !== steps) return;
        ended = true;
        files.before = null;
        await terminate(h, service, "meter");
      };
      await service.refresh();
      files.before = null;
      if (ended && (seen(service, "meter")?.server !== null || (await answers(service, "meter")))) {
        wrong.push(steps);
      }
      if (ended) await service.retry("meter");
    }
    expect(steps).toBeGreaterThan(5);
    expect(wrong).toEqual([]);
    await service.dispose();
  });
});
