import { randomBytes } from "node:crypto";
import { existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { englishOf } from "@shared/i18n/said";
import { afterEach, describe, expect, it, vi } from "vitest";
import { apartExec } from "../../../tests/helpers/apartExec";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { service } from "../../../tests/helpers/workspaceServices";
import { startExec } from "../../../worker-environments/lib/client.ts";
import { gitAddress } from "../../../worker-environments/lib/git.ts";
import { asking } from "./borrowedClone";
import { CLONE_SETTINGS_FOLDER } from "./cloneSettings";
import { checkoutBytes, NoRoomForCopy } from "./copyRoom";
import { followFolder } from "./folderFollow";
import { git } from "./git";
import { enterInside, type InsideCopy } from "./insideCopy";
import {
  AnotherInClonesPlace,
  giveToClone,
  makeTaskClone,
  type OwnClone,
  ownObjects,
  syncTaskClone,
  withTree,
} from "./taskClone";
import { spareCloneFile, taskCloneAt, taskCloneFile } from "./taskCloneFile";

/**
 * The goal's words (INF-25173): "A cloud start copies no more than the sandbox
 * needs and does not write the project's whole object store to the home disk",
 * "Any such copy first checks the free disk and says plainly when it does not
 * fit", and "Stopping or closing a task while its copy is being made ends the
 * copy and removes the partial folder".
 */

// Integration budget (docs/test-cohorts.md): real git, some fifty git processes a test.
vi.setConfig({ testTimeout: 30_000 });

vi.mock("../utilityQos", async (importOriginal) =>
  (await import("../../../tests/helpers/unclampedQos")).unclampedQos(importOriginal),
);

type Asked = Parameters<typeof git>;
/** Hears each git as it has just started, and each that ran to its end as it ends; one it `fails` never starts. */
let heard:
  | { started?(asked: Asked): void; finished?(asked: Asked): void; fails?(): boolean }
  | undefined;
vi.mock("./git", async (importOriginal) => {
  const real = await importOriginal<typeof import("./git")>();
  return {
    ...real,
    git: (...asked: Asked) => {
      if (heard?.fails?.()) return Promise.reject(new Error("git failed"));
      const answer = real.git(...asked);
      answer.then(
        () => heard?.finished?.(asked),
        () => {},
      );
      heard?.started?.(asked);
      return answer;
    },
  };
});

/** What every disk has free, where a test says so. */
let free: number | undefined;
vi.mock("./landingRehearsal", async (importOriginal) => {
  const real = await importOriginal<typeof import("./landingRehearsal")>();
  return { ...real, diskFreeBytes: (dir: string) => free ?? real.diskFreeBytes(dir) };
});

afterEach(() => {
  heard = undefined;
  free = undefined;
});

const ME = ["-c", "user.name=Crew", "-c", "user.email=crew@example.test"];
const TASK = "aabbccdd";

/** As a person or a command in the sandbox does it: git by the folder's own settings. */
async function commit(repo: string, file: string, content: string | Buffer): Promise<string> {
  const inside = (...args: string[]) => git(repo, args, { cloneOwnSettings: true });
  writeFileSync(join(repo, file), content);
  await inside("add", file);
  await inside(...ME, "commit", "--quiet", "-m", file);
  return inside("rev-parse", "HEAD");
}

async function project(ownClone: OwnClone = "borrows", freeBytes?: (dir: string) => number) {
  const { workspace, paths } = await service({
    ownClone: () => ownClone,
    ...(freeBytes ? { freeBytes } : {}),
  });
  const repo = paths.defaultWorkspaceDir;
  // So that a removed branch leaves nothing that still names its commits.
  await git(repo, ["config", "core.logAllRefUpdates", "false"]);
  const start = (run = {}) =>
    workspace.createTaskWorktree(TASK, repo, undefined, undefined, undefined, undefined, run);
  return { workspace, paths, repo, start };
}

const branchesIn = async (repo: string) =>
  (await git(repo, ["for-each-ref", "--format=%(refname)"])).split("\n").filter(Boolean);
const lentIn = async (repo: string) =>
  (await branchesIn(repo)).filter((ref) => ref.startsWith("refs/infinitary/lent/"));
const storeKib = async (repo: string) =>
  [...(await git(repo, ["count-objects", "-v"])).matchAll(/^size(?:-pack)?: (\d+)$/gm)].reduce(
    (sum, [, kib]) => sum + Number(kib),
    0,
  );
/** All that stands in a folder of working copies, the settings kept for each among them. */
const leftIn = (dir: string) =>
  readdirSync(dir).flatMap((name) =>
    name === CLONE_SETTINGS_FOLDER ? readdirSync(join(dir, name)) : [name],
  );
/** Git reads every object that a ref of the repository leads to. */
const readsWhole = (repo: string) => git(repo, ["rev-list", "--objects", "--all", "--quiet"]);

describe("a clone nothing mounts", () => {
  it("writes none of the project's objects, and names only what its task needs", async () => {
    const { repo, start } = await project();
    await commit(repo, "film.bin", randomBytes(3_000_000));
    await git(repo, ["tag", "v1"]);
    await git(repo, ["checkout", "--quiet", "-b", "someone-elses"]);
    await commit(repo, "other.bin", randomBytes(3_000_000));
    await git(repo, ["tag", "theirs"]);
    await git(repo, ["checkout", "--quiet", "main"]);
    await git(repo, ["update-ref", "refs/remotes/origin/main", "main"]);
    await git(repo, ["update-ref", "refs/remotes/origin/someone-elses", "someone-elses"]);
    await git(repo, ["symbolic-ref", "refs/remotes/origin/HEAD", "refs/remotes/origin/main"]);

    const { cwd, branch } = await start();
    expect(await storeKib(repo)).toBeGreaterThan(5_000);
    expect(await storeKib(cwd)).toBe(0);
    expect(await branchesIn(cwd)).toEqual([
      `refs/heads/${branch}`,
      "refs/heads/main",
      "refs/remotes/origin/HEAD",
      "refs/remotes/origin/main",
      "refs/tags/v1",
      `refs/worktree/infinitary/copy-of/${TASK}`,
    ]);
    expect(await git(cwd, ["status", "--porcelain"])).toBe("");
  });

  it("still reads all it names, whatever the project drops and cleans up", async () => {
    const { repo, start } = await project();
    await git(repo, ["checkout", "--quiet", "-b", "given"]);
    await commit(repo, "given.txt", "given\n");
    await git(repo, ["checkout", "--quiet", "--detach", "main"]);
    await git(repo, ["update-ref", "refs/remotes/origin/main", await commit(repo, "a.txt", "a\n")]);
    await git(repo, ["checkout", "--quiet", "main"]);
    await git(repo, ["update-ref", "refs/remotes/origin/HEAD", "refs/remotes/origin/main"]);
    await commit(repo, "b.txt", "b\n");
    await git(repo, [...ME, "tag", "-a", "-m", "first", "v1"]);
    const { cwd, branch } = await start();
    await giveToClone(cwd, ["given"]);
    await git(repo, ["checkout", "--quiet", "--orphan", "elsewhere"]);
    await git(repo, ["rm", "-r", "-f", "--quiet", "."]);
    await commit(repo, "elsewhere.txt", "elsewhere\n");
    const kept = await git(repo, ["for-each-ref", "--format=%(objectname) %(refname)"]);
    const named = await readsWhole(cwd);

    const drops = [
      `heads/${branch}`,
      "heads/main",
      "heads/given",
      "remotes/origin/main",
      "tags/v1",
    ];
    for (let chosen = 1; chosen < 2 ** drops.length; chosen++) {
      // Each case starts from every ref, over what the case before it cleaned up.
      const gone = drops.filter((_, at) => chosen & (1 << at)).map((ref) => `refs/${ref}`);
      const input = kept
        .split("\n")
        .map((line) => line.split(" ") as [string, string])
        .filter(([, ref]) => gone.includes(ref))
        .map(([, ref]) => `delete ${ref}\n`)
        .join("");
      await git(repo, ["update-ref", "--stdin"], { input });
      await git(repo, ["gc", "--quiet", "--prune=now"]);
      await readsWhole(cwd).catch((caught: unknown) => {
        throw new Error(`without ${gone.join(", ")}: ${String(caught)}`);
      });
      const back = gone.map((ref) => `+${ref}:${ref}`);
      await git(repo, ["fetch", "--quiet", "--no-tags", cwd, ...back]);
    }
    expect(await readsWhole(cwd)).toBe(named);
    // What one clone held, the project may drop once that clone is gone.
    expect(await lentIn(repo)).not.toEqual([]);
  });

  it("lets the project drop what it held for the clone once the task is closed", async () => {
    const { workspace, repo, start } = await project();
    const copy = await start();
    expect(await lentIn(repo)).not.toEqual([]);
    await workspace.removeTaskWorktree(copy);
    expect(await lentIn(repo)).toEqual([]);
  });

  it("reads the project where its folder moved, and where it was once that is undone", async () => {
    const { repo, start } = await project();
    const copy = await start();
    const moved = join(scratchDir("infinitary-moved-"), "project");
    renameSync(repo, moved);
    const follow = await followFolder(moved, [copy]);
    if (follow.missing) throw new Error(`${follow.missing} did not follow.`);
    expect(taskCloneAt(copy.cwd)?.repoDir).toBe(moved);
    await readsWhole(copy.cwd);
    await follow.undo();
    renameSync(moved, repo);
    expect(taskCloneAt(copy.cwd)?.repoDir).toBe(repo);
    await readsWhole(copy.cwd);
  });

  it("leaves a folder a person put in its place as it is", async () => {
    const { repo, start } = await project();
    const copy = await start();
    renameSync(copy.cwd, `${copy.cwd}-away`);
    const theirs = scratchDir("infinitary-theirs-");
    await git(theirs, ["clone", "--quiet", "--shared", repo, copy.cwd]);
    const borrows = join(copy.cwd, ".git", "objects", "info", "alternates");
    const before = readFileSync(borrows, "utf8");
    await expect(ownObjects(copy.cwd)).rejects.toThrow(AnotherInClonesPlace);
    const moved = join(scratchDir("infinitary-moved-"), "project");
    renameSync(repo, moved);
    expect(await followFolder(moved, [copy])).not.toHaveProperty("missing");
    expect(readFileSync(borrows, "utf8")).toBe(before);
  });

  it("holds every object itself before a container gets it", async () => {
    const { repo, start } = await project();
    const { cwd } = await start();
    await ownObjects(cwd);
    expect(taskCloneAt(cwd)).not.toHaveProperty("borrows");
    expect(await lentIn(repo)).toEqual([]);
    await syncTaskClone(cwd);
    renameSync(repo, `${repo}-away`);
    await readsWhole(cwd);
  });

  it("keeps nothing of the objects it was taking when it is stopped, and takes them all later", async () => {
    const { repo, start } = await project();
    await commit(repo, "film.bin", randomBytes(24_000_000));
    const { cwd } = await start();
    const packs = join(cwd, ".git", "objects", "pack");
    const halfMade = () => readdirSync(packs).filter((name) => name.includes("tmp"));
    const stop = new AbortController();
    const looks = setInterval(() => halfMade().length > 0 && stop.abort(), 1);
    await expect(ownObjects(cwd, { signal: stop.signal }))
      .rejects.toMatchObject({ name: "AbortError" })
      .finally(() => clearInterval(looks));
    expect(halfMade()).toEqual([]);
    expect(taskCloneAt(cwd)).toHaveProperty("borrows");
    await ownObjects(cwd);
    renameSync(repo, `${repo}-away`);
    await readsWhole(cwd);
  });

  it("gives the project edits on no commit without the files around them", async () => {
    const { repo, start } = await project();
    // Git stores what it fetches as it came once it is a hundred objects or more.
    for (let n = 0; n < 120; n++) writeFileSync(join(repo, `part-${n}`), randomBytes(5_000));
    await git(repo, ["add", "-A"]);
    await commit(repo, "page.html", "before\n");
    const { cwd } = await start();
    const before = await storeKib(repo);
    writeFileSync(join(cwd, "page.html"), "edited\n");
    await git(cwd, ["add", "page.html"], { cloneOwnSettings: true });
    const tree = await git(cwd, ["write-tree"]);
    const held = await withTree(cwd, tree, () => git(repo, ["show", `${tree}:page.html`]));
    expect(held).toBe("edited");
    expect((await storeKib(repo)) - before).toBeLessThan(100);
  });

  it("counts and takes what a partial clone holds, and asks its remote for none of what it lacks", async () => {
    const { repo } = await project();
    await commit(repo, "film.bin", randomBytes(3_000_000));
    await git(repo, ["rm", "--quiet", "film.bin"]);
    await commit(repo, "page.bin", randomBytes(2_000_000));
    await git(repo, ["checkout", "--quiet", "-b", "other"]);
    await commit(repo, "other.bin", randomBytes(2_000_000));
    await git(repo, ["checkout", "--quiet", "main"]);
    for (const allows of ["allowFilter", "allowAnySHA1InWant"])
      await git(repo, ["config", `uploadpack.${allows}`, "true"]);
    const partial = join(scratchDir("infinitary-partial-"), "project");
    await git(repo, ["clone", "--quiet", "--filter=blob:none", `file://${repo}`, partial]);
    for (const branch of ["other", "main"]) await git(partial, ["checkout", "--quiet", branch]);
    await git(partial, ["branch", "inf/task"]);
    const cwd = join(dirname(partial), "copy");
    const clone = { taskId: TASK, repoDir: partial, branch: "inf/task" };
    await makeTaskClone({ ...clone, cwd, borrows: true });
    renameSync(repo, `${repo}-away`);
    // The branch's own 2 MB and as much again would fit. The other branch's come too, and do not.
    await expect(ownObjects(cwd, { freeBytes: () => 6_000_000 })).rejects.toThrow(NoRoomForCopy);
    await ownObjects(cwd, { freeBytes: () => 60_000_000 });
    renameSync(partial, `${partial}-away`);
    const held = await git(cwd, ["rev-list", "--objects", "--missing=print", "HEAD"]);
    expect(held).toContain("page.bin");
    // The film its branch no longer has is all that the project itself lacked.
    expect(held.match(/^\?/gm)).toHaveLength(1);
  });

  it("starts from a project that holds only its newest commits", async () => {
    const { repo } = await project();
    await commit(repo, "a.txt", "a\n");
    const shallow = join(scratchDir("infinitary-shallow-"), "project");
    await git(repo, ["clone", "--quiet", "--depth=1", `file://${repo}`, shallow]);
    await git(shallow, ["branch", "inf/task"]);
    const cwd = join(dirname(shallow), "copy");
    const clone = { taskId: TASK, repoDir: shallow, branch: "inf/task" };
    await makeTaskClone({ ...clone, cwd, borrows: true });
    await commit(cwd, "work.txt", "work\n");
    await syncTaskClone(cwd);
    expect(await git(shallow, ["log", "--format=%s", "inf/task"])).toBe("work.txt\na.txt");
  });
});

/**
 * The same goal, for a task whose work is in its sandbox and whose clone here
 * is gone: the copy made again for that work takes no more than the first did,
 * and until it stands the sandbox's is the only one.
 */
describe.skipIf(process.platform === "win32")("a clone made again once its folder is gone", () => {
  /** A task with a commit and an edit in its machine that the clone here never read, and that clone gone. */
  async function lost(ownClone: OwnClone = "borrows") {
    const made = await project(ownClone);
    const { repo, paths } = made;
    await commit(repo, "film.bin", randomBytes(3_000_000));
    const { cwd, branch } = await made.start();
    const root = scratchDir("infinitary-machine-");
    const id = basename(root);
    const script = join(root, "exec.sh");
    const inside = apartExec(script, paths.worktreesDir)(id, cwd);
    const driver = { command: "/bin/sh", args: [script], env: process.env };
    const copy: InsideCopy = {
      id,
      path: cwd,
      start: (command) => startExec(driver, id, command),
      address: async (options) => gitAddress(driver, id, cwd, options),
    };
    await enterInside(cwd, copy);
    await commit(inside, "work.txt", "work\n");
    writeFileSync(join(inside, "work.txt"), "edited\n");
    rmSync(cwd, { recursive: true });
    const notes = () =>
      [taskCloneFile(cwd), spareCloneFile(cwd) ?? ""].map((note) => readFileSync(note, "utf8"));
    /** All that stands for the task here beside the work in its machine. */
    const standing = async () => ({
      left: leftIn(paths.worktreesDir),
      notes: notes(),
      refs: await branchesIn(repo),
    });
    const bring = () => syncTaskClone(cwd, { copy });
    const brought = async () => {
      expect(await git(repo, ["log", "-1", "--format=%s", branch])).toBe("work.txt");
      expect(readFileSync(join(cwd, "work.txt"), "utf8")).toBe("edited\n");
    };
    return { repo, cwd, branch, notes, standing, bring, brought };
  }

  it.each<[string, OwnClone]>([
    ["borrowed", "borrows"],
    ["held every object itself", true],
  ])(
    "borrows and holds the project's objects, and is noted so, where the first one %s",
    async (_, ownClone) => {
      const { repo, cwd, branch, notes, bring, brought } = await lost(ownClone);
      await bring();
      await brought();
      expect(await storeKib(repo)).toBeGreaterThan(2_500);
      expect(await storeKib(cwd)).toBeLessThan(100);
      const clone = { taskId: TASK, repoDir: repo, branch };
      expect(notes().map((note) => JSON.parse(note))).toEqual([
        { ...clone, borrows: true },
        { ...clone, borrows: true },
      ]);

      await git(repo, ["checkout", "--quiet", "--orphan", "elsewhere"]);
      await git(repo, ["rm", "-r", "-f", "--quiet", "."]);
      await commit(repo, "elsewhere.txt", "elsewhere\n");
      await git(repo, ["branch", "--quiet", "-D", "main", branch]);
      await git(repo, ["gc", "--quiet", "--prune=now"]);
      await readsWhole(cwd);

      await ownObjects(cwd);
      expect(notes().map((note) => JSON.parse(note))).toEqual([clone, clone]);
      expect(await lentIn(repo)).toEqual([]);
      renameSync(repo, `${repo}-away`);
      await readsWhole(cwd);
    },
  );

  it("takes the work though the project lost the task's branch", async () => {
    const { repo, cwd, branch, bring, brought } = await lost();
    await git(repo, ["branch", "--quiet", "-D", branch]);
    await bring();
    await brought();
    await readsWhole(cwd);
  });

  it("is not begun where its files do not fit on the disk, and is made once they do", async () => {
    const { standing, bring, brought } = await lost();
    const before = await standing();
    free = 5_000_000;
    await expect(bring()).rejects.toThrow(NoRoomForCopy);
    expect(await standing()).toEqual(before);
    free = undefined;
    await bring();
    await brought();
  });

  it("leaves nothing of itself and both its notes, whichever git of its making fails", async () => {
    const { cwd, standing, bring, brought } = await lost();
    let before = await standing();
    let steps = 0;
    let failed = 0;
    for (let at = 1; at === 1 || steps >= at - 1; at++) {
      steps = 0;
      // What runs once the folder stands brings the work into it, and is no part of its making.
      heard = { fails: () => !existsSync(cwd) && ++steps === at };
      const caught = await bring().catch((error: Error) => error);
      heard = undefined;
      if (existsSync(cwd)) {
        // It did without the one that failed, or none did.
        await brought();
        rmSync(cwd, { recursive: true });
        before = await standing();
      } else {
        failed++;
        expect(caught, `failed at step ${at}`).toBeInstanceOf(Error);
        expect(await standing(), `failed at step ${at}`).toEqual(before);
      }
    }
    expect(failed).toBeGreaterThan(10);
    await bring();
    await brought();
  }, 120_000);
});

describe("the room a clone takes", () => {
  const MIB = 1024 ** 2;

  it.each<[string, OwnClone, number, boolean]>([
    ["whole, with the room for its objects and files and as much again", true, 13, true],
    ["whole, with less", true, 11, false],
    ["borrowing, with the room for its files and as much again", "borrows", 7, true],
    ["borrowing, with less", "borrows", 5, false],
  ])("is checked before anything is written: %s", async (_, ownClone, mib, fits) => {
    const free = vi.fn(() => mib * MIB);
    const { paths, repo, start } = await project(ownClone, free);
    await commit(repo, "film.bin", randomBytes(3 * MIB));
    const before = await branchesIn(repo);
    const made = start().then(
      () => undefined,
      (caught: { said?: Parameters<typeof englishOf>[0] }) => caught.said && englishOf(caught.said),
    );
    const words = `needs about ${ownClone === true ? 12 : 6} MB free on its disk, and ${mib} MB is free`;
    expect(await made).toEqual(fits ? undefined : expect.stringContaining(words));
    expect(free).toHaveBeenCalledWith(paths.worktreesDir);
    if (!fits) {
      expect(leftIn(paths.worktreesDir)).toEqual([]);
      expect(await branchesIn(repo)).toEqual(before);
    }
  });
});

describe("the room a partial clone's files take", () => {
  it("counts every file it holds where it lacks another", async () => {
    const { repo } = await project();
    await commit(repo, "film.bin", randomBytes(3_000_000));
    await commit(repo, "page.html", "a page\n");
    await git(repo, ["config", "uploadpack.allowFilter", "true"]);
    await git(repo, ["config", "uploadpack.allowAnySHA1InWant", "true"]);
    const partial = join(scratchDir("infinitary-partial-"), "project");
    const lacking = ["--no-checkout", "--filter=blob:none"];
    await git(repo, ["clone", "--quiet", ...lacking, `file://${repo}`, partial]);
    await git(partial, ["cat-file", "-s", "HEAD:film.bin"]);
    renameSync(repo, `${repo}-away`);
    const ask = asking(partial);
    expect(await ask(["rev-list", "--objects", "--missing=print", "HEAD"])).toMatch(/^\?/m);
    expect(await checkoutBytes(ask, "HEAD")).toBe(3_000_000);
  });
});

describe("a clone stopped while it is made", () => {
  /** What a stopped copy still asks the project: to let go of what it held for the clone. */
  const LETS_GO =
    /^(for-each-ref --format=%\(refname\)|update-ref --stdin delete) refs\/infinitary\/lent\//;

  // Every moment a stop can land on: before the first of the copy's own gits, as each runs, and as each has ended.
  it.each<[string, OwnClone, "started" | "finished"]>([
    ["as a git of a clone with every object runs", true, "started"],
    ["as one has ended", true, "finished"],
    ["as a git of a clone with borrowed objects runs", "borrows", "started"],
    ["as one of those has ended", "borrows", "finished"],
  ])(
    "runs no further and leaves nothing of itself, wherever the stop lands: %s",
    async (_, ownClone, moment) => {
      const { paths, repo, start } = await project(ownClone);
      await git(repo, ["update-ref", "refs/remotes/origin/main", "main"]);
      await git(repo, [...ME, "tag", "-a", "-m", "first", "v1"]);
      const before = {
        refs: await branchesIn(repo),
        config: await git(repo, ["config", "--list"]),
      };
      let steps = 0;
      for (let at = 0; ; at++) {
        const stop = new AbortController();
        const ranOn: string[] = [];
        steps = 0;
        const step = () => {
          steps++;
          if (steps === at) stop.abort();
        };
        const during = async <T>(copy: () => Promise<T>) => {
          heard = {
            started: () => moment === "started" && step(),
            finished: ([, args, options]) => {
              const asked = [...args, options?.input ?? ""].join(" ").trim();
              if (stop.signal.aborted && !LETS_GO.test(asked)) ranOn.push(asked);
              if (moment === "finished") step();
            },
          };
          if (at === 0) stop.abort();
          try {
            return await copy();
          } finally {
            heard = undefined;
          }
        };
        const made = await start({ signal: stop.signal, during }).then(
          ({ cwd }) => cwd,
          (caught: Error) => caught,
        );
        if (typeof made === "string") {
          expect(stop.signal.aborted).toBe(false);
          expect(await git(made, ["status", "--porcelain"])).toBe("");
          break;
        }
        const where = `stopped at step ${at}`;
        expect(made, where).toMatchObject({ name: "AbortError" });
        expect(ranOn, where).toEqual([]);
        expect(leftIn(paths.worktreesDir), where).toEqual([]);
        expect(await branchesIn(repo), where).toEqual(before.refs);
        expect(await git(repo, ["config", "--list"]), where).toBe(before.config);
      }
      expect(steps).toBeGreaterThan(10);
    },
    120_000,
  );

  it("leaves a copy that stood there already as it was", async () => {
    const { repo, start } = await project();
    const { cwd, branch } = await start();
    const note = readFileSync(taskCloneFile(cwd), "utf8");
    const clone = { taskId: TASK, repoDir: repo, branch, cwd, borrows: true } as const;
    await expect(makeTaskClone({ ...clone, signal: AbortSignal.abort() })).rejects.toThrow();
    expect(readFileSync(taskCloneFile(cwd), "utf8")).toBe(note);
    await syncTaskClone(cwd);
  });
});
