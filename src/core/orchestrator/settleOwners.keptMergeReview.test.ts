/**
 * A kept merge held by a review the host requires (INF-8759 piece 1,
 * docs/forge.md, "A review the host requires"), as the settle owners hold
 * it: the merge card's words while the review is still owed, the click
 * waiting on that review, the task resting on its reviewers, and the timed
 * read merging the approved version once the host reads it clean.
 * Each case drives a real CrewSupervisor through the crew harness
 * (tests/helpers/crewHarness.ts); the kept merge fixture
 * (tests/helpers/crewHarnessGit.ts) is a real project folder.
 */

import type { TaskRecord } from "@shared/tasks";
import { MERGE_WORDS } from "@shared/vocabulary";
import { workPostureLabel } from "@shared/workPosture";
import { describe, expect, it, vi } from "vitest";
import { fakeCrewTimersEachTest, tick } from "../../../tests/helpers/crewHarness";
import { APPROVED, approved } from "../../../tests/helpers/crewHarnessGit";
import { ForgeError } from "../forge";
import { Ticker } from "./ticker";

/** GitHub's answer to a merge its branch rules hold for an approving review. */
const REVIEW_REFUSAL =
  "GitHub answered 405 to PUT /repos/o/r/pulls/7/merge: At least 1 approving review is required by reviewers with write access.";

// This file chains real git and is not about the utility-QoS clamp, so what
// the product spawns runs at this run's own priority (tests/helpers/unclampedQos.ts).
vi.mock("../utilityQos", async (importOriginal) =>
  (await import("../../../tests/helpers/unclampedQos")).unclampedQos(importOriginal),
);

fakeCrewTimersEachTest();

describe("a kept merge held by a review the host requires (INF-8759)", () => {
  // INF-8759's approved plan, piece 1: "At green, the merge button reads
  // Merge once approved while the fact is required", "a kept merge held by
  // a review waits on a new review wait, read every 5 minutes. It merges at
  // the approved version once the host reads it clean", and "that task
  // rests under Waiting on others, its word naming the reviewers".
  it("offers Merge once approved, waits on the named reviewer after the click, and merges the approved version once the host reads it clean", async () => {
    const h = await approved();
    const ticker = new Ticker({
      now: () => Date.now(),
      timers: { repeat: () => 0, cancel: () => {} },
    });
    h.supervisor.watch.startWatchdog(ticker);
    h.forge.readiness = "blocked";
    h.forge.review = { state: "required", waitsOn: [{ name: "alice" }] };
    await h.checkService.checks.readForOffer(h.taskId);
    expect(h.tasks.get(h.taskId)?.delivery?.pullReview).toMatchObject({
      state: "required",
      head: APPROVED,
      waitsOn: [{ name: "alice" }],
    });
    const merge = () =>
      h.supervisor.cards
        .get(h.card.id)
        ?.actions.find((action) => action.effect?.kind === "merge" && !action.passes);
    expect(merge()?.label).toBe(MERGE_WORDS.onceApproved);

    // The host refuses the click's merge for the review it still waits on.
    h.forge.refuse = new ForgeError("refused", REVIEW_REFUSAL);
    h.supervisor.cardActions.act(h.card.id, "merge");
    await vi.waitFor(() =>
      expect(h.authorization()).toMatchObject({
        status: "standing",
        waiting: { on: "review", head: APPROVED },
      }),
    );
    h.forge.refuse = undefined;
    expect(h.forge.merges).toEqual([]);
    const posture = h.supervisor.postures.workPosture(h.tasks.get(h.taskId) as TaskRecord);
    expect(posture).toMatchObject({ state: "idle", outside: "@alice" });
    expect(workPostureLabel(posture)).toContain("@alice");

    const retryAt = h.authorization()?.retryAt ?? 0;
    // Read again every 5 minutes, never sooner.
    expect(retryAt - Date.now()).toBeGreaterThan(4 * 60_000);
    expect(retryAt - Date.now()).toBeLessThanOrEqual(5 * 60_000);
    vi.setSystemTime(retryAt + 1);
    ticker.tick();
    await tick();
    // Still owed: nothing merges, and the wait stands.
    expect(h.forge.merges).toEqual([]);
    await vi.waitFor(() => expect(h.authorization()?.retryAt).toBeGreaterThan(retryAt));

    h.forge.readiness = "clean";
    h.forge.review = undefined;
    vi.setSystemTime((h.authorization()?.retryAt ?? 0) + 1);
    ticker.tick();
    await vi.waitFor(() => expect(h.forge.merges).toEqual([APPROVED]));
    // The quiet was the review's: the idle crewmate was never nudged.
    expect(h.crewmate.promptCalls).toHaveLength(1);
    await h.supervisor.disposeAll();
  });

  // The rule the captain's merge card rests on (INF-8759): a merge goes only
  // after the click and the host's approval, at the approved version.
  it("never merges a version pushed while the review is owed", async () => {
    const h = await approved();
    const ticker = new Ticker({
      now: () => Date.now(),
      timers: { repeat: () => 0, cancel: () => {} },
    });
    h.supervisor.watch.startWatchdog(ticker);
    h.forge.readiness = "blocked";
    h.forge.review = { state: "changes-requested", changesBy: [{ name: "bob" }] };
    await h.checkService.checks.readForOffer(h.taskId);
    // The host refuses the click's merge for the review it still waits on.
    h.forge.refuse = new ForgeError("refused", REVIEW_REFUSAL);
    h.supervisor.cardActions.act(h.card.id, "merge");
    await vi.waitFor(() => expect(h.authorization()?.waiting?.on).toBe("review"));
    h.forge.refuse = undefined;
    const posture = h.supervisor.postures.workPosture(h.tasks.get(h.taskId) as TaskRecord);
    expect(posture).toMatchObject({ outside: "@bob", review: { state: "changes" } });
    h.forge.headSha = "pushedlater0";
    h.forge.readiness = "clean";
    h.forge.review = undefined;
    vi.setSystemTime((h.authorization()?.retryAt ?? 0) + 1);
    ticker.tick();
    // The pushed version is not the approved one: it waits for the crewmate
    // to declare it, and nothing merges.
    await vi.waitFor(() =>
      expect(h.authorization()).toMatchObject({
        status: "standing",
        waiting: { on: "repair", head: APPROVED },
      }),
    );
    expect(h.forge.merges).toEqual([]);
    await h.supervisor.disposeAll();
  });
});
