import { saidPart } from "@shared/i18n/said";
import { SaidError } from "@shared/i18n/saidError";
import { DISK_BRAKE_FLOOR_BYTES } from "../placed/diskBrakeWindow";
import type { Ask } from "./borrowedClone";
import { NO_LAZY_FETCH } from "./git";
import { gigabytes } from "./landingRehearsal";

/** A copy of a project would leave its disk full, so none of it was written. */
export class NoRoomForCopy extends SaidError {
  constructor(need: number, free: number) {
    super(saidPart("projectsCopyNeedsRoom", { need: gigabytes(need), free: gigabytes(free) }));
  }
}

/**
 * Refuses a copy of `bytes` before it writes anything where too little is
 * free. It leaves as much again as it writes, up to the space below which the
 * app stops what fills a disk, so a small project still starts on a small disk.
 */
export function requireRoom(bytes: number, free: number): void {
  const need = bytes + Math.min(bytes, DISK_BRAKE_FLOOR_BYTES);
  if (need > free) throw new NoRoomForCopy(need, free);
}

/** All a repository's folder of objects takes on its disk, what no ref leads to and what a cut-off git left included. */
export async function storeBytes(ask: Ask): Promise<number> {
  const counted = await ask(["count-objects", "-v"]);
  // count-objects answers sizes in KiB.
  const sizes = counted.matchAll(/^(?:size|size-pack|size-garbage): (\d+)$/gm);
  return [...sizes].reduce((sum, [, kib]) => sum + Number(kib), 0) * 1024;
}

/** What the objects that `revisions` lead to take in the repository that holds them. One a partial clone lacks is not fetched to be counted. */
export async function reachedBytes(ask: Ask, revisions: readonly string[]): Promise<number> {
  const count = ["rev-list", "--objects", "--disk-usage", "--missing=allow-any"];
  return Number(await ask([...count, ...revisions]));
}

/**
 * What a commit's files take once checked out. Of a partial clone's, each file it lacks is passed
 * over, as `reachedBytes` does, and all of them are where it lacks their folders.
 */
export async function checkoutBytes(ask: Ask, commit: string): Promise<number> {
  const env = NO_LAZY_FETCH;
  // i18n-exempt: a git format
  const list = (fact: string) => ask(["ls-tree", "-r", `--format=%(${fact})`, commit], { env });
  // It answers no sizes at all where one file is missing, which cat-file passes over.
  const sizes = await list("objectsize")
    .catch(async () => {
      const input = await list("objectname");
      return ask(["cat-file", "--buffer", "--batch-check=%(objectsize)"], { env, input });
    })
    .catch(() => "");
  return sizes.split("\n").reduce((sum, size) => sum + (Number(size) || 0), 0);
}
