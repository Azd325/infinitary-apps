import { subscribe, unsubscribe } from "node:diagnostics_channel";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { Worker } from "node:worker_threads";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { hostEnv } from "../hostEnv";
import type { DiskTaskFolders } from "./diskFolders";
import { READ_VOLUME } from "./diskVolumeProbe";
import {
  DISK_RECHECK_MS,
  type DiskPath,
  DiskVolumeReader,
  type PathReading,
  pathAnswer,
} from "./diskVolumes";
import { diskPaths } from "./diskWatch";

/**
 * INF-9323's approved plan, part disk-once-per-volume: the 2-second disk reading started a discovery
 * process for every task folder it had not proven and for every missing one, each sample. These
 * cases read a real folder tree. Discovery is the app's killable process in production; here it
 * is the same probe in a worker, which counts each batch it is asked for and its paths.
 */
function countedDiscovery() {
  const batches: string[][] = [];
  let pending: Promise<unknown> = Promise.resolve();
  const discover = (paths: readonly string[]) => {
    batches.push([...paths]);
    const answered = new Promise<ReadonlyMap<string, PathReading>>((resolve) => {
      const answers = new Map<string, PathReading>();
      const worker = new Worker(READ_VOLUME, { eval: true, workerData: paths, env: hostEnv() });
      worker.on("message", (message: unknown) => {
        const answer = pathAnswer(message);
        if (answer) answers.set(answer[0], answer[1]);
      });
      worker.once("exit", () => resolve(answers));
    });
    pending = answered;
    return answered;
  };
  return { discover, batches, settled: () => pending };
}

/** Counts the threads a round starts besides discovery's own. */
function threadCounter() {
  let started = 0;
  const count = () => {
    started++;
  };
  subscribe("worker_threads", count);
  return {
    take: () => {
      const value = started;
      started = 0;
      return value;
    },
    stop: () => unsubscribe("worker_threads", count),
  };
}

function taskTree(
  root: string,
  count: number,
  made: readonly ("root" | "temp" | "evidence" | "work")[],
) {
  const tasks: DiskTaskFolders[] = [];
  for (let index = 0; index < count; index++) {
    const taskId = `task-${index}`;
    const folders = {
      taskId,
      root: join(root, "tasks", taskId),
      temp: join(root, "tasks", taskId, "temp"),
      evidence: join(root, "tasks", taskId, "evidence"),
      work: join(root, "worktrees", taskId),
    };
    for (const name of made) mkdirSync(folders[name], { recursive: true });
    tasks.push(folders);
  }
  return tasks;
}

describe("reading free space once per volume", () => {
  // Answers stay collectable for the round budget by performance.now. Holding that clock, and
  // only that clock, keeps a busy runner's pause from ageing an answer out, and lets a case move
  // past the recheck interval, while each round's own deadline still runs on real time.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["performance"] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  /** Reads until a round is complete, as the sampler does every two seconds. */
  async function settledRound(reader: DiskVolumeReader, paths: readonly DiskPath[]) {
    for (let round = 0; round < 20; round++) {
      const reading = await reader.read(paths);
      if (!reading.incomplete) return reading;
    }
    throw new Error("The reader never completed a round");
  }

  it("40 open tasks on one volume start no discovery after the first round and one thread a round", async () => {
    const home = scratchDir("infinitary-disk-once-");
    const roots: DiskPath[] = [{ path: home, location: { kind: "app-data" } }];
    const paths = diskPaths(roots, taskTree(home, 40, ["root", "temp", "evidence", "work"]));
    expect(paths).toHaveLength(161);
    const discovery = countedDiscovery();
    const reader = new DiskVolumeReader(discovery.discover);
    await reader.read(paths);
    await discovery.settled();
    expect(discovery.batches).toEqual([paths.map(({ path }) => path)]);
    const threads = threadCounter();
    try {
      for (let round = 0; round < 5; round++) {
        const reading = await settledRound(reader, paths);
        expect(reading.volumes).toEqual([
          expect.objectContaining({ location: { kind: "app-data" } }),
        ]);
        vi.advanceTimersByTime(2_000);
      }
      const started = threads.take();
      expect(started).toBeGreaterThanOrEqual(5);
      // One thread per round for the one volume; a late answer can take one more round.
      expect(started).toBeLessThanOrEqual(10);
    } finally {
      threads.stop();
    }
    expect(discovery.batches).toHaveLength(1);
  });

  it("remembers missing folders and finds one created there at the next recheck", async () => {
    const home = scratchDir("infinitary-disk-missing-");
    const tasks = taskTree(home, 15, ["root", "work"]);
    const firstTask = tasks[0];
    if (!firstTask) throw new Error("No task folders");
    const created: DiskPath = {
      path: firstTask.temp,
      location: { kind: "task-root", taskId: firstTask.taskId, root: "temp" },
    };
    const paths = [created, ...diskPaths([], tasks)];
    const discovery = countedDiscovery();
    const reader = new DiskVolumeReader(discovery.discover);
    await reader.read(paths);
    await discovery.settled();
    for (let round = 0; round < 5; round++) {
      vi.advanceTimersByTime(2_000);
      const reading = await settledRound(reader, paths);
      // The first listed folder is missing, so the volume carries the next one's location.
      expect(reading.volumes).toEqual([
        expect.objectContaining({
          location: { kind: "task-root", taskId: firstTask.taskId, root: "task" },
        }),
      ]);
    }
    expect(discovery.batches).toHaveLength(1);

    mkdirSync(created.path);
    vi.advanceTimersByTime(DISK_RECHECK_MS);
    await reader.read(paths);
    await discovery.settled();
    expect(discovery.batches).toHaveLength(2);
    expect(discovery.batches[1]).toContain(created.path);
    vi.advanceTimersByTime(2_000);
    const reading = await settledRound(reader, paths);
    expect(reading.volumes).toEqual([expect.objectContaining({ location: created.location })]);
    expect(discovery.batches).toHaveLength(2);
  });

  it.skipIf(process.platform !== "darwin" && process.platform !== "linux")(
    "sends a folder on a volume not yet read to discovery and reports both volumes",
    async () => {
      const home = scratchDir("infinitary-disk-new-volume-");
      const paths = diskPaths([], taskTree(home, 10, ["root", "temp", "evidence", "work"]));
      const discovery = countedDiscovery();
      const reader = new DiskVolumeReader(discovery.discover);
      await reader.read(paths);
      await discovery.settled();
      await settledRound(reader, paths);
      // The device file system is another real mount on a Mac and on Linux.
      const other: DiskPath = { path: "/dev", location: { kind: "work-area" } };
      vi.advanceTimersByTime(2_000);
      await reader.read([...paths, other]);
      await discovery.settled();
      expect(discovery.batches.slice(1)).toEqual([["/dev"]]);
      vi.advanceTimersByTime(2_000);
      const reading = await settledRound(reader, [...paths, other]);
      expect(reading.volumes.map(({ location }) => location)).toEqual([
        paths[0]?.location,
        other.location,
      ]);
      expect(discovery.batches).toHaveLength(2);
    },
  );

  it("shares one round between readers asking at the same moment", async () => {
    const home = scratchDir("infinitary-disk-shared-");
    const paths = diskPaths([], taskTree(home, 3, ["root"]));
    const discovery = countedDiscovery();
    const reader = new DiskVolumeReader(discovery.discover);
    const [watch, pause] = await Promise.all([reader.read(paths), reader.read(paths)]);
    expect(pause).toBe(watch);
    expect(discovery.batches).toHaveLength(1);
  });
});
