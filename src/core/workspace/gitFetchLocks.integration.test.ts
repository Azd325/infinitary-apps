import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, realpathSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { bundleRef, takeBundle } from "./bundles";
import { git } from "./git";
import type * as GitProcess from "./gitProcess";
import { localFetch } from "./localFetch";

// This file chains real git and is not about the utility-QoS clamp (tests/helpers/unclampedQos.ts).
vi.mock("../utilityQos", async (importOriginal) =>
  (await import("../../../tests/helpers/unclampedQos")).unclampedQos(importOriginal),
);

/** Hears each git the app starts, by its arguments, and may answer what follows once it has ended. */
const heard = vi.hoisted(() => ({
  starts: (_: readonly string[]): (() => void) | undefined => undefined,
  /** How git opens an error, which it says in the computer's language. */
  fatal: "fatal: ",
}));
vi.mock("./gitProcess", async (importOriginal) => {
  const real = await importOriginal<typeof GitProcess>();
  return {
    ...real,
    runGitProcess: (...asked: Parameters<typeof real.runGitProcess>) =>
      real
        .runGitProcess(...asked)
        .finally(heard.starts(asked[1]))
        .catch((error: { stderr?: string }) => {
          error.stderr = error.stderr?.replace(/^fatal: /gm, heard.fatal);
          throw error;
        }),
  };
});

/**
 * A fetch the app makes in a project where a stopped git left an empty lock
 * beside a branch, on real repositories (INF-14130: "an empty lock file a
 * stopped git left beside a branch no longer makes every app fetch that
 * writes or prunes that branch fail"). While the lock stays, git fails the
 * first case's fetch with "reference already exists" and the second's with
 * "cannot lock ref" every time, and the app reads no newer version of that
 * branch.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

afterEach(() => {
  heard.starts = () => undefined;
  heard.fatal = "fatal: ";
  vi.restoreAllMocks();
});

/** Git as a person runs it, outside the app. */
function byHand(dir: string, ...args: string[]): string {
  return execFileSync(
    "git",
    [
      ...["-c", "maintenance.auto=false", "-c", "user.name=Lock Test"],
      ...["-c", "user.email=lock@test", "-C", dir, ...args],
    ],
    { encoding: "utf8" },
  ).trim();
}

/** A project cloned from its host with a `main` and a `gone` branch, and the host's folder. */
function clonedProject(): { host: string; project: string } {
  const root = realpathSync(scratchDir("infinitary-fetch-locks-"));
  const [host, project] = [join(root, "host"), join(root, "project")];
  byHand(root, "init", "--quiet", "--initial-branch=main", host);
  byHand(host, "commit", "--quiet", "--allow-empty", "-m", "first");
  byHand(host, "branch", "gone");
  byHand(root, "clone", "--quiet", host, project);
  return { host, project };
}

/** An empty lock beside `ref`, as a git stopped three days ago left it. */
function leftOverLock(project: string, ref: string): string {
  const lock = join(project, ".git", `${ref}.lock`);
  writeFileSync(lock, "");
  const threeDaysAgo = (Date.now() - 3 * DAY_MS) / 1000;
  utimesSync(lock, threeDaysAgo, threeDaysAgo);
  return lock;
}

it("fetches a branch that moved on its host, past an empty lock a stopped git left beside it", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const { host, project } = clonedProject();
  byHand(host, "commit", "--quiet", "--allow-empty", "-m", "second");
  const lock = leftOverLock(project, "refs/remotes/origin/main");
  // The read of a project's newest version before a task starts (`fetchDefaultBranchOnce`).
  await git(
    project,
    ["fetch", "--quiet", "--no-tags", "origin", "+refs/heads/main:refs/remotes/origin/main"],
    { timeoutMs: 30_000, env: { GIT_TERMINAL_PROMPT: "0" } },
  );
  expect(byHand(project, "rev-parse", "refs/remotes/origin/main")).toBe(
    byHand(host, "rev-parse", "main"),
  );
  expect(existsSync(lock)).toBe(false);
});

it("prunes a branch deleted on its host, past an empty lock a stopped git left beside it", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const { host, project } = clonedProject();
  byHand(host, "branch", "--quiet", "-D", "gone");
  const lock = leftOverLock(project, "refs/remotes/origin/gone");
  await git(project, ["fetch", "--quiet", "--prune", "origin"], { timeoutMs: 30_000 });
  expect(byHand(project, "branch", "--remotes", "--format=%(refname)").split("\n")).toEqual([
    "refs/remotes/origin/HEAD",
    "refs/remotes/origin/main",
  ]);
  expect(existsSync(lock)).toBe(false);
});

const NO_COMMIT = "0".repeat(40);
/** A commit no repository here has. */
const MISSING = "1".repeat(40);

/** The refs of a project the app removes while others are at work, one of each kind. */
const OTHERS = [
  "refs/heads/inf/other",
  "refs/infinitary/clone/other/work",
  "refs/infinitary/kept/other",
  "refs/remotes/origin/other",
];

/** Writes a ref by hand, as of no commit: what a git reads that opens one just removed. */
function writeRef(gitFolder: string, ref: string, id = NO_COMMIT): void {
  mkdirSync(dirname(join(gitFolder, ref)), { recursive: true });
  writeFileSync(join(gitFolder, ref), `${id}\n`);
}

/** The ways work arrives in the project, each opening every ref there: what it brought, and what it was asked for. */
function arrivals(host: string, project: string) {
  const brought = (ref: string, of: string) => ({
    brought: byHand(project, "rev-parse", ref),
    asked: byHand(host, "rev-parse", of),
  });
  return {
    "a task's work from its clone": async (at: number) => {
      const work = byHand(host, "rev-parse", "HEAD");
      await localFetch(project, host, [`+${work}:refs/infinitary/clone/own/${at}`]);
      return brought(`refs/infinitary/clone/own/${at}`, "HEAD");
    },
    "the branches of the project's host": async () => {
      await git(project, ["fetch", "--quiet", "--no-tags", "origin"]);
      return brought("refs/remotes/origin/main", "HEAD");
    },
    "a branch another computer bundled": async (at: number) => {
      const file = join(project, "..", `${at}.bundle`);
      const { sha, bundle } = await bundleRef(host, "refs/heads/main", ["HEAD~1"], file);
      if (!sha || !bundle) throw new Error("expected a bundle");
      const to = `refs/infinitary/received/${at}`;
      await takeBundle(project, file, bundle, "refs/heads/main", to, sha);
      return brought(to, "HEAD");
    },
  };
}

/** A project with the repositories its work comes from, and no cleanup: it packs refs away from their files. */
function sharedProject() {
  const { host, project } = clonedProject();
  byHand(project, "config", "maintenance.auto", "false");
  return { host, project, refs: join(project, ".git"), from: arrivals(host, project) };
}

/**
 * Tasks share one project, so one task's refs go while another's work is
 * brought in. Git lists the refs and then opens each: one gone by then reads
 * as of no commit, as its file holding an id of zeros does. So the refs here
 * hold that while a git that opens them all runs, and are gone once it ended:
 * every set of four kinds, all at once and one after another.
 */
it("brings what it was asked for, whichever of the project's other refs go meanwhile", async () => {
  const { host, project, refs, from } = sharedProject();
  const head = byHand(project, "rev-parse", "HEAD");
  const wrong: string[] = [];
  let at = 0;
  for (let set = 0; set < 2 ** OTHERS.length; set++) {
    const going = OTHERS.filter((_, kind) => set & (1 << kind));
    const inTurn = going.map((ref) => [ref]);
    for (const turns of going.length > 1 ? [[going], inTurn] : [[going]])
      for (const [what, bring] of Object.entries(from)) {
        for (const ref of OTHERS) writeRef(refs, ref, head);
        byHand(host, "commit", "--quiet", "--allow-empty", "-m", `work ${++at}`);
        // Each of the gits that open every ref meets its own share of them.
        const left = new Map(["fetch", "verify", "--all"].map((each) => [each, [...turns]]));
        heard.starts = (args) => {
          const now = [...left].find(([each]) => args.includes(each))?.[1].shift() ?? [];
          for (const ref of now) writeRef(refs, ref);
          return () => {
            for (const ref of now) rmSync(join(refs, ref));
          };
        };
        const said = await bring(at).catch((error: Error) => ({
          brought: error.message,
          asked: "",
        }));
        heard.starts = () => undefined;
        if (said.brought !== said.asked)
          wrong.push(`${what}, without ${turns.join(" then ")}: ${said.brought}`);
      }
  }
  expect(wrong).toEqual([]);
}, 60_000);

it.each(["Schwerwiegend: ", "致命错误："])(
  "brings it past a removed ref where git says %s",
  async (fatal) => {
    const { host, project, refs, from } = sharedProject();
    heard.fatal = fatal;
    const [other = ""] = OTHERS;
    let at = 0;
    for (const bring of Object.values(from)) {
      byHand(host, "commit", "--quiet", "--allow-empty", "-m", `work ${++at}`);
      writeRef(refs, other);
      heard.starts = (args) =>
        ["fetch", "--all"].some((each) => args.includes(each))
          ? () => rmSync(join(refs, other), { force: true })
          : undefined;
      const { brought, asked } = await bring(at);
      expect(brought).toBe(asked);
    }
    expect(byHand(project, "for-each-ref", other)).toBe("");
  },
);

it("still stops at a ref whose commit is missing, or that stays unreadable", async () => {
  const { host, refs, from } = sharedProject();
  const passed: string[] = [];
  let at = 0;
  for (const ref of OTHERS)
    for (const id of [MISSING, NO_COMMIT, "no commit's id"])
      for (const [what, bring] of Object.entries(from)) {
        byHand(host, "commit", "--quiet", "--allow-empty", "-m", `work ${++at}`);
        writeRef(refs, ref, id);
        let opened = 0;
        heard.starts = (args) => {
          if (args.includes("fetch") || args.includes("--all")) opened++;
          return undefined;
        };
        const said = await bring(at).then(
          () => "",
          (error: Error) => error.message,
        );
        if (!said.includes(`bad object ${ref}`) || opened !== 1)
          passed.push(`${what}, ${ref} of ${id}, asked ${opened} times: ${said}`);
        rmSync(join(refs, ref));
      }
  expect(passed).toEqual([]);
}, 30_000);

it("brings a host's other branches when one is removed there meanwhile, and leaves none out unsaid", async () => {
  const { host, project, from } = sharedProject();
  const bring = from["the branches of the project's host"];
  const refs = join(host, ".git");
  byHand(host, "commit", "--quiet", "--allow-empty", "-m", "newer");
  let turns = 1;
  writeRef(refs, "refs/heads/other");
  heard.starts = (args) =>
    args.includes("fetch") && turns-- > 0
      ? () => rmSync(join(refs, "refs/heads/other"))
      : undefined;
  const { brought, asked } = await bring();
  expect(brought).toBe(asked);
  heard.starts = () => undefined;
  for (const id of [MISSING, NO_COMMIT]) {
    writeRef(refs, "refs/heads/other", id);
    await expect(bring()).rejects.toThrow(`not our ref ${id}`);
    rmSync(join(refs, "refs/heads/other"));
  }
  expect(byHand(project, "for-each-ref", "refs/remotes/origin/other")).toBe("");
});
