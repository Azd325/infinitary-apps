import { rm } from "node:fs/promises";
import { dirname } from "node:path";
import { git } from "./git";

/** Git never waits on a terminal nobody sees. */
export const NO_PROMPT = { GIT_TERMINAL_PROMPT: "0" } as const;

/**
 * What a clone found where the project lives: `empty` when it holds no
 * branch at all, which each caller answers in its own stated way (the home
 * seeds a first commit, a computer that runs work refuses in words).
 */
export type Cloned = { empty: boolean };

/**
 * The one clone of a project from where it lives, on every computer
 * (docs/helper.md, "Its working copies"): a repository made at `dir` that
 * knows `origin`, its default branch read as origin declares it and
 * fetched, every remote step bound by `timeoutMs` with no terminal prompt.
 *
 * `bare` makes a repository with no checkout holding only the default
 * branch, as a computer that runs work keeps one; otherwise every branch
 * and tag arrives and the default branch is checked out and tracks origin,
 * as the home keeps a project's folder. A remote with no branch at all
 * answers `empty: true` with nothing fetched; one with branches but no
 * default branch is refused. A clone that fails removes `dir`.
 */
export async function cloneProject(
  origin: string,
  dir: string,
  options: { bare: boolean; timeoutMs: number },
): Promise<Cloned> {
  const remote = { timeoutMs: options.timeoutMs, env: NO_PROMPT };
  try {
    await git(dirname(dir), ["init", "--quiet", ...(options.bare ? ["--bare"] : []), "--", dir]);
    // "--" so an origin starting with "-" can never be read as a git option.
    await git(dir, ["remote", "add", "--", "origin", origin]);
    const head = await git(dir, ["ls-remote", "--symref", "origin", "HEAD"], remote);
    const name = /^ref: refs\/heads\/(\S+)\s+HEAD$/m.exec(head)?.[1];
    if (!name) {
      if ((await git(dir, ["ls-remote", "--heads", "origin"], remote)) === "")
        return { empty: true };
      throw new Error("The project's origin declares no default branch.");
    }
    if (options.bare) {
      await git(
        dir,
        [
          "fetch",
          "--quiet",
          "--no-tags",
          "origin",
          `+refs/heads/${name}:refs/remotes/origin/${name}`,
        ],
        remote,
      );
      await git(dir, ["symbolic-ref", "HEAD", `refs/heads/${name}`]);
      await git(dir, ["update-ref", `refs/heads/${name}`, `refs/remotes/origin/${name}`]);
    } else {
      await git(dir, ["fetch", "--quiet", "--tags", "origin"], remote);
      await git(dir, ["checkout", "--quiet", "-b", name, "--track", `origin/${name}`]);
    }
    await git(dir, ["symbolic-ref", "refs/remotes/origin/HEAD", `refs/remotes/origin/${name}`]);
    return { empty: false };
  } catch (caught) {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
    throw caught;
  }
}
