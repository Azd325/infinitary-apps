import { spawnSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { unnamedErrors } from "./batch-failures.mjs";
import { regenerate } from "./batch-regenerate.ts";
import { errorLine } from "./github-errors.ts";
import { changeBase, git } from "./review-records.ts";

/**
 * One more try for what failed in the branch check of a branch built on a
 * batch's or practice version, which can hold a stale copy of a generated
 * file (docs/testing/stale-generated-files.md). `pnpm check` (check.ts) and
 * the tests a change reaches (unit-repeats.ts) call it, and any other step,
 * such as the browser tests, runs its script through it as its shell:
 *
 *   shell: setsid --wait node scripts/stale-version.ts bash -e {0}
 *
 * A step that reads the branch from another checkout, as languages-on-main.sh
 * does merged onto main, names it first: `--in <checkout>` runs the program,
 * and the generators, there.
 *
 * A job that runs what failed in later steps of its own, as verify.yml's
 * `linux_only` run does (.github/actions/write-stale-again), names no program:
 * `--write` writes the files again and fails when nothing may run again.
 *
 * `setsid` gives a step that runs tests its own session (docs/testing/step-own-session.md).
 */

/**
 * Where a branch built on a version left main, kept by the base step
 * (.github/actions/change-base): the test jobs hide origin/main from their
 * tests before they run, and the generators read the review records since.
 */
export const LEFT_MAIN_REF = "refs/infinitary/left-main";

const MAIN_REF = "refs/remotes/origin/main";

function commitAt(root: string, ref: string): string | undefined {
  try {
    return git(root, ["rev-parse", "--verify", "--quiet", ref]).trim();
  } catch {
    return undefined;
  }
}

/**
 * The batch or practice version the branch check measures this branch from
 * (`CHANGE_BASE`; docs/testing.md, "A pushed branch"), undefined when that is
 * where the branch left main.
 */
function versionBuiltOn(root: string): { version: string; leftMain: string } | undefined {
  const version = process.env.CHANGE_BASE;
  const leftMain = commitAt(root, LEFT_MAIN_REF) ?? changeBase(root);
  return version && leftMain && version !== leftMain ? { version, leftMain } : undefined;
}

/**
 * Runs `work` with the history and main's ref a test job took from its
 * checkout, then takes both away again, so a second try reads the same
 * checkout as the first.
 */
function withHistory<T>(root: string, leftMain: string, work: () => T): T {
  if (commitAt(root, MAIN_REF)) return work();
  const shallow = resolve(root, git(root, ["rev-parse", "--git-path", "shallow"]).trim());
  const ended = readFileSync(shallow);
  rmSync(shallow);
  git(root, ["update-ref", MAIN_REF, leftMain]);
  try {
    return work();
  } finally {
    git(root, ["update-ref", "-d", MAIN_REF]);
    writeFileSync(shallow, ended);
  }
}

/** The generated files a version held stale, now written again in this checkout, and that version. */
export type Rewritten = { version: string; files: string[] };

/**
 * Writes the generated files of the version this branch is built on again in
 * `root`, as its batch will. Undefined when the branch is built on none, when
 * a test started this check, when no file changed, or when a generator failed.
 *
 * `branch` is the branch's own checkout. One merged onto main cannot tell
 * whether the branch is built on a version: where it leaves main is main
 * itself, never the commit the branch left, so every branch would seem to be.
 */
export function rewriteStale(root: string, branch = root): Rewritten | undefined {
  // Vitest's workers and what they start carry VITEST. A test that runs a real
  // check here (tests/checks-mode.test.ts) would write the files under the
  // tests beside it, and this job's own second try would find none to change.
  if (process.env.VITEST) return undefined;
  const built = versionBuiltOn(branch);
  if (!built) return undefined;
  try {
    const files = withHistory(root, built.leftMain, () => regenerate(root));
    return files.length ? { version: built.version, files } : undefined;
  } catch (error) {
    console.error(`The generators did not finish: ${error instanceof Error ? error.message : error}`);
    return undefined;
  }
}

/**
 * The failures left after one more try. Only a failure asks for this, since
 * the generators take about 40 seconds and most versions hold no stale copy.
 * When they change nothing, nothing runs again: a second try would hide a
 * failure that comes now and then.
 */
export function onceRewritten<T>(
  failed: readonly T[],
  what: string,
  again: (failed: readonly T[]) => T[],
  rewrite: () => Rewritten | undefined,
): T[] {
  const rewritten = failed.length ? rewrite() : undefined;
  if (!rewritten) return [...failed];
  const still = again(failed);
  noteRewritten(
    rewritten,
    `${failed.length} ${what}(s) failed as pushed`,
    `and ${failed.length - still.length} of those ${what}s passed`,
  );
  return still;
}

function noteRewritten({ version, files }: Rewritten, failed: string, then: string): void {
  const note = `This branch is built on ${version}. ${failed}; the generators its batch runs then changed ${files.join(", ")}, ${then}. The batch writes these files itself, so leave them out of this branch (docs/testing/stale-generated-files.md).`;
  console.log(
    process.env.GITHUB_ACTIONS === "true" ? `::notice title=Generated files written again::${note}` : note,
  );
}

/**
 * Writes the files again after a job's check failed in an earlier step, and
 * says whether what failed may run once more. `log` is the failed tests' own:
 * an unhandled error it names no test file for would be lost, since only the
 * files it names run again.
 */
function mayRunAgain(root: string, log: string | undefined): boolean {
  const refuse = (problem: string) => {
    console.error(errorLine(`${problem}, so nothing runs again and the failure stands.`, { title: "No second try" }));
    return false;
  };
  const unnamed = log === undefined ? 0 : unnamedErrors(readFileSync(log, "utf8"));
  if (unnamed > 0) return refuse(`The tests' log names no test file for ${unnamed} unhandled error(s)`);
  const rewritten = rewriteStale(root);
  if (!rewritten)
    return refuse(
      "This branch is built on no batch's or practice version, or the generators its batch runs changed no file",
    );
  noteRewritten(rewritten, "A check failed as pushed", "so what failed runs again");
  return true;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const words = process.argv.slice(2);
  const branch = process.cwd();
  if (words[0] === "--write") process.exit(mayRunAgain(branch, words[1]) ? 0 : 1);
  const checkout = words[0] === "--in" ? resolve(words.splice(0, 2)[1] ?? "") : branch;
  const [program = "", ...args] = words;
  const run = () => {
    const result = spawnSync(program, args, { cwd: checkout, stdio: "inherit" });
    if (result.error) console.error(`${program}: ${result.error.message}`);
    return result.status === 0 ? [] : [result.status ?? 1];
  };
  const [status = 0] = onceRewritten(run(), "step", run, () => rewriteStale(checkout, branch));
  process.exitCode = status;
}
