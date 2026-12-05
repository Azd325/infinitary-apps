import { describe, expect, it } from "vitest";
import { type StartLook, startWaitOver } from "./windows/automaticStart.ts";

// The alpha's Windows check (release.yml run 47513692339) gave up on task
// INWR-2 after three minutes of this start wait, the PC's own reading short
// of processors at each minute's sweep; its task was created at `created`.
const created = Date.parse("2026-12-05T11:39:01.717Z");
const busy =
  "Waiting for a compatible computer with spare processing capacity to start. Existing work stays where it started. · since Dec 5, 11:39 AM";
// Alpha run 46658410560's start waited for memory alone.
const short =
  "Waiting for a compatible computer with spare memory to start. Existing work stays where it started. · since Dec 1, 1:59 PM";
// Automatic's wait before it has compared any computer.
const uncompared =
  "Waiting for a compatible computer with room to start. Existing work stays where it started. · since Dec 5, 11:39 AM";

/** A look every five seconds, as the journey looks, from `from` for `ms`, each reading `wait`. */
function looks(from: number, ms: number, wait: string | undefined): StartLook[] {
  return Array.from({ length: Math.floor(ms / 5_000) + 1 }, (_, index) => ({
    at: from + index * 5_000,
    wait,
  }));
}

describe("how long the installed journey waits for its Automatic start", () => {
  it("keeps waiting while the PC is short of processors or memory, up to ten minutes", () => {
    expect(startWaitOver(looks(created, 9 * 60_000 + 55_000, busy))).toBeUndefined();
    expect(
      startWaitOver([
        ...looks(created, 4 * 60_000, busy),
        ...looks(created + 4 * 60_000 + 5_000, 5 * 60_000, short),
      ]),
    ).toBeUndefined();
    expect(startWaitOver(looks(created, 10 * 60_000, busy))).toBe(
      `The task did not start within 10 minutes: ${busy}`,
    );
  });

  it("gives any other wait, or none, the three minutes it always had", () => {
    expect(startWaitOver(looks(created, 2 * 60_000 + 55_000, uncompared))).toBeUndefined();
    expect(startWaitOver(looks(created, 3 * 60_000, uncompared))).toBe(
      `The task did not start within 3 minutes of a wait that is not for room: ${uncompared}`,
    );
    expect(startWaitOver(looks(created, 3 * 60_000, undefined))).toBe(
      "The task did not start within 3 minutes of a wait that is not for room: no start wait, and no started line",
    );
    // A room wait between restarts the other wait's three minutes.
    expect(
      startWaitOver([
        ...looks(created, 2 * 60_000, uncompared),
        ...looks(created + 2 * 60_000 + 5_000, 60_000, busy),
        ...looks(created + 3 * 60_000 + 10_000, 2 * 60_000, uncompared),
      ]),
    ).toBeUndefined();
  });
});
