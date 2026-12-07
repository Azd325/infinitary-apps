/**
 * The rule outside report #346 asks for, as one sentence: a card the captain
 * put off holds its task as theirs until the first turn of the task's own
 * after the click - one a check-back its crewmate reports, a steer that did
 * not carry that card's choice, or news no steer sent (a job's end, a
 * batch's word) starts - and never again after that while the card stays
 * kept; the choice reaching the task again, the crewmate's plain reports,
 * a standing notice and a turn the host only resumes move nothing, and
 * nothing before the click counts.
 *
 * A bounded check: every order of up to three events after the click, from
 * nine kinds, each with and without a steer and a check-back before the
 * click, run on the real put-off store, task record, lane and card store;
 * every lane row goes out the way a turn takes it (`PutOffs.noteRowsOut`),
 * and each steer is recorded as the app records one reaching an idle task.
 * The expected answer is worked out from the event kinds alone, never from the
 * code; it is read after every event, so a hold that came back fails too.
 */
import { describe, expect, it } from "vitest";
import { CardStore } from "../storage/cardStore";
import { openInMemoryDatabase } from "../storage/db";
import { InboxStore } from "../storage/inboxStore";
import { seedTask } from "../tasks/seedTask";
import { TaskService } from "../tasks/taskService";
import { PutOffs } from "./putOffs";

const KINDS = [
  "choice",
  "steer",
  "other-card",
  "check-back",
  "report",
  "job-end",
  "batch",
  "resumed",
  "notice",
] as const;
type Kind = (typeof KINDS)[number];

/** The kinds that are a move of the task's own. */
const OWN: ReadonlySet<Kind> = new Set(["steer", "other-card", "check-back", "job-end", "batch"]);

const BOUND = 3;

function orders(length: number): Kind[][] {
  if (length === 0) return [[]];
  return orders(length - 1).flatMap((order) => KINDS.map((kind) => [...order, kind]));
}

describe("a put-off holds its task until the task's first move of its own (#346)", () => {
  it(`holds exactly until an own move, for every order of up to ${BOUND} events`, () => {
    const db = openInMemoryDatabase();
    let now = 1_000;
    const tasks = new TaskService({ db, strict: true, now: () => now });
    const cardStore = new CardStore(db);
    const inbox = new InboxStore(db, { now: () => now });
    const putOffs = new PutOffs({ now: () => now, tasks, cardStore, raise: () => {} });
    let n = 0;
    let cases = 0;

    /** The lane's rows go out as one turn takes them. */
    const turn = (taskId: string) => {
      const rows = inbox.pending(taskId, now);
      putOffs.noteRowsOut(taskId, rows);
      inbox.markDelivered(rows.map((row) => row.id));
    };
    /** A steer reaching the idle task, recorded as the app records it; a card's carries its choice. */
    const steer = (taskId: string, cardId: string | null, actor: "firstmate" | "captain") => {
      const body: Parameters<InboxStore["enqueue"]>[1] = cardId
        ? {
            facts: {
              kind: "card-choice",
              to: "crewmate",
              card: { title: "Ship it now?", id: cardId },
              choice: { id: "later", label: "Not until I say" },
            },
          }
        : "Go on.";
      tasks.turns.recordSteer(taskId, {
        text: "Go on.",
        actor,
        outcome: "mid-turn",
        via: cardId ? "card" : "tool",
        decision: null,
        cardId,
        inboxId: inbox.enqueue(taskId, body),
      });
      turn(taskId);
    };
    const wake = (taskId: string, body: Parameters<InboxStore["enqueue"]>[1]) => {
      inbox.enqueue(taskId, body);
      turn(taskId);
    };
    const report = (taskId: string, checkBack: boolean) =>
      tasks.turns.recordReport(taskId, {
        text: "Here is where it stands.",
        ...(checkBack ? { declared: { checkBack: { minutes: 30, waitingFor: "the suite" } } } : {}),
      });

    for (const before of [false, true])
      for (let length = 0; length <= BOUND; length += 1)
        for (const order of orders(length)) {
          n += 1;
          const task = seedTask(tasks, { id: `t${n}`, title: "Ship it", status: "running" });
          const cardId = `card-${n}`;
          now += 1;
          if (before) {
            steer(task.id, null, "firstmate");
            report(task.id, true);
          }
          now += 1;
          cardStore.upsert({
            id: cardId,
            taskId: task.id,
            author: "crewmate",
            priority: 0,
            title: "Ship it now?",
            meta: "crewmate",
            body: "<p>It can wait.</p>",
            actions: [],
            status: "ready",
            createdAt: now,
          });
          now += 1;
          cardStore.resolve(cardId, "later");
          cardStore.keepPutOff(cardId, {
            action: "later",
            until: { kind: "word" },
            at: now,
            task: task.id,
          });
          // The choice reaches the task a moment after the click.
          now += 1;
          steer(task.id, cardId, "captain");
          expect(putOffs.witness(task.id)).toBe("word");

          let moved = false;
          for (const kind of order) {
            now += 60_000;
            if (kind === "choice") steer(task.id, cardId, "captain");
            if (kind === "steer") steer(task.id, null, "firstmate");
            if (kind === "other-card") steer(task.id, `other-${n}`, "captain");
            if (kind === "check-back") report(task.id, true);
            if (kind === "report") report(task.id, false);
            if (kind === "job-end")
              wake(task.id, {
                facts: {
                  kind: "job-exit",
                  to: "crewmate",
                  jobId: `job-${n}`,
                  command: "pnpm test:unit",
                  exitCode: 1,
                  durationMs: 60_000,
                  tail: "FAIL",
                },
              });
            if (kind === "batch") wake(task.id, "Your change went back from its batch.");
            if (kind === "notice")
              wake(task.id, {
                facts: {
                  kind: "review-from-card",
                  task: { id: task.id, key: task.key, title: task.title },
                },
              });
            if (kind === "resumed")
              wake(task.id, { facts: { kind: "turn-resumed", stopped: "quit" } });
            moved ||= OWN.has(kind);
            const read = putOffs.witness(task.id);
            if (read !== (moved ? undefined : "word"))
              throw new Error(
                `before=${before} order=${order.join(",")}: after ${kind}, witness ${read}`,
              );
          }
          // The card stays kept either way, so it still comes back at its moment.
          expect(putOffs.forTask(task.id)).toHaveLength(1);
          cases += 1;
        }
    // 1 + 9 + 81 + 729 orders, with and without the moves before the click.
    expect(cases).toBe(2 * 820);
  }, 120_000);
});
