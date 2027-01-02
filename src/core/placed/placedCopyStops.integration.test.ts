/**
 * A stop while another computer makes a task its copy of the project, over
 * the real connection (`tests/helpers/placedWorld.ts`): the real home and
 * task record, the computer's own work mode, real git on both sides, and a
 * stand-in virtual machine. The captain's answer to INF-25379's question: a
 * stop, cancel or close ends that copy too, and the task says that it copies.
 * A container's copy is made as its working copy is prepared, a virtual
 * machine's as its conversation opens.
 */
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  adoptHere,
  gate,
  gitProject,
  model,
  placedWorldHooks,
  world,
} from "../../../tests/helpers/placedWorld";
import { changesWithout } from "../connection/contractChanges";
import type { SessionHostOptions } from "../helper/sessionHostOptions";
import { seedTask } from "../tasks/seedTask";
import type { git } from "../workspace/git";
import type { CopyRun } from "../workspace/taskClone";

// Integration budget (docs/test-cohorts.md): real git on the computer and here; a poll waits for
// the rest of the test's budget, never Vitest's 1 s (tests/helpers/waitWindow.ts).
vi.setConfig({ testTimeout: 15_000 });

vi.mock("../utilityQos", async (importOriginal) =>
  (await import("../../../tests/helpers/unclampedQos")).unclampedQos(importOriginal),
);

/** The copies that began, and what lets one go on; each waits until then, or until its stop. */
let copies = 0;
let goOn = () => {};
let holds = true;
async function copyUntil(signal: AbortSignal | undefined) {
  copies++;
  await new Promise<void>((resolve) => {
    goOn = resolve;
    if (signal?.aborted) resolve();
    else signal?.addEventListener("abort", () => resolve());
  });
}
type Asked = Parameters<typeof git>;
vi.mock("../workspace/git", async (importOriginal) => {
  const real = await importOriginal<typeof import("../workspace/git")>();
  return {
    ...real,
    git: async (...asked: Asked) => {
      const [, args, options] = asked;
      if (holds && args[0] === "clone" && args.includes("--no-hardlinks"))
        await copyUntil(options?.signal);
      return real.git(...asked);
    },
  };
});

placedWorldHooks({ now: Date.now, reset: () => {} });

/** The tasks whose virtual machine is there; a new one takes its copy of the project. */
const machines = new Set<string>();
/** Holds a machine that took its copy, before its conversation opens; absent, none waits. */
let copied: Promise<void> | undefined;
const MACHINES: SessionHostOptions["environments"] = {
  open: async ({ taskId, runtime, run }) => {
    if (runtime === "tart-linux" && !machines.has(taskId)) {
      machines.add(taskId);
      const copyRun: CopyRun = run?.() ?? {};
      const { signal, during = (copy) => copy() } = copyRun;
      if (holds) await during(() => copyUntil(signal));
      if (!copied) signal?.throwIfAborted();
      await copied;
    }
    return { name: "Tart", enter: "/bin/sh", size: { cpus: 2, memoryMiB: 4096 } };
  },
  close: async (taskId) => {
    machines.delete(taskId);
  },
  refusal: async () => undefined,
  insideOf: async () => undefined,
};
beforeEach(() => {
  copies = 0;
  holds = true;
  machines.clear();
  copied = undefined;
});
afterEach(() => goOn());

const TASK = "t-tides";

/** A task whose start is copying its project on the computer, unless copies go through at once. */
async function copyingThere({
  runsIn = "docker",
  changes,
}: {
  runsIn?: "docker" | "tart-linux";
  changes?: readonly string[];
} = {}) {
  const project = await gitProject();
  const at = await world(() => project.forge(Buffer.alloc(0)), {
    containers: MACHINES,
    ...(changes ? { changes } : {}),
  });
  const home = at.home();
  const { repo } = await adoptHere(home.repos, project.home);
  home.repos.configure(repo.id, { runsIn });
  model([{ text: "Charted." }]);
  seedTask(home.tasks, {
    id: TASK,
    title: "Chart the tides",
    prompt: "Chart the tides.",
    status: "queued",
    deviceId: at.deviceId,
    repoId: repo.id,
  });
  const started = home.supervisor.starts.dispatchQueuedTask(TASK);
  if (holds) await expect.poll(() => copies).toBe(1);
  const worktrees = join(at.dataDir, "worktrees");
  return {
    at,
    home,
    started,
    record: () => home.tasks.get(TASK),
    copying: () => home.tasks.starts.copying(TASK),
    /** What the computer's folder of working copies holds, half-made copies and their settings included. */
    left: () => readdirSync(worktrees).filter((name) => name !== ".clone-settings"),
    branches: async () => {
      const [clone] = readdirSync(join(at.dataDir, "repos"));
      const real = await vi.importActual<typeof import("../workspace/git")>("../workspace/git");
      return real.git(join(at.dataDir, "repos", clone ?? ""), ["branch", "--list"]);
    },
  };
}

describe("while a computer copies a container's project", () => {
  it.each(["stop", "move to the backlog"] as const)(
    "a %s ends it, leaves nothing of it there, and a later start copies again",
    async (how) => {
      const { at, home, started, record, copying, left, branches } = await copyingThere();
      expect(copying()).toBe(true);
      if (how === "stop") await home.supervisor.sessions.interruptCrewmate(TASK, "interrupt");
      else expect(home.supervisor.hostOps.runTaskOp(TASK, "unqueue-task")).toBeUndefined();
      await started;
      expect(copying()).toBe(false);
      expect(record()).toMatchObject({ status: "open", startPolicy: "on-request" });
      expect(left()).toEqual([]);
      expect(await branches()).toBe("* main");
      expect(at.ordered).not.toContain("inf:session:open");

      holds = false;
      await home.supervisor.starts.startQueuedNow(TASK);
      await expect.poll(() => record()?.activity).toBe("idle");
      expect(record()?.status).toBe("active");
      expect(at.holds().workingCopies).toContain(TASK);
    },
  );

  it.each(["cancel", "close"] as const)("a %s ends it and closes the task", async (how) => {
    const { at, home, started, record, left } = await copyingThere();
    if (how === "cancel") await home.supervisor.sessions.interruptCrewmate(TASK, "cancel");
    else
      await home.supervisor.settling.closing.closeTask(TASK, {
        status: "dropped",
        reason: "discarded",
        actor: "captain",
      });
    await started?.catch(() => undefined);
    expect(record()?.status).toBe("dropped");
    expect(left()).toEqual([]);
    expect(at.ordered).not.toContain("inf:session:open");
  });

  it("a stop whose connection goes ends the start here, and the next start takes the copy that was finished", async () => {
    const { at, home, started, record, copying } = await copyingThere();
    const ask = home.devices.ask.bind(home.devices);
    vi.spyOn(home.devices, "ask").mockImplementation(((deviceId, channel, args, options) => {
      if (channel !== "inf:working-copy:stop") return ask(deviceId, channel, args, options);
      void home.drop();
      return Promise.reject(new Error("gone"));
    }) as typeof home.devices.ask);
    await home.supervisor.sessions.interruptCrewmate(TASK, "interrupt");
    await started;
    expect(copying()).toBe(false);
    expect(record()).toMatchObject({ status: "open", startPolicy: "on-request" });

    goOn();
    await expect.poll(() => existsSync(join(at.dataDir, "worktrees", TASK))).toBe(true);
    await home.listen();
    await at.inReach();
    await home.supervisor.starts.startQueuedNow(TASK);
    await expect.poll(() => record()?.activity).toBe("idle");
    expect(copies).toBe(1);
  });

  it("an older computer is sent no stop and finishes the copy, and its task reads only as starting", async () => {
    const { at, home, copying, started } = await copyingThere({
      changes: changesWithout("stop-working-copy"),
    });
    expect(copying()).toBe(false);
    const stopped = home.supervisor.sessions.interruptCrewmate(TASK, "interrupt");
    goOn();
    await started;
    await stopped;
    expect(at.ordered).not.toContain("inf:working-copy:stop");
    expect(at.holds().workingCopies).toContain(TASK);
  });
});

describe("while a computer copies a project into a virtual machine", () => {
  const copyingInto = () => copyingThere({ runsIn: "tart-linux" });
  const stopIt = ({ home }: Awaited<ReturnType<typeof copyingThere>>) =>
    home.supervisor.steer.interruptFromCrewmateTab(TASK);

  it.each(["stop", "move to the backlog"] as const)(
    "the task reads as copying, a %s ends it and the half-made machine, and a later start copies again",
    async (how) => {
      const { at, home, started, record, copying } = await copyingInto();
      await expect.poll(copying).toBe(true);
      if (how === "stop") await home.supervisor.sessions.interruptCrewmate(TASK, "interrupt");
      else expect(home.supervisor.hostOps.runTaskOp(TASK, "unqueue-task")).toBeUndefined();
      await started;
      expect(copying()).toBe(false);
      expect(record()).toMatchObject({ status: "open", startPolicy: "on-request" });
      expect([...machines]).toEqual([]);

      holds = false;
      await home.supervisor.starts.startQueuedNow(TASK);
      await expect.poll(() => record()?.activity).toBe("idle");
      expect(record()?.status).toBe("active");
      expect([...machines]).toEqual([TASK]);
      expect(at.holds().workingCopies).toContain(TASK);
    },
  );

  it.each(["cancel", "close"] as const)("a %s ends it and closes the task", async (how) => {
    const { home, started, record, copying } = await copyingInto();
    await expect.poll(copying).toBe(true);
    if (how === "cancel") await home.supervisor.sessions.interruptCrewmate(TASK, "cancel");
    else
      await home.supervisor.settling.closing.closeTask(TASK, {
        status: "dropped",
        reason: "discarded",
        actor: "captain",
      });
    await started?.catch(() => undefined);
    expect(record()?.status).toBe("dropped");
    await expect.poll(() => [...machines]).toEqual([]);
  });

  it("a stop ends the copy into a new machine of a started task, whether or not its conversation is still held here", async () => {
    holds = false;
    const there = await copyingInto();
    const { at, home, started, record, copying } = there;
    await started;
    await expect.poll(() => record()?.activity).toBe("idle");

    // The machine went, and the computer starts again: the conversation held here opens there anew.
    holds = true;
    machines.clear();
    await at.restartComputer();
    await expect.poll(copying).toBe(true);
    expect(await stopIt(there)).toEqual({ ok: true });
    await expect.poll(copying).toBe(false);
    await expect.poll(() => home.supervisor.sessions.conversationHeld(TASK)).toBe(false);
    expect(record()).toMatchObject({ status: "active" });
    expect(record()?.backlogSince).not.toBeNull();
    expect([...machines]).toEqual([]);

    // A Start opens it from the record, which copies again.
    expect(home.supervisor.hostOps.runTaskOp(TASK, "start-task")).toBeUndefined();
    await expect.poll(copying).toBe(true);
    expect(await stopIt(there)).toEqual({ ok: true });
    await expect.poll(copying).toBe(false);
    expect(record()?.backlogSince).not.toBeNull();
    expect([...machines]).toEqual([]);
    expect(copies).toBe(2);

    holds = false;
    expect(home.supervisor.hostOps.runTaskOp(TASK, "start-task")).toBeUndefined();
    await expect.poll(() => home.supervisor.sessions.conversationHeld(TASK)).toBe(true);
    expect(record()?.backlogSince).toBeNull();
    expect([...machines]).toEqual([TASK]);
  });

  it("a stop that comes as the copy has ended opens no conversation there and keeps the machine", async () => {
    const opening = gate();
    copied = opening.held;
    const { at, home, started, record, copying } = await copyingInto();
    await expect.poll(copying).toBe(true);
    goOn();
    await home.supervisor.sessions.interruptCrewmate(TASK, "interrupt");
    await expect.poll(() => at.ordered).toContain("inf:working-copy:stop");
    opening.open();
    await started;
    expect(record()).toMatchObject({ status: "open", startPolicy: "on-request" });
    expect([...machines]).toEqual([TASK]);
  });

  it("a machine that is already there takes no copy, so its task never reads as copying", async () => {
    holds = false;
    const { at, home, started, record } = await copyingInto();
    await started;
    await expect.poll(() => record()?.activity).toBe("idle");
    holds = true;
    const noted = vi.spyOn(home.tasks.starts, "noteCopying");
    const opens = at.openedSpecs.length;
    await at.restartComputer();
    await expect.poll(() => at.openedSpecs.length).toBeGreaterThan(opens);
    await at.inReach(TASK);
    expect(noted).not.toHaveBeenCalled();
    expect(copies).toBe(0);
  });
});
