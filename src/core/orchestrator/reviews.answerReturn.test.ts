import { execFileSync } from "node:child_process";
import { describe, expect, it, vi } from "vitest";
import {
  fakeCrewmate,
  fakeCrewTimersEachTest,
  intentOf,
  reportTurn,
  reviewTurn,
  setup,
  tick,
} from "../../../tests/helpers/crewHarness";
import { gitRepo } from "../../../tests/helpers/crewHarnessGit";
import { CLOSE_CARD_TOOL, EMIT_CARD_TOOL } from "../pi/cardTool";
import { bindTool } from "../session/tools";
import type { CrewmateSpec } from "./crewSession";
import { REVIEW_HANDOFF_NEXT, REVIEW_NEW_HEAD_NEXT } from "./reportWakes";

// This file chains real git and is not about the utility-QoS clamp, so what
// the product spawns runs at this run's own priority (tests/helpers/unclampedQos.ts).
vi.mock("../utilityQos", async (importOriginal) =>
  (await import("../../../tests/helpers/unclampedQos")).unclampedQos(importOriginal),
);

fakeCrewTimersEachTest();

// INF-9867: on Dec 6 review INF-9846 returned findings on INF-9808, whose
// one warning's fix was to hand another task's coordination to the first
// mate. INF-9808 answered with needs_firstmate and no commit; nothing had
// changed, so the host returned nothing to the reviewer, the first mate was
// told the host owns re-review handoffs, and both sides waited until the
// captain asked. The captain's words: "start a separate investigation + plan
// for how we avoid the fault that stalled our repair here"; its approved plan
// chose that the host returns such a report to the reviewer once per verdict.
const F1 = {
  id: "F1",
  severity: "warning" as const,
  file: "src/core/orchestrator/batchRepair.ts",
  line: 214,
  text: "The held batch's coordination with the other repair belongs to the first mate, not this change.",
  action: "auto-fix" as const,
};
const HAND_OVER =
  "F1 needs the other repair steered, which only the first mate can do; nothing to commit here.";
const AGAIN = "Still waiting on the code pass before the live proof; nothing new to commit.";

type Event = "call" | "ask" | "closing" | "checkBack" | "reverdict";

/** A Careful builder whose open review returned F1 at its committed head. */
async function reviewedBuilder(options: { card?: boolean } = {}) {
  const repo = gitRepo();
  const builder = fakeCrewmate();
  const reviewer = fakeCrewmate();
  // A background job of the builder's, as the job registry reports it.
  const job = { running: false };
  const env = setup(builder, {
    routedModel: { provider: "openai-codex", id: "gpt-5.5" },
    crewmates: [reviewer],
    hasRunningJobs: () => job.running,
  });
  const { supervisor, tasks, repos, workspace, specs } = env;
  const { repo: view } = await repos.setup({ kind: "adopt", path: repo.dir, name: repo.name });
  repos.configure(view.id, { delivery: "direct-pr" });
  const { taskId } = await supervisor.intake.commission({
    title: "Keep a held batch's fixes in one repair set",
    intent: intentOf("Repair the held batch"),
    repoId: view.id,
    shape: { rigor_ask: "reviewed" },
  });
  await tick();
  await reportTurn(builder, taskId, "The repair set is committed.");
  const head = execFileSync("git", ["-C", repo.dir, "rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim();
  vi.mocked(workspace.branchHead).mockResolvedValue(head);
  const { taskId: reviewId } = await supervisor.intake.commission({
    title: "Review",
    intent: intentOf("Repair the held batch"),
    shape: { review_of: taskId },
  });
  await tick();
  // The reviewer's own Review finding card, put up in its verdict's turn.
  if (options.card)
    await bindTool(EMIT_CARD_TOOL, specs[1] as CrewmateSpec).run({
      title: "Review of the repair set",
      body: "<p>Who coordinates the other repair?</p>",
      actions: [
        { id: "first-mate", label: "The first mate", default: true },
        { id: "builder", label: "This change" },
      ],
    });
  await reviewTurn({ tasks, specs }, reviewer, 1, reviewId, "F1 needs a hand-over.", {
    code: "findings",
    findings: [F1],
  });
  const handoffs = (crew: ReturnType<typeof fakeCrewmate>, stage: string) =>
    [...crew.promptCalls, ...vi.mocked(crew.steer).mock.calls.map(([text]) => text)].filter(
      (text) => text.startsWith("Host handoff from") && text.includes(stage),
    );
  const builderTurn = async () => {
    const turns = builder.promptCalls.length;
    await supervisor.steer.steerCrewmate(taskId, "Say where F1 stands.");
    await vi.waitFor(() => expect(builder.promptCalls).toHaveLength(turns + 1));
  };
  // A fix handoff starts the builder's turn; a later report needs a turn of its own.
  let inTurn = true;
  /** One builder report of the given kind, ending its turn. */
  const builderReports = async (kind: Exclude<Event, "reverdict">, text: string) => {
    if (!inTurn) await builderTurn();
    inTurn = false;
    if (kind === "call") await specs[0]?.onReport?.(text);
    if (kind === "ask") await specs[0]?.onReport?.(text, undefined, { needsFirstmate: text });
    if (kind === "checkBack")
      await specs[0]?.onReport?.(text, undefined, {
        checkBack: { minutes: 20, waitingFor: "the other repair's checks" },
      });
    await reportTurn(builder, taskId, text);
    await tick();
  };
  const reverdict = async () => {
    await reviewTurn({ tasks, specs }, reviewer, 1, reviewId, "F1 still stands.", {
      code: "findings",
      findings: [F1],
    });
    inTurn = true;
  };
  return {
    ...env,
    repo,
    head,
    reviewId,
    reviewer,
    builder,
    rereads: () => handoffs(reviewer, REVIEW_HANDOFF_NEXT.reread),
    fixes: () => handoffs(builder, "Auto-fix findings"),
    builderReports,
    reverdict,
    job,
    closeReviewCard: async () => {
      const card = env.cardStore.listOpen().find((entry) => entry.taskId === reviewId);
      if (!card) throw new Error("no review card is up");
      await bindTool(CLOSE_CARD_TOOL, specs[1] as CrewmateSpec).run({ card_id: card.id });
      await tick();
    },
  };
}

describe("a builder's no-commit answer to its review's findings (INF-9867)", () => {
  it("returns to the reviewer once at the same version, and a second report wakes the first mate instead", async () => {
    const env = await reviewedBuilder();
    try {
      const { ops, sorts, tasks, reviewId } = env;
      expect(env.fixes()).toHaveLength(1);

      const before = ops.length;
      await env.builderReports("ask", HAND_OVER);
      // The reviewer reads the answer at the version its verdict read.
      expect(env.rereads()).toHaveLength(1);
      expect(env.rereads()[0]).toContain(`at ${env.head}: ${HAND_OVER}`);
      expect(tasks.get(reviewId)?.delivery?.headSha).toBe(env.head);
      // The first mate still hears the hand-over, told the host returned it.
      const asked = ops.slice(before).filter((line) => line.includes(HAND_OVER));
      expect(asked).toHaveLength(1);
      // A relay made mid-turn says the turn's end returns it; that end then
      // returns it and sends no second wake.
      expect(asked[0]).toContain(REVIEW_NEW_HEAD_NEXT.due);

      const second = ops.length;
      await env.builderReports("call", AGAIN);
      expect(env.rereads()).toHaveLength(1);
      expect(sorts.at(-1)?.rule).toBe("review-reread");
      expect(ops.slice(second)).toEqual([expect.stringContaining(REVIEW_NEW_HEAD_NEXT.spent)]);
    } finally {
      env.repo.dispose();
    }
  });

  // A report naming a check-back says its work still runs (its gate keeps the
  // builder moving), as do a turn's closing words while a job runs: neither is
  // the answer, so the verdict's one return waits for a report that is.
  it("returns no check-back report, nor closing words while its work moves, and returns the next report", async () => {
    const env = await reviewedBuilder();
    try {
      await env.builderReports("checkBack", "F1's hand-over waits on the other repair's checks.");
      expect(env.rereads()).toHaveLength(0);
      env.job.running = true;
      await env.builderReports("closing", "Still waiting on the other repair's checks.");
      expect(env.rereads()).toHaveLength(0);
      env.job.running = false;
      await env.builderReports("call", HAND_OVER);
      expect(env.rereads()).toHaveLength(1);
      expect(env.rereads()[0]).toContain(HAND_OVER);
    } finally {
      env.repo.dispose();
    }
  });

  // While the reviewer's own question card is up it is the captain's turn:
  // a report then is not returned, and once the card is gone the next is.
  it("returns no report while the reviewer's own card is up, and the next one once it is closed", async () => {
    const env = await reviewedBuilder({ card: true });
    try {
      await env.builderReports("call", AGAIN);
      expect(env.rereads()).toHaveLength(0);
      await env.closeReviewCard();
      await env.builderReports("call", HAND_OVER);
      expect(env.rereads()).toHaveLength(1);
      expect(env.rereads()[0]).toContain(HAND_OVER);
    } finally {
      env.repo.dispose();
    }
  });

  // Rule: after a review returns findings, every builder report made with
  // nothing changed - except a check-back or closing words while its work
  // still moves - is followed by a reviewer turn or by a first-mate wake
  // saying the host did not return it; exactly the first report after each
  // verdict goes to the reviewer. Bounded: every sequence of up to three
  // events over a report call, a needs_firstmate report, closing words and
  // the reviewer's new findings verdict (only while it reads a returned
  // answer), each from a fresh review at an unchanged version.
  const EVENTS: Event[] = ["call", "ask", "closing", "reverdict"];
  const sequences = (length: number): Event[][] =>
    length === 0
      ? [[]]
      : sequences(length - 1).flatMap((rest) => EVENTS.map((event) => [...rest, event]));
  const cases = [1, 2, 3]
    .flatMap((length) => sequences(length))
    // A reverdict needs the reviewer reading a returned answer: the first
    // report after each verdict is the one returned.
    .filter((sequence) => {
      let returned = false;
      for (const event of sequence) {
        if (event === "reverdict") {
          if (!returned) return false;
          returned = false;
        } else returned = true;
      }
      return true;
    });

  it(`follows every unchanged report with a reviewer turn or a wake saying none (${cases.length} sequences)`, async () => {
    for (const sequence of cases) {
      const env = await reviewedBuilder();
      try {
        // Whether a report since the last findings verdict already went back.
        let spent = false;
        for (const [step, event] of sequence.entries()) {
          const label = `${sequence.join(",")} @${step}`;
          if (event === "reverdict") {
            const fixes = env.fixes().length;
            await env.reverdict();
            expect(env.fixes(), label).toHaveLength(fixes + 1);
            spent = false;
            continue;
          }
          const rereads = env.rereads().length;
          const ops = env.ops.length;
          const text = `${event} ${step}: no new commit for F1.`;
          await env.builderReports(event, text);
          const woke = env.ops.slice(ops);
          if (!spent) {
            expect(env.rereads(), label).toHaveLength(rereads + 1);
            expect(env.rereads().at(-1), label).toContain(text);
            spent = true;
          } else {
            expect(env.rereads(), label).toHaveLength(rereads);
            expect(woke, label).toContainEqual(expect.stringContaining(REVIEW_NEW_HEAD_NEXT.spent));
            expect(woke.join("\n"), label).toContain(text);
          }
        }
      } finally {
        env.repo.dispose();
      }
    }
  }, 85_000);
});
