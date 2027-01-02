import { describe, expect, it, vi } from "vitest";
import {
  fakeCrewmate,
  fakeCrewTimersEachTest,
  intentOf,
  setup,
  tick,
} from "../../../tests/helpers/crewHarness";
import { NO_CLOUD_SANDBOX } from "../../../tests/helpers/noCloudSandbox";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { seedTask } from "../tasks/seedTask";
import { seedProject } from "../workspace/seedProject";
import type { CopyRun } from "../workspace/taskClone";
import { QUIET_CARD_MS } from "./crewWatch";

// INF-25173's goal: "Stopping or closing a task while its copy is being made ends the copy and
// removes the partial folder", and "While it copies, the task says so".

fakeCrewTimersEachTest();

const CAPTAIN = { actor: "captain", via: "shell", decision: null } as const;

type Step = "its clone" | "the copy into its sandbox";

/** Cloud tasks here copy their project at `step`, until `finish` or the end of their run. */
function world(step: Step) {
  const crewmate = fakeCrewmate({ model: { provider: "openai-codex", id: "gpt-6.1-sol" } });
  let finish = () => {};
  let holds = true;
  const copy = async (at: Step, run: CopyRun | undefined) => {
    if (at !== step || !holds) return;
    await run?.during?.(
      () =>
        new Promise<void>((resolve, reject) => {
          finish = resolve;
          const end = () => reject(run.signal?.reason);
          if (run.signal?.aborted) end();
          else run.signal?.addEventListener("abort", end);
        }),
    );
  };
  const close = vi.fn(async () => {});
  const opens = vi.fn();
  const h = setup(crewmate, {
    environments: {
      ...NO_CLOUD_SANDBOX,
      refusal: async () => undefined,
      open: async ({ run }) => {
        opens();
        await copy("the copy into its sandbox", run?.());
        return { name: "E2B", enter: "/enter", size: { cpus: 2, memoryMiB: 4096 } };
      },
      close,
    },
  });
  const made = vi.mocked(h.workspace.createTaskWorktree).getMockImplementation();
  vi.mocked(h.workspace.createTaskWorktree).mockImplementation((async (...args: unknown[]) => {
    await copy("its clone", args[6] as CopyRun);
    return made?.(args[0] as string);
  }) as never);
  seedProject(h.db, {
    id: "tides",
    name: "Tides",
    path: scratchDir("copy-run-"),
    delivery: "local-only",
  });
  h.repos.configure("tides", { runsIn: "cloud" });
  return {
    ...h,
    crewmate,
    close,
    opens,
    finish: () => finish(),
    /** Every later copy ends at once. */
    letGo: () => {
      holds = false;
    },
  };
}

/** A cloud task whose start copies its project. */
async function copying(step: Step) {
  const h = world(step);
  const { taskId, started } = await h.supervisor.intake.commission({
    title: "Chart the tides",
    intent: intentOf("chart the tides"),
    repoId: "tides",
  });
  const ended = started?.catch(() => undefined);
  await vi.waitFor(() => expect(h.tasks.starts.copying(taskId)).toBe(true));
  return { ...h, taskId, ended, record: () => h.tasks.get(taskId) };
}

/** A started cloud task whose sandbox is gone, which a message reopens: it copies the project again. */
async function copyingAgain(asItOpens = (_h: ReturnType<typeof world>, _taskId: string) => {}) {
  const h = world("the copy into its sandbox");
  const taskId = "t-tides";
  h.opens.mockImplementation(() => asItOpens(h, taskId));
  seedTask(h.tasks, {
    id: taskId,
    title: "Chart the tides",
    repoId: "tides",
    runsIn: "cloud",
    branch: "fm/task-t-tides",
    worktreeDir: "/work/t-tides",
    sessionFile: "/sessions/t-tides.jsonl",
    status: "idle",
  });
  const sent = h.supervisor.steer.steerCrewmate(taskId, "chart the harbour too");
  return { ...h, taskId, sent, record: () => h.tasks.get(taskId) };
}

describe.each<Step>(["its clone", "the copy into its sandbox"])("while %s is made", (step) => {
  it("the task reads as copying and never as quiet, and its silence counts from the copy's end", async () => {
    const h = await copying(step);
    const quiet = () =>
      h.tasks.timeline(h.taskId).filter((event) => event.text.includes("quiet")).length;
    await vi.advanceTimersByTimeAsync(2 * QUIET_CARD_MS);
    h.supervisor.watch.checkQuietTasks(Date.now());
    await tick();
    expect(quiet()).toBe(0);
    expect(h.supervisor.facts.crewStatus(h.taskId)[0]?.gate).toContain("copying its project");

    h.finish();
    await h.ended;
    expect(h.tasks.starts.copying(h.taskId)).toBe(false);
    await vi.waitFor(() => expect(h.crewmate.promptCalls).toHaveLength(1));
    h.supervisor.watch.checkQuietTasks(Date.now());
    await tick();
    expect(quiet()).toBe(0);
  });

  it.each(["stop", "move to the backlog"] as const)(
    "a %s ends it, keeps nothing of it, and a later start copies again",
    async (how) => {
      const h = await copying(step);
      if (how === "stop") await h.supervisor.sessions.interruptCrewmate(h.taskId, "interrupt");
      else h.supervisor.hostOps.moveToBacklog(h.taskId, CAPTAIN);
      await h.ended;
      expect(h.tasks.starts.copying(h.taskId)).toBe(false);
      expect(h.record()).toMatchObject({
        status: "open",
        startPolicy: "on-request",
        backlogSince: null,
        worktreeDir: "",
      });
      expect(h.tasks.starts.stoppedByCaptain(h.record() as never)).toBe(how !== "stop");
      expect(h.sessionSpecs).toHaveLength(0);
      expect(h.close).toHaveBeenCalledTimes(step === "its clone" ? 0 : 1);
      expect(h.workspace.removeTaskWorktree).toHaveBeenCalledTimes(step === "its clone" ? 0 : 1);

      h.letGo();
      await h.supervisor.starts.startQueuedNow(h.taskId);
      await vi.waitFor(() => expect(h.crewmate.promptCalls).toHaveLength(1));
      expect(h.record()?.status).toBe("active");
    },
  );

  // INF-25165's rule for a start that did not begin: the task stays, so its cards stay.
  it("a stop keeps the cards the task had", async () => {
    const h = await copying(step);
    const card = h.supervisor.addFirstmateCard({
      id: "which-tides",
      taskId: h.taskId,
      title: "Which tides?",
      body: "<p>Pick the tides to chart.</p>",
      actions: [{ id: "all", label: "All", default: true }],
    });
    await h.supervisor.sessions.interruptCrewmate(h.taskId, "interrupt");
    await h.ended;
    expect(h.record()?.status).toBe("open");
    expect(h.cardStore.listOpen().map(({ id }) => id)).toContain(card);
  });

  // INF-25379's review: while it copied, the record offered no way to end it.
  it.each([
    ["Back to backlog", "unqueue-task", "open"],
    ["Drop task", "stop-task", "dropped"],
  ] as const)(
    "the record's %s ends the copy of a start the captain pressed",
    async (_, op, status) => {
      const h = await copying(step);
      await h.supervisor.sessions.interruptCrewmate(h.taskId, "interrupt");
      await h.ended;
      expect(h.supervisor.hostOps.runTaskOp(h.taskId, "start-task")).toBeUndefined();
      await vi.waitFor(() => expect(h.tasks.starts.copying(h.taskId)).toBe(true));
      expect(h.supervisor.hostOps.runTaskOp(h.taskId, op)).toBeUndefined();
      await vi.waitFor(() => expect(h.record()?.status).toBe(status));
      expect(h.tasks.starts.copying(h.taskId)).toBe(false);
      expect(h.sessionSpecs).toHaveLength(0);
    },
  );

  it.each(["cancel", "close"] as const)("a %s ends it and keeps nothing of it", async (how) => {
    const h = await copying(step);
    if (how === "cancel") await h.supervisor.sessions.interruptCrewmate(h.taskId, "cancel");
    else
      await h.supervisor.settling.closing.closeTask(h.taskId, {
        status: "dropped",
        reason: "discarded",
        actor: "captain",
      });
    await h.ended;
    expect(h.tasks.starts.copying(h.taskId)).toBe(false);
    expect(h.record()?.status).toBe("dropped");
    expect(h.sessionSpecs).toHaveLength(0);
    expect(h.workspace.removeTaskWorktree).toHaveBeenCalledTimes(step === "its clone" ? 0 : 1);
  });
});

// The captain's answer to INF-25379's question: a stop also ends the copy of a started task that
// reopens, and the task then waits for a Start, or its waiting messages would copy again.
describe("while a started task's project is copied again", () => {
  const copies = (h: Awaited<ReturnType<typeof copyingAgain>>) =>
    vi.waitFor(() => expect(h.tasks.starts.copying(h.taskId)).toBe(true));

  it.each(["Stop", "first mate's stop", "move to the backlog"] as const)(
    "a %s ends it and holds the task, and a Start copies again and delivers what waited",
    async (how) => {
      const h = await copyingAgain();
      await copies(h);
      if (how === "Stop")
        expect(await h.supervisor.steer.interruptFromCrewmateTab(h.taskId)).toEqual({ ok: true });
      else if (how === "first mate's stop")
        await h.supervisor.sessions.interruptCrewmate(h.taskId, "interrupt");
      else expect(h.supervisor.hostOps.runTaskOp(h.taskId, "unqueue-task")).toBeUndefined();
      expect(await h.sent).toBe("recorded-retrying");
      expect(h.tasks.starts.copying(h.taskId)).toBe(false);
      expect(h.close).toHaveBeenCalledWith(h.taskId);
      expect(h.record()).toMatchObject({ status: "active", worktreeDir: "/work/t-tides" });
      expect(h.record()?.backlogSince).not.toBeNull();
      expect(h.workspace.removeTaskWorktree).not.toHaveBeenCalled();

      await h.supervisor.watch.sweepTaskLane(h.taskId, Date.now());
      await vi.advanceTimersByTimeAsync(5 * 60_000);
      await tick();
      expect(h.opens).toHaveBeenCalledTimes(1);
      expect(h.sessionSpecs).toHaveLength(0);

      h.letGo();
      expect(h.supervisor.hostOps.runTaskOp(h.taskId, "start-task")).toBeUndefined();
      await vi.waitFor(() => expect(h.crewmate.promptCalls).toHaveLength(1));
      expect(h.crewmate.promptCalls[0]).toContain("chart the harbour too");
      expect(h.opens).toHaveBeenCalledTimes(2);
      expect(h.record()?.backlogSince).toBeNull();
    },
  );

  it.each(["cancel", "a cancel after a stop", "close"] as const)(
    "%s ends it and closes the task",
    async (how) => {
      const h = await copyingAgain();
      await copies(h);
      if (how === "close")
        await h.supervisor.settling.closing.closeTask(h.taskId, {
          status: "dropped",
          reason: "discarded",
          actor: "captain",
        });
      else {
        if (how !== "cancel") await h.supervisor.sessions.interruptCrewmate(h.taskId, "interrupt");
        await h.supervisor.sessions.interruptCrewmate(h.taskId, "cancel");
      }
      await h.sent;
      await tick();
      expect(h.tasks.starts.copying(h.taskId)).toBe(false);
      expect(h.record()?.status).toBe("dropped");
      expect(h.sessionSpecs).toHaveLength(0);
    },
  );

  it("a stop that comes as the copy ends runs no turn and keeps the copy", async () => {
    const h = await copyingAgain();
    await copies(h);
    h.finish();
    await h.supervisor.sessions.interruptCrewmate(h.taskId, "interrupt");
    expect(await h.sent).toBe("recorded-retrying");
    await tick();
    expect(h.crewmate.promptCalls).toHaveLength(0);
    expect(h.supervisor.sessions.conversationHeld(h.taskId)).toBe(false);
    expect(h.record()?.backlogSince).not.toBeNull();
    expect(h.close).not.toHaveBeenCalled();
  });

  it("a move to the backlog while its sandbox is made keeps the copy from beginning", async () => {
    const h = await copyingAgain((made, taskId) => {
      made.supervisor.hostOps.moveToBacklog(taskId, CAPTAIN);
    });
    expect(await h.sent).toBe("recorded-retrying");
    await tick();
    expect(h.sessionSpecs).toHaveLength(0);
    expect(h.supervisor.sessions.conversationHeld(h.taskId)).toBe(false);
  });
});
