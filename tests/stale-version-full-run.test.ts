import { execFile, execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { delimiter, dirname, join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it, vi } from "vitest";
import { BATCH_GENERATORS } from "../scripts/batch-regenerate.ts";
import { LEFT_MAIN_REF } from "../scripts/stale-version.ts";
import { nextRunId, repository, scratch, standIn } from "./helpers/pushedBranch";
import { loadYamlFile, root, workflowString, workflowValue } from "./helpers/releaseWorkflows";
import { provideSetsid, stepCommand } from "./helpers/stepShell";

/**
 * The full Linux run a change sent back by its batch owes (verify.yml with
 * `linux_only`) writes a version's stale generated files again and tries once
 * more, as the branch check does: INF-25099's run 53246019379 failed four jobs
 * only on two files its batch writes (docs/testing/stale-generated-files.md).
 *
 * The rule: a job whose check failed passes only when its branch is built on a
 * batch's or practice version, the batch's generators then changed a file, and
 * what failed passes with it. A bounded check of both kinds of job, over every
 * pairing of what asked for the run, where the branch is built, whether a
 * generated file is stale and what else is wrong. Each step is read from the
 * workflow and the actions and runs in a one-commit checkout of a scratch
 * origin; only pnpm is a stand-in, which compares the file with its source.
 */
vi.setConfig({ testTimeout: 60_000 });

type Step = {
  id?: string;
  name?: string;
  if?: string;
  run?: string;
  uses?: string;
  with?: Record<string, string>;
  shell?: string;
  env?: Record<string, string>;
  "working-directory"?: string;
  "continue-on-error"?: boolean | string;
};
type Action = {
  inputs?: Record<string, { default?: string }>;
  runs: { steps: Step[] };
};
const verify = loadYamlFile(".github/workflows/verify.yml") as {
  jobs: Record<string, { steps: Step[] }>;
};
const CHECKOUT = "Application Support/firstmate";

/** The steps of each kind of job from its first try to the last one that can answer it. */
const JOBS = {
  "the code checks": {
    job: "lane",
    first: "check",
    until: (step: Step) => step.run === "pnpm lint:adherence",
  },
  "a test group": {
    job: "linux-tests",
    first: "tests",
    until: (step: Step) => step.name === "Keep the test times",
  },
};
const stepsOf = ({ job, first, until }: (typeof JOBS)[keyof typeof JOBS]) => {
  const steps = verify.jobs[job]?.steps ?? [];
  return steps.slice(
    steps.findIndex(({ id }) => id === first),
    steps.findIndex(until),
  );
};

const SOURCE = "src/words.txt";
const MADE = "docs/made.txt";
// A file the confirm finds in this project, whose scripts the scratch project runs.
const TEST = "tests/stale-version-full-run.test.ts";
type Wrong = "nothing" | "a broken test" | "an error no test is named for";

async function fullRun(
  kind: keyof typeof JOBS,
  {
    from = "a version",
    stale = true,
    wrong = "nothing",
    linuxOnly = true,
    earlier = false,
    merged = false,
  }: {
    from?: "a version" | "main";
    stale?: boolean;
    wrong?: Wrong;
    linuxOnly?: boolean;
    /** Whether the machine kept a checkout in which an earlier request's branch was built on a version. */
    earlier?: boolean;
    /** Whether the batch merged, and its branch went, while the first try ran. */
    merged?: boolean;
  },
) {
  const { git, commit, dir, env: gitEnv } = scratch();
  const write = (path: string, text: string) => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  };
  const project = (path: string, text: string) => write(join(dir, "work", path), text);

  // The project: a file made from a source, by a generator that reads where the branch left main, as the review
  // fingerprints' does, and the scripts the steps run, each of them this project's own.
  project(".gitattributes", `${MADE} linguist-generated\n`);
  project(MADE, "one\n");
  for (const script of BATCH_GENERATORS) project(script, "");
  project(
    "scripts/generate-contract.ts",
    `import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
execFileSync("git", ["merge-base", "HEAD", "origin/main"]);
writeFileSync(${JSON.stringify(MADE)}, readFileSync(${JSON.stringify(SOURCE)}));
`,
  );
  for (const script of ["scripts/stale-version.ts", "scripts/batch-confirm.ts"])
    project(
      script,
      `import { spawnSync } from "node:child_process";
process.exit(spawnSync(process.execPath, [${JSON.stringify(join(root, script))}, ...process.argv.slice(2)], { stdio: "inherit" }).status ?? 1);
`,
    );
  project(
    "scripts/batch-failures.mjs",
    `export * from ${JSON.stringify(join(root, "scripts/batch-failures.mjs"))};\n`,
  );
  const left = commit(SOURCE, "one\n");
  if (from === "a version") git("checkout", "-q", "-b", "infinitary-batch/7");
  else git("checkout", "-q", "-b", "inf/sent-back");
  if (!stale) project(MADE, "two\n");
  const reworded = commit(SOURCE, "two\n");
  if (from === "a version") git("checkout", "-q", "-b", "inf/sent-back");
  const head = commit("own.txt", wrong);
  git("push", "-q", "origin", "--all");
  for (const allowed of ["allowAnySHA1InWant", "allowFilter"])
    execFileSync("git", ["config", `uploadpack.${allowed}`, "true"], {
      cwd: join(dir, "origin.git"),
      env: gitEnv,
    });

  // actions/checkout's own: one commit, no branch.
  const checkout = join(dir, CHECKOUT);
  mkdirSync(checkout, { recursive: true });
  const checked = (...args: string[]) =>
    execFileSync("git", args, { cwd: checkout, env: gitEnv, encoding: "utf8" }).trim();
  checked("init", "-q");
  checked("remote", "add", "origin", `file://${join(dir, "origin.git")}`);
  checked("fetch", "-q", "--no-tags", "--depth=1", "origin", head);
  checked("checkout", "-q", "--detach", head);
  if (earlier) checked("update-ref", LEFT_MAIN_REF, head);

  // pnpm: each check compares the made file with its source, and notes what it sees of the checkout's history.
  const bin = join(dir, "bin");
  const tries = join(dir, "tries");
  write(
    join(bin, "pnpm"),
    `#!${process.execPath}
const { execFileSync, spawnSync } = require("node:child_process");
const { appendFileSync, readFileSync } = require("node:fs");
const main = spawnSync("git", ["rev-parse", "--verify", "--quiet", "refs/remotes/origin/main"]).status === 0;
const commits = execFileSync("git", ["rev-list", "--count", "HEAD"], { encoding: "utf8" }).trim();
const base = process.env.CHANGE_BASE ? "a base" : "no base";
appendFileSync(${JSON.stringify(tries)}, \`\${process.argv[2]}: \${commits} commit, \${main ? "main" : "no main"}, \${base}\\n\`);
const wrong = readFileSync("own.txt", "utf8");
const again = process.argv.includes(${JSON.stringify(TEST)});
const failed = readFileSync(${JSON.stringify(MADE)}, "utf8") !== readFileSync(${JSON.stringify(SOURCE)}, "utf8") || wrong === "a broken test";
// An error that came with the whole group alone, such as a worker that ended.
const lost = wrong === "an error no test is named for" && !again;
if (failed) console.log(" FAIL  |unit| ${TEST} > reads the made file");
console.log(" Test Files  " + (failed ? "1 failed (1)" : "1 passed (1)"));
if (lost) console.log("     Errors  1 error");
process.exit(failed || lost ? 1 : 0);
`,
  );
  chmodSync(join(bin, "pnpm"), 0o755);
  provideSetsid(bin);

  // GitHub's record of the batch's checks, which outlives its branch.
  const batchRun = {
    id: nextRunId(),
    head_sha: reworded,
    head_branch: "infinitary-batch/7",
    head_repository: { full_name: repository },
  };
  const started = [
    { name: "Merge batch · Batch checks / Merge batch · Read the batch", conclusion: "success" },
  ];
  const github = await standIn({ runs: merged ? [{ run: batchRun, jobs: started }] : [] });
  const temp = join(dir, "temp");
  mkdirSync(temp);
  const files = {
    GITHUB_ENV: join(dir, "github-env"),
    GITHUB_OUTPUT: join(dir, "github-output"),
    GITHUB_STEP_SUMMARY: join(dir, "github-summary"),
  };
  const jobEnv: Record<string, string> = {};
  const given = (file: string): Record<string, string> =>
    Object.fromEntries(
      readFileSync(file, "utf8")
        .split("\n")
        .filter(Boolean)
        .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)]),
    );
  let said = "";
  const contexts = {
    matrix: { lane: "linux-checks" },
    runner: { temp },
    github: { event_name: "workflow_dispatch", token: "token", ref_name: "inf/sent-back" },
  };

  /** One step as GitHub runs it: whether it passed, and its outputs. */
  const ran = async (
    step: Step,
    known: Record<string, unknown>,
    actionPath = "",
  ): Promise<{ passed: boolean; outputs: Record<string, string> }> => {
    const valued = (values: Record<string, string> = {}) =>
      Object.fromEntries(
        Object.entries(values).map(([name, value]) => [name, workflowString(value, known)]),
      );
    if (step.uses) {
      const folder = step.uses.replace(`./${CHECKOUT}/`, "");
      const action = loadYamlFile(`${folder}/action.yml`) as Action;
      const inputs = {
        ...Object.fromEntries(
          Object.entries(action.inputs ?? {}).map(([name, input]) => [name, input.default ?? ""]),
        ),
        ...valued(step.with),
      };
      for (const inner of action.runs.steps)
        if (!(await ran(inner, { ...contexts, inputs }, join(root, folder))).passed)
          return { passed: false, outputs: {} };
      return { passed: true, outputs: {} };
    }
    for (const file of Object.values(files)) writeFileSync(file, "");
    const script = join(dir, "step.sh");
    writeFileSync(script, step.run ?? "");
    const [program = "", ...args] = stepCommand(step.shell, script);
    const passed = await promisify(execFile)(program, args, {
      cwd: join(dir, workflowString(step["working-directory"] ?? CHECKOUT, known)),
      env: {
        ...gitEnv,
        PATH: [bin, gitEnv.PATH].join(delimiter),
        GITHUB_ACTIONS: "true",
        GITHUB_ACTION_PATH: actionPath,
        GITHUB_API_URL: github.url,
        GITHUB_REPOSITORY: repository,
        GITHUB_SHA: head,
        RUNNER_TEMP: temp,
        PRACTICE_LIST_PAUSE_SECONDS: "0",
        ...files,
        ...jobEnv,
        ...valued(step.env),
      },
    }).then(
      ({ stdout, stderr }) => {
        said += stdout + stderr;
        return true;
      },
      ({ stdout, stderr }: { stdout: string; stderr: string }) => {
        said += stdout + stderr;
        return false;
      },
    );
    Object.assign(jobEnv, given(files.GITHUB_ENV));
    return { passed, outputs: given(files.GITHUB_OUTPUT) };
  };

  const inputs = { linux_only: linuxOnly };
  // The request's first job, whose check of the version fetched the project's branches.
  git("clone", "-q", "--no-checkout", join(dir, "origin.git"), join(temp, "requested-version"));
  const noted = verify.jobs.request?.steps.find(({ id }) => id === "main");
  const asked = linuxOnly && noted ? (await ran(noted, { ...contexts, inputs })).outputs : {};
  if (merged) {
    git("push", "-q", "origin", `${reworded}:refs/heads/main`);
    git("push", "-q", "origin", "--delete", "infinitary-batch/7");
  }
  const needs = { request: { outputs: asked } };
  const steps: Record<string, unknown> = { install: { outcome: "success" } };
  let failed = false;
  for (const step of stepsOf(JOBS[kind])) {
    const known = { ...contexts, inputs, needs, steps };
    const status = { success: !failed, failure: failed, always: true, cancelled: false };
    if (!workflowValue(step.if ?? "success()", known, status)) continue;
    const { passed, outputs } = await ran(step, known);
    if (step.id) steps[step.id] = { outcome: passed ? "success" : "failure", outputs };
    const goesOn = workflowString(String(step["continue-on-error"] ?? false), known) === "true";
    if (!passed && !goesOn) failed = true;
  }
  return {
    passed: !failed,
    tries: existsSync(tries) ? readFileSync(tries, "utf8").trim().split("\n") : [],
    made: readFileSync(join(checkout, MADE), "utf8"),
    head: checked("rev-parse", "HEAD") === head,
    version: reworded,
    left,
    said,
  };
}

describe("a full Linux run on a version with a stale generated file", () => {
  const kinds = Object.keys(JOBS) as (keyof typeof JOBS)[];
  const cases = kinds.flatMap((kind) =>
    (["a version", "main"] as const).flatMap((from) =>
      [true, false].flatMap((stale) =>
        (["nothing", "a broken test", "an error no test is named for"] as const)
          // The code checks run whole again, so no error of theirs is lost.
          .filter((wrong) => kind === "a test group" || wrong !== "an error no test is named for")
          .flatMap((wrong) =>
            [true, false].map((linuxOnly) => {
              const firstPasses = !stale && wrong === "nothing";
              const again =
                linuxOnly &&
                from === "a version" &&
                stale &&
                wrong !== "an error no test is named for";
              return {
                kind,
                from,
                stale,
                wrong,
                linuxOnly,
                again,
                passes: firstPasses || (again && wrong === "nothing"),
              };
            }),
          ),
      ),
    ),
  );

  it.each(cases)(
    "in $kind, built on $from, stale file $stale, $wrong wrong, Linux-only $linuxOnly: passes $passes",
    async ({ kind, from, stale, wrong, linuxOnly, again, passes }) => {
      const run = await fullRun(kind, { from, stale, wrong, linuxOnly });
      expect(run.passed, run.said).toBe(passes);
      // The code checks run once more; a group's failed file runs the confirm's three rounds, or until one fails.
      const more = !again ? 0 : kind === "a test group" && wrong === "nothing" ? 3 : 1;
      // Every try reads the same checkout: one commit, no main and no base to measure from.
      const command = kind === "a test group" ? "test" : "check";
      expect(run.tries, run.said).toEqual(
        new Array(1 + more).fill(`${command}: 1 commit, no main, no base`),
      );
      expect(run.made).toBe(again || !stale ? "two\n" : "one\n");
      expect(run.head).toBe(true);
      expect(
        run.said.includes(
          `::notice title=Generated files written again::This branch is built on ${run.version}. A check failed as pushed; the generators its batch runs then changed ${MADE}, so what failed runs again.`,
        ),
      ).toBe(again);
      // The base step says which of the branch check's steps a version leaves to its batch; this run leaves it none.
      expect(run.said).not.toContain("title=Checked");
    },
  );

  // Seen on a trial of this run: the batch merged five minutes before pnpm check failed.
  it.each(kinds)(
    "in %s, still tries again when the batch merged while the first try ran",
    async (kind) => {
      const run = await fullRun(kind, { merged: true });
      expect(run.passed, run.said).toBe(true);
      expect(run.made).toBe("two\n");
      expect(run.said).toContain(`::This branch is built on ${run.version}.`);
    },
  );

  // A self-hosted machine keeps its checkout, and the ref the base step leaves in it, from one request to the next.
  it.each(kinds)(
    "in %s, still fails on a branch built on main after an earlier request's branch on a version",
    async (kind) => {
      const run = await fullRun(kind, { from: "main", earlier: true });
      expect(run.passed, run.said).toBe(false);
      expect(run.tries).toHaveLength(1);
      expect(run.made).toBe("one\n");
    },
  );
});
