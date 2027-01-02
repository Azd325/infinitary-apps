import { copyFile, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { git, taskRemoteName } from "./git";
import { lacking, localFetch } from "./localFetch";
import type { TaskClone } from "./taskCloneFile";
import { lentRefPrefix } from "./workspaceRefs";
import { pathExists } from "./worktreeLink";

/**
 * A task's clone that nothing mounts, since its container or sandbox has a
 * copy of its own inside (`insideCopy.ts`). It reads the project's objects
 * where they are, by git's alternates, and writes none of them to the disk.
 *
 * The project can drop any branch, and its own cleanup then deletes the
 * objects, so the project holds on refs of the clone's own (`lentRefPrefix`)
 * each commit and tree that a ref of the clone names and the project has
 * (`lend`). Every other one is whole in a pack of the clone's own, on top of
 * those: `APART` has each fetch from inside bring it so.
 */

/** Git in one repository, ended with the work it is asked for. */
export type Ask = (args: string[], options?: Parameters<typeof git>[2]) => Promise<string>;

/** Git in the repository at `dir`, ended by `signal`. */
export const asking =
  (dir: string, signal?: AbortSignal): Ask =>
  (args, options) =>
    git(dir, args, { ...options, ...(signal ? { signal } : {}) });

export const ORIGIN_HEAD = "refs/remotes/origin/HEAD";

/**
 * Settings for a fetch into a clone that may borrow. The refs of the project
 * it borrows from are not offered as held, since any of them can go; and what
 * comes stays in the pack it came in, since git writes no loose object that
 * the project has one of, even one no ref there leads to.
 */
export const APART = [
  "-c",
  "core.alternateRefsPrefixes=refs/infinitary/none",
  "-c",
  "fetch.unpackLimit=1",
];

export const gitPath = (path: string) => [
  "rev-parse",
  "--path-format=absolute",
  "--git-path",
  path,
];

/** The file that says whose objects the repository at `gitDir` reads beside its own. */
export const borrowedFrom = (gitDir: string) => join(gitDir, "objects", "info", "alternates");

/** The folders of objects the repository at `gitDir` reads beside its own. */
export async function objectsRead(gitDir: string): Promise<string[]> {
  const file = borrowedFrom(gitDir);
  const named = await readFile(file, "utf8").catch(() => "");
  return lines(named).map((line) => resolve(dirname(dirname(file)), line));
}

/** Has the repository at `gitDir` read the project's objects, where the project is now. */
export async function borrowFrom(gitDir: string, project: Ask): Promise<void> {
  await writeFile(borrowedFrom(gitDir), `${await project(gitPath("objects"))}\n`);
}

const lines = (text: string) => text.split("\n").filter(Boolean);

type Borrowing = {
  gitDir: string;
  /** What the clone has checked out first: its `branch`, or a commit once the project lost that. */
  start: string;
  branch: string;
  names: readonly string[];
};

/**
 * Makes the bare repository at `gitDir` that borrows the project's objects and
 * names what its task needs of them: its own `branch`, the branches `names`
 * and the one `origin` names first, each here and as last fetched, and the
 * tags that `start` holds. Any other comes when it is asked for
 * (`giveToClone`), or from where the project lives. Answers the branches it
 * names.
 */
export async function makeBorrowing(
  project: Ask,
  clone: Ask,
  { gitDir, start, branch, names }: Borrowing,
): Promise<ReadonlySet<string>> {
  const format = await project(["rev-parse", "--show-object-format"]);
  await clone([
    "init",
    "--quiet",
    "--bare",
    ...(format === "sha1" ? [] : [`--object-format=${format}`]),
  ]);
  await borrowFrom(gitDir, project);
  const shallow = await project(gitPath("shallow"));
  if (await pathExists(shallow)) await copyFile(shallow, join(gitDir, "shallow"));
  const first = await project(["symbolic-ref", "--quiet", ORIGIN_HEAD]).catch(() => "");
  const wanted = new Set([...names, first.replace("refs/remotes/origin/", "")]);
  wanted.delete("");
  const own = `refs/heads/${branch}`;
  const patterns = [
    own,
    ...[...wanted].flatMap((name) => [
      `refs/heads/${name}`,
      `refs/remotes/${name}`,
      `refs/remotes/*/${name}`,
    ]),
  ];
  // i18n-exempt: a git format
  const listed = ["for-each-ref", "--format=%(objectname) %(refname)"];
  const found = [
    ...lines(await project([...listed, ...patterns])),
    ...lines(await project([...listed, `--merged=${start}`, "refs/tags"])),
  ].flatMap((line) => {
    const [sha = "", ref = ""] = line.split(" ");
    const apart = ref === ORIGIN_HEAD || ref.startsWith(`refs/remotes/${taskRemoteName("")}`);
    return apart ? [] : [{ sha, ref }];
  });
  await clone(["update-ref", "--stdin"], {
    // i18n-exempt: a git command
    input: found.map(({ sha, ref }) => `create ${ref} ${sha}\n`).join(""),
  });
  return new Set(found.flatMap(({ ref }) => /^refs\/heads\/(.+)/.exec(ref)?.[1] ?? []));
}

/** What the refs of each clone named when the project last held all it needs of them. */
const lent = new Map<string, string>();

/** Has the project hold what the refs of the clone read from `at` name of it, until `takeBackLent`. */
export async function lend(
  clone: Ask,
  at: string,
  { taskId, repoDir }: TaskClone,
  signal?: AbortSignal,
): Promise<void> {
  const prefix = lentRefPrefix(taskId);
  // i18n-exempt: a git format
  const format = "--format=%(objecttype) %(objectname)";
  const named = await clone(["for-each-ref", format]);
  const key = `${repoDir}\0${taskId}`;
  if (lent.get(key) === named) return;
  const of = (type: string) =>
    new Set([...named.matchAll(new RegExp(`^${type} (.+)$`, "gm"))].map(([, id = ""]) => id));
  // No commit holds a tag's own object, and it is small, so the clone has each itself.
  const tags = [...of("tag")];
  if (tags.length)
    await clone(["pack-objects", "--quiet", await clone(gitPath("objects/pack/pack"))], {
      input: tags.map((id) => `${id}\n`).join(""),
    });
  const holds = await asking(repoDir, signal)(["for-each-ref", format, prefix]);
  const ontoHeld = [...holds.matchAll(/^commit (.+)$/gm)].map(([, sha = ""]) => sha);
  // Most refs, such as a project's tags, stand on the one commit the clone started at.
  const onto = ontoHeld.length ? ontoHeld : [await clone(["rev-parse", "HEAD"])];
  const apart = await clone([
    "for-each-ref",
    // i18n-exempt: a git format
    "--format=%(if)%(*objectname)%(then)%(*objectname)%(else)%(objectname)%(end)",
    ...onto.map((sha) => `--no-merged=${sha}`),
  ]);
  const wanted = [...new Set([...onto, ...lines(apart), ...of("tree")])].filter(
    (id) => !holds.includes(id),
  );
  const gone = new Set(await lacking(repoDir, wanted, { signal }));
  const takes = wanted.filter((id) => !gone.has(id)).map((id) => `+${id}:${prefix}${id}`);
  await localFetch(repoDir, at, takes, { signal });
  lent.set(key, named);
}

/** The clone is gone, or borrows no more: the project may let go of what it held for it alone. */
export async function takeBackLent({ taskId, repoDir }: TaskClone): Promise<void> {
  const prefix = lentRefPrefix(taskId);
  lent.delete(`${repoDir}\0${taskId}`);
  const held = lines(await git(repoDir, ["for-each-ref", "--format=%(refname)", prefix]));
  if (held.length)
    await git(repoDir, ["update-ref", "--stdin"], {
      // i18n-exempt: a git command
      input: held.map((ref) => `delete ${ref}\n`).join(""),
    });
}
