import { describe, expect, it, vi } from "vitest";
import {
  completionBody,
  endTurn,
  fakeCrewmate,
  fakeCrewTimersEachTest,
  intentOf,
  reboot,
  SETTLE_MERGE,
  setup,
  tick,
} from "../../../tests/helpers/crewHarness";
import {
  APPROVED,
  approved,
  cleanFacts,
  conflict,
  editPolicies,
  kept,
  REPAIRED,
} from "../../../tests/helpers/crewHarnessGit";
import { standingApproval } from "../../../tests/helpers/settleHarness";
import { type ForgeChange, ForgeError, type ForgePull, unconfirmedMerge } from "../forge";
import { TaskService } from "../tasks/taskService";
import { createChangeDelivery } from "./changeDelivery";
import { Ticker } from "./ticker";

// This file chains real git and is not about the utility-QoS clamp, so what
// the product spawns runs at this run's own priority (tests/helpers/unclampedQos.ts).
vi.mock("../utilityQos", async (importOriginal) =>
  (await import("../../../tests/helpers/unclampedQos")).unclampedQos(importOriginal),
);

fakeCrewTimersEachTest();

// Intent: the outside request #4003. A crewmate stopped its task into the backlog so that the
// change would wait for its live verification, and the approval given before the stop merged it at
// the end of that same turn, or while the task waited there. The rule, in one sentence: once a
// task's crewmate or its review stops it, no merge approval given before the stop merges it,
// whatever happens next, until the captain clicks Merge again. INF-2114's choice stays: a move to
// the backlog by the captain or the first mate keeps the approval, and it may merge there.

type H = Awaited<ReturnType<typeof approved>>;
type By = "crewmate" | "review";
const STOP = {
  why: "The change needs its live verification before it merges",
  until: "the live verification of the pull request has passed",
  owner: "firstmate" as const,
};

const NEXT_CLICK =
  "nothing merges, even once it starts again, until the captain clicks Merge on its merge card.";

/** The stop as each of the two makes it, and what its receipt says. */
async function stop(
  h: Pick<H, "supervisor" | "specs" | "taskId">,
  by: By = "crewmate",
): Promise<string> {
  const said =
    by === "review"
      ? h.supervisor.hostOps.crewStop(h.taskId, { by, review: "M-9", ...STOP }).text
      : await h.specs.at(-1)?.onReport?.("Stopping to hold the merge.", undefined, {
          stop: STOP,
        } as never);
  await tick();
  return typeof said === "string" ? said : JSON.stringify(said);
}

/** Minutes of the app's own tick, which runs each approval whose wait is due. */
function clock(supervisor: H["supervisor"]) {
  const ticker = new Ticker({
    now: () => Date.now(),
    timers: { repeat: () => 0, cancel: () => {} },
  });
  supervisor.watch.startWatchdog(ticker);
  return async (minutes: number) => {
    for (let n = 0; n < minutes; n += 1) {
      vi.setSystemTime(Date.now() + 60_000);
      ticker.tick();
      await tick();
    }
  };
}

const start = async (supervisor: H["supervisor"], taskId: string) => {
  const answer = await supervisor.starts.startQueuedNow(taskId, {
    basis: { reason: "the verification can run now" },
  } as never);
  await tick();
  return answer;
};

const work = (h: Pick<H, "supervisor" | "taskId">) =>
  h.supervisor.steer.steerCrewmate(h.taskId, "bring it up to date");

/** An approval the app gave itself on a task that merges on its own, held by a conflict. */
async function appKept() {
  const h = await approved();
  h.forge.refuse = new ForgeError("refused", conflict);
  await editPolicies(h, { autonomy: true });
  await vi.waitFor(() => expect(h.authorization()?.waiting).toMatchObject({ on: "conflict" }));
  expect(h.authorization()).toMatchObject({ status: "standing", issuer: "autonomy" });
  h.forge.refuse = undefined;
  return h;
}

/** The same task on a project that merges in the captain's own batches. */
async function batched() {
  const h = await approved();
  h.repos.configure(h.tasks.get(h.taskId)?.repoId as string, { delivery: "queue-pr" });
  await editPolicies(h, { delivery: "queue-pr" });
  await work(h);
  await h.emit("Ready to merge in the batch");
  await endTurn(h.crewmate, h.taskId);
  const card = h.cards().find((shown) => shown.title === "Ready to merge in the batch");
  if (!card) throw new Error("no merge card");
  return { ...h, card };
}

/** A task that merges into the project's own folder, its first turn running. */
async function local(automatic: boolean) {
  const crewmate = fakeCrewmate();
  const at = setup(crewmate);
  vi.mocked(at.workspace.taskWorkStatus).mockResolvedValue({ dirty: false, unlandedCommits: 1 });
  const { taskId } = await at.supervisor.intake.commission({
    title: "Ship it",
    intent: intentOf("done work"),
    shape: { rigor_ask: "quick" },
  });
  await tick();
  vi.spyOn(at.supervisor.facts, "taskAutonomy").mockReturnValue(automatic);
  const card = (title: string) => at.cards().find((shown) => shown.title === title);
  return {
    ...at,
    crewmate,
    taskId,
    card,
    show: async (title: string) => {
      await at.specs.at(-1)?.onCard?.({
        requiredActions: [],
        title,
        body: completionBody("<p>The work is ready to merge.</p><p>The meter reads true.</p>"),
        actions: [{ id: "land", label: "Merge", default: true, effect: SETTLE_MERGE }],
      });
      await tick();
    },
    click: (title: string) => at.supervisor.cardActions.act(card(title)?.id as string, "merge"),
  };
}

/** The app opened again on the same saved data, its kept approvals resumed as at every start. */
async function restarted(h: H) {
  await h.supervisor.disposeAll();
  const tasks = new TaskService({ db: h.db, strict: true });
  const delivery = createChangeDelivery({
    tasks,
    repos: h.repos,
    forgeFor: () => h.forge,
    validateRange: async () => {},
    lineageFacts: async () => cleanFacts,
  });
  const crewmate = fakeCrewmate();
  const supervisor = reboot(
    { paths: h.paths, db: h.db, workspace: h.workspace },
    vi.fn(async () => crewmate),
    {
      repos: h.repos,
      tasks,
      mergePullRequest: (id, guard, beforeDispatch) =>
        delivery.merges.merge(id, guard, beforeDispatch),
      mergeReview: (id, reviewId, guard) => delivery.reviews.mergeReview(id, reviewId, guard),
      reviewGate: (id, reviewId) => delivery.reviews.reviewGate(id, reviewId),
      readPull: (id, number, mergeTask, place) =>
        delivery.merges.pullState(id, number, mergeTask, place),
      checkCi: (id) => delivery.checks.readForOffer(id),
    },
  );
  supervisor.setFirstmateHooks({ notifyOp: vi.fn(), retryConverse: vi.fn() });
  supervisor.overrides.resumeCrewStops();
  supervisor.settling.kept.resumeMergeAuthorizations();
  await tick();
  return { supervisor, crewmate, tasks };
}

/** The merge card put up again and the captain's click on it. */
async function clickAgain(h: H) {
  await work(h);
  await h.emit("Ready to merge again");
  await endTurn(h.crewmate, h.taskId);
  const card = h.cards().find((shown) => shown.title === "Ready to merge again");
  if (!card) throw new Error("no new merge card");
  h.supervisor.cardActions.act(card.id, "merge");
  await tick();
}

const ISSUERS = ["captain", "app"] as const;
const WAITS = ["nothing but the turn", "checks", "a conflict"] as const;
const PLACES = ["at work", "already in the backlog"] as const;

describe("a crew stop ends the merge approval given before it (#4003)", () => {
  // Bounded check: every combination of who stops, whose approval, what it waits on, where the
  // task was and whether the app restarts, each on the real settle owners over the host stand-in,
  // through the stopping turn's end, half an hour in the backlog, a start and that turn's end.
  // Integration budget (docs/test-cohorts.md): 48 sequences, each on a fresh kept merge fixture,
  // 26 s on a loaded Mac; five times is 130 s.
  it("merges nothing until a new click, over every stop, approval, wait, place and restart", async () => {
    const broken: string[] = [];
    let cases = 0;
    for (const by of ["crewmate", "review"] as const)
      for (const issuer of ISSUERS)
        for (const wait of WAITS)
          for (const place of PLACES)
            for (const restart of [false, true]) {
              cases += 1;
              const name = `${by} stops, ${issuer}'s approval waits on ${wait}, ${place}${restart ? ", restart" : ""}`;
              const h = issuer === "captain" ? await kept() : await appKept();
              const merged = (when: string) => {
                if (h.forge.merges.length > 0) broken.push(`${name}: merged ${when}`);
                return h.forge.merges.length > 0;
              };
              if (wait === "checks") h.forge.states = ["pending"];
              if (wait === "a conflict") h.forge.refuse = new ForgeError("refused", conflict);
              await work(h);
              if (place === "already in the backlog")
                h.supervisor.hostOps.runTaskOp(h.taskId, "unqueue-task");
              await stop(h, by);
              const held = h.authorization();
              if (held?.status !== "revoked" || !held.holds)
                broken.push(`${name}: the approval read ${held?.status} at the stop`);
              await endTurn(h.crewmate, h.taskId);
              h.forge.states = ["success"];
              h.forge.refuse = undefined;
              let { supervisor, crewmate } = h as Pick<H, "supervisor" | "crewmate">;
              if (restart) ({ supervisor, crewmate } = await restarted(h));
              const minutes = clock(supervisor);
              await minutes(30);
              if (!merged("in the backlog")) {
                await start(supervisor, h.taskId);
                await endTurn(crewmate, h.taskId);
                await minutes(15);
                if (!merged("after a start") && !restart) {
                  await clickAgain(h);
                  await minutes(5);
                  if (h.forge.merges.length !== 1)
                    broken.push(`${name}: a new click merged ${h.forge.merges.length} times`);
                }
              }
              await supervisor.disposeAll();
            }
    expect(cases).toBe(48);
    expect(broken).toEqual([]);
  }, 130_000);

  it("says so in the receipt and in one line on the record", async () => {
    for (const [by, why] of [
      ["crewmate", "its crewmate stopped the task"],
      ["review", "its review stopped the task"],
    ] as const) {
      const h = await kept();
      await work(h);
      const told = await stop(h, by);
      expect(told).toContain("moved to the backlog with your stop");
      expect(told).toContain("The stop ended the merge approval it had: nothing merges");
      await endTurn(h.crewmate, h.taskId);
      const lines = h.tasks.timeline(h.taskId).map((event) => event.text);
      expect(lines.filter((line) => line.includes(why))).toEqual([
        `The captain's kept merge approval ended: ${why}.`,
      ]);
      await h.supervisor.disposeAll();
    }
  });

  it("says nothing of a merge where the task had no approval", async () => {
    const h = await approved();
    await work(h);
    expect(await stop(h)).not.toContain("merge");
    await h.supervisor.disposeAll();
  });

  it("ends the approval of a task someone already moved to the backlog, and says the stop did not move it", async () => {
    for (const mover of ["captain", "firstmate"] as const) {
      const h = await kept();
      h.forge.states = ["pending"];
      await work(h);
      if (mover === "captain") h.supervisor.hostOps.runTaskOp(h.taskId, "unqueue-task");
      else
        h.supervisor.hostOps.moveToBacklog(
          h.taskId,
          { actor: "firstmate", via: "tool", decision: null } as never,
          "Something else comes first",
        );
      expect(h.authorization()).toMatchObject({ status: "standing" });
      const told = await stop(h);
      expect(told).toContain("already waits in the backlog, so the stop did not move it");
      expect(told).toContain("The stop ended the merge approval it had");
      expect(h.authorization()).toMatchObject({ status: "revoked", holds: true });
      await h.supervisor.disposeAll();
    }
  });

  it("ends the approval waiting for the task's second pull request too", async () => {
    const h = await approved();
    const own = h.forge.pull.bind(h.forge);
    h.forge.pull = async (number: number): Promise<ForgePull> =>
      number === 8
        ? {
            number,
            state: "open",
            merged: false,
            headSha: REPAIRED,
            base: "main",
            readiness: "clean",
            branch: "fm/task-next",
            headRepo: "o/r",
            title: "fix: label the meter",
          }
        : own(number);
    h.forge.putIn = async (_change: ForgeChange, headSha: string) => {
      h.forge.merges.push(headSha);
      return { sha: `squash-${headSha}` };
    };
    h.forge.states = ["pending"];
    await work(h);
    await h.declare({ pull: 8 });
    const review = h.tasks.get(h.taskId)?.delivery?.mergeReviews?.find((item) => item.number === 8);
    if (!review) throw new Error("the second pull request was not read");
    h.supervisor.cardActions.act(h.card.id, "merge");
    await tick();
    const front = h.authorization();
    if (!front) throw new Error("the first approval was not kept");
    const second = standingApproval({
      id: "approval-second",
      generation: front.generation + 1,
      at: Date.now(),
      target: { ...front.target, prNumber: 8, branch: "fm/task-next" },
      review,
      approvedHead: REPAIRED,
    });
    h.tasks.delivery.recordPermissionRecords(h.taskId, {
      mergeAuthorization: { ...front, queued: [second] },
    });
    await stop(h);
    expect(h.authorization()).toMatchObject({ status: "revoked", holds: true });
    expect(h.authorization()?.queued).toBeUndefined();
    await endTurn(h.crewmate, h.taskId);
    h.forge.states = ["success"];
    const minutes = clock(h.supervisor);
    await minutes(30);
    await start(h.supervisor, h.taskId);
    await endTurn(h.crewmate, h.taskId);
    await minutes(15);
    expect(h.forge.merges).toEqual([]);
    await h.supervisor.disposeAll();
  });

  it("calls off a merge clicked earlier in the stopping turn", async () => {
    const h = await approved();
    await work(h);
    h.supervisor.cardActions.act(h.card.id, "merge");
    await tick();
    expect(await stop(h)).toContain(`The stop ended the merge approval it had: ${NEXT_CLICK}`);
    await endTurn(h.crewmate, h.taskId);
    await clock(h.supervisor)(30);
    expect(h.forge.merges).toEqual([]);
    await h.supervisor.disposeAll();
  });

  // The app keeps no approval for a local merge: one waiting for the turn is all there is to end.
  it("calls off a local merge waiting for the stopping turn, which merges only on a new click", async () => {
    for (const asker of ["captain", "app"] as const)
      for (const by of ["crewmate", "review"] as const) {
        const name = `${asker}'s merge, ${by} stops`;
        const h = await local(asker === "app");
        const land = vi.mocked(h.workspace.landTaskWork);
        await h.show("Ready to merge here");
        if (asker === "captain") {
          await endTurn(h.crewmate, h.taskId);
          await work(h);
          h.click("Ready to merge here");
        }
        await tick();
        expect(h.tasks.get(h.taskId)?.pendingSettle, name).toMatchObject({ actor: asker });
        expect(await stop(h, by), name).toContain(
          `The stop called off the merge that had not gone out yet: ${NEXT_CLICK}`,
        );
        await endTurn(h.crewmate, h.taskId);
        await clock(h.supervisor)(30);
        await start(h.supervisor, h.taskId);
        await h.show("Ready to merge after the start");
        await endTurn(h.crewmate, h.taskId);
        await clock(h.supervisor)(15);
        expect(land, name).not.toHaveBeenCalled();
        const again = await h.supervisor.settling.settle.settleTaskDetailed(h.taskId, "land");
        expect(again.text, name).toContain(
          `merge approval ended because its ${by} stopped the task, so the captain decides the merge`,
        );
        expect(
          h.card("Ready to merge after the start")?.actions.map((action) => action.id),
          name,
        ).toContain("merge");
        h.click("Ready to merge after the start");
        await vi.waitFor(() => expect(land, name).toHaveBeenCalledTimes(1));
        await h.supervisor.disposeAll();
      }
  });

  // A review may stop a task at rest while its merge runs the last checks before it goes in.
  it("stops a local merge clicked before its review's stop, between the turn's end and the merge going in", async () => {
    const h = await local(false);
    const land = vi.mocked(h.workspace.landTaskWork);
    await h.show("Ready to merge here");
    await endTurn(h.crewmate, h.taskId);
    let receipt = "";
    const landed: string[] = [];
    land.mockImplementation(async (_work, beforeDispatch) => {
      if (!receipt) receipt = await stop(h, "review");
      const refusal = beforeDispatch?.("a".repeat(40));
      if (refusal) throw new Error(refusal);
      landed.push("main");
      return { mode: "fast-forward" as const, into: "main" };
    });
    h.click("Ready to merge here");
    await vi.waitFor(() => expect(h.supervisor.settling.locks.holder(h.taskId)).toBeUndefined());
    expect(land).toHaveBeenCalledTimes(1);
    expect(landed).toEqual([]);
    expect(receipt).toContain(
      `The stop called off the merge that had not gone out yet: ${NEXT_CLICK}`,
    );
    expect(h.tasks.get(h.taskId)?.delivery?.mergeStop).toMatchObject({ by: "review", holds: true });
    await start(h.supervisor, h.taskId);
    await h.show("Ready to merge after the start");
    await endTurn(h.crewmate, h.taskId);
    h.click("Ready to merge after the start");
    await vi.waitFor(() => expect(landed).toEqual(["main"]));
    await h.supervisor.disposeAll();
  });

  // The captain's recorded words pass asking first with no click, and put the change in line from
  // the open merge card where the project merges in batches.
  it.each(["at work", "already in the backlog"] as const)(
    "ends the captain's words that let it merge without asking, given before the stop, for a task %s",
    async (place) => {
      const h = await batched();
      // An approved change waits in line for its batch, so only a refusal answers at once.
      const settle = () =>
        Promise.race([
          h.supervisor.settling.settle
            .settleTaskDetailed(h.taskId, "merge-pr")
            .then((answer) => answer.text),
          vi.waitFor(() => {
            expect(h.authorization()).toBeDefined();
            return "approved on the captain's words";
          }),
        ]);
      const { overrides } = h.supervisor;
      const words = "Merge it once the checks pass, no need to ask me.";
      h.supervisor.cardActions.replyToCard(h.card.id, words);
      const declare = (from: string, holds: ("asks-first" | "checks" | "decisions")[]) => {
        vi.setSystemTime(Date.now() + 1_000);
        const cited = overrides.citedCaptainWords(h.taskId, from);
        return cited.ok
          ? overrides.declareOverride(h.taskId, { ...cited, holds, until: "task" })
          : cited;
      };
      expect(declare(h.card.id, ["asks-first", "decisions"])).toMatchObject({ ok: true });
      await work(h);
      if (place === "already in the backlog")
        h.supervisor.hostOps.runTaskOp(h.taskId, "unqueue-task");
      vi.setSystemTime(Date.now() + 1_000);
      expect(await stop(h)).toContain("The captain's earlier words no longer let it merge");
      expect(h.tasks.get(h.taskId)?.delivery?.override).toMatchObject({ holds: ["decisions"] });
      expect(h.tasks.timeline(h.taskId).map((event) => event.text)).toContain(
        "Your words no longer pass asking first on this task: its crewmate stopped the task.",
      );
      await endTurn(h.crewmate, h.taskId);
      const held = async (when: string) => {
        expect(await settle(), when).toContain("is not yours to do");
        // Recording the same words again, from wherever they are kept, is no new yes.
        for (const from of ["standing", h.card.id, "standing"])
          expect(declare(from, ["asks-first"]), `${when}, from ${from}`).toMatchObject({
            ok: false,
            text: expect.stringContaining("stopped it after the captain gave those words"),
          });
        expect(declare("standing", ["decisions"])).toMatchObject({ ok: true });
        expect(declare("standing", ["asks-first"])).toMatchObject({ ok: false });
        expect(await settle(), when).toContain("is not yours to do");
        expect(h.authorization(), when).toBeUndefined();
      };
      await held("while stopped");
      await start(h.supervisor, h.taskId);
      await endTurn(h.crewmate, h.taskId);
      await held("after a start");
      // Words given after the stop are a new yes.
      h.supervisor.cardActions.replyToCard(h.card.id, "It is verified: merge it now.");
      expect(declare(h.card.id, ["asks-first", "decisions"])).toMatchObject({ ok: true });
      expect(await settle()).toBe("approved on the captain's words");
      expect(h.authorization()).toMatchObject({ fromWords: true });
      await h.supervisor.disposeAll();
    },
  );

  it("says a merge may still go in when the batch carrying the change had sent it", async () => {
    for (const [name, sent, told] of [
      ["in the host's own merge queue", { queued: APPROVED }, true],
      ["sent and not confirmed", { unconfirmed: { head: APPROVED } }, true],
      ["sent at an earlier version", { unconfirmed: { head: REPAIRED } }, false],
      ["still checked", {}, false],
    ] as const) {
      const h = await batched();
      await work(h);
      const repo = h.repos.get(h.tasks.get(h.taskId)?.repoId as string);
      if (!repo) throw new Error("no project");
      const open = {
        branch: "infinitary/batch",
        head: APPROVED,
        base: "main0001",
        since: 1,
        members: [{ taskId: h.taskId, head: APPROVED, branch: "fm/task", title: "Meter" }],
        ...sent,
      };
      vi.spyOn(h.repos, "get").mockReturnValue({
        ...repo,
        batch: { ...repo.batch, open },
      } as never);
      const receipt = await stop(h);
      expect(receipt.includes("had already gone to the project's host"), name).toBe(told);
      await h.supervisor.disposeAll();
    }
  });

  it("never sends again a merge that left before the stop, and says it may still go in", async () => {
    const h = await approved();
    h.forge.refuse = unconfirmedMerge("GitHub took the merge and its result could not be read");
    h.supervisor.cardActions.act(h.card.id, "merge");
    await vi.waitFor(() => expect(h.authorization()?.waiting?.on).toBe("outcome"));
    h.forge.refuse = undefined;
    await work(h);
    const told = await stop(h);
    expect(told).toContain("had already gone to the project's host before the stop");
    await endTurn(h.crewmate, h.taskId);
    const minutes = clock(h.supervisor);
    await minutes(30);
    expect(h.forge.sends).toBe(1);
    // It lands after all: the record says so, and nothing was sent a second time.
    h.forge.merged = true;
    await minutes(30);
    expect(h.forge.sends).toBe(1);
    expect(h.tasks.timeline(h.taskId).some((event) => /merged/i.test(event.text))).toBe(true);
    await h.supervisor.disposeAll();
  });

  it("gives the app's own merge its card's button back, and merges on that click alone", async () => {
    const h = await appKept();
    await work(h);
    await stop(h);
    await endTurn(h.crewmate, h.taskId);
    await start(h.supervisor, h.taskId);
    await endTurn(h.crewmate, h.taskId);
    await clock(h.supervisor)(30);
    expect(h.forge.merges).toEqual([]);
    const card = h.cards().find((shown) => shown.id === h.card.id);
    expect(card?.actions.map((action) => action.id)).toContain("merge");
    h.supervisor.cardActions.act(h.card.id, "merge");
    await vi.waitFor(() => expect(h.forge.merges).toEqual([APPROVED]));
    await h.supervisor.disposeAll();
  });

  // No approval stood to end, so only the merge gate holds a merge asked for after the stop.
  it("keeps the first mate and the app from merging a stopped task that merges on its own", async () => {
    const h = await approved();
    await work(h);
    await stop(h);
    await endTurn(h.crewmate, h.taskId);
    await editPolicies(h, { autonomy: true });
    await tick();
    await clock(h.supervisor)(10);
    expect(
      await h.supervisor.settling.settle.settleTask(h.taskId, "merge-pr", true, "firstmate"),
    ).toContain("is not yours to do: its crewmate stopped it until the live verification");
    expect(h.forge.merges).toEqual([]);
    await h.supervisor.disposeAll();
  });

  // A build before this one recorded the stop and left the approval standing.
  it("ends at the app's start an approval an earlier build left standing under a stop", async () => {
    const h = await kept();
    const approval = h.authorization();
    await work(h);
    await stop(h);
    await endTurn(h.crewmate, h.taskId);
    h.tasks.delivery.recordPermissionRecords(h.taskId, {
      mergeAuthorization: approval,
      override: { words: "Merge it.", holds: ["asks-first"], until: "task", at: approval?.at ?? 0 },
    });
    const { supervisor, tasks } = await restarted(h);
    await clock(supervisor)(15);
    expect(h.forge.merges).toEqual([]);
    expect(tasks.get(h.taskId)?.delivery?.mergeAuthorization).toMatchObject({
      status: "revoked",
      holds: true,
    });
    expect(tasks.get(h.taskId)?.delivery?.override).toBeUndefined();
    await supervisor.disposeAll();
  });

  it("keeps the approval through the first mate's own move to the backlog, which may merge there", async () => {
    const h = await kept();
    await work(h);
    h.supervisor.hostOps.moveToBacklog(
      h.taskId,
      { actor: "firstmate", via: "tool", decision: null } as never,
      "Something else comes first",
    );
    await endTurn(h.crewmate, h.taskId);
    await vi.waitFor(() => expect(h.forge.merges).toEqual([APPROVED]));
    await h.supervisor.disposeAll();
  });
});
