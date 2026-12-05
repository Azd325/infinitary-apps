import { HERE } from "@shared/deviceNames";
import {
  PLACEMENT_DEMANDS,
  PLACEMENT_HELD_WAIT,
  type PlacementRejection,
  placementWait,
} from "@shared/placement";

/**
 * How long the installed journey's Automatic start may wait for room on the
 * PC. Automatic starts the task at a minute's sweep whose fresh reading of
 * the PC has spare processing capacity and memory for it, and the fresh
 * Windows 11 machine shares its processors with Windows' own indexing and
 * scanning and its host with other machines: most alphas waited one sweep
 * or none, and alpha run 47513692339 read it short of processors for more
 * than three minutes.
 */
export const ROOM_WAIT_MS = 10 * 60_000;

/**
 * How long any other wait may last, such as a reading not yet fresh or a
 * check that refuses the PC: no load ends those, so they keep the three
 * minutes the journey always gave its start.
 */
export const OTHER_WAIT_MS = 3 * 60_000;

/** Automatic's words for a wait that only spare room on a computer ends (`placementWait`). */
const ROOM_WAITS = [
  PLACEMENT_HELD_WAIT,
  ...(
    [["cpu-busy"], ["memory-busy"], ["cpu-busy", "memory-busy"]] satisfies PlacementRejection[][]
  ).map(
    (rejections) =>
      placementWait([{ name: HERE.This, rejections, capacity: null }], PLACEMENT_DEMANDS.standard)
        .words,
  ),
];

/** One look at the task before its start: when, and its start wait's line, absent once none shows. */
export type StartLook = { readonly at: number; readonly wait: string | undefined };

/**
 * Why the journey stops waiting for the start after these looks, oldest
 * first, or undefined to look again. A room wait may last `ROOM_WAIT_MS`
 * from the first look; any other wait, or none, ends the wait once it has
 * lasted `OTHER_WAIT_MS` without a room wait between.
 */
export function startWaitOver(looks: readonly StartLook[]): string | undefined {
  const first = looks[0];
  const last = looks.at(-1);
  if (!first || !last) return undefined;
  let otherSince: number | undefined;
  for (const look of looks) {
    const room =
      look.wait !== undefined && ROOM_WAITS.some((words) => look.wait?.startsWith(words));
    otherSince = room ? undefined : (otherSince ?? look.at);
  }
  const said = last.wait ?? "no start wait, and no started line";
  if (otherSince !== undefined && last.at - otherSince >= OTHER_WAIT_MS)
    return `The task did not start within ${OTHER_WAIT_MS / 60_000} minutes of a wait that is not for room: ${said}`;
  if (last.at - first.at >= ROOM_WAIT_MS)
    return `The task did not start within ${ROOM_WAIT_MS / 60_000} minutes: ${said}`;
  return undefined;
}
