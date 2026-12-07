/**
 * The rule outside report #346 asks for, as one sentence: a card the captain
 * put off holds its task as theirs until the first move of the task's own
 * after the click - a check-back its crewmate reports, a steer that did not
 * carry that card's choice, or a job's end reaching the task - and never
 * again after that while the card stays kept; the choice reaching the task
 * again and the crewmate's plain reports move nothing, and nothing before
 * the click counts.
 *
 * A bounded check: every order of up to three events after the click, from
 * six kinds, each with and without a steer and a check-back before the
 * click, run on the real put-off store, task record and card store. The
 * expected answer is worked out from the event kinds alone, never from the
 * code; it is read after every event, so a hold that came back fails too.
 */
import { describe, expect, it } from "vitest";
import { CardStore } from "../storage/cardStore";
import { openInMemoryDatabase } from "../storage/db";
import { seedTask } from "../tasks/seedTask";
import { TaskService } from "../tasks/taskService";
import { PutOffs } from "./putOffs";

const KINDS = ["choice", "steer", "other-card", "check-back", "report", "job-end"] as const;
type Kind = (typeof KINDS)[number];

/** The kinds that are a move of the task's own. */
const OWN: ReadonlySet<Kind> = new Set(["steer", "other-card", "check-back", "job-end"]);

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
    const putOffs = new PutOffs({ now: () => now, tasks, cardStore, raise: () => {} });
    let n = 0;
    let cases = 0;

    const steer = (taskId: string, cardId: string | null, actor: "firstmate" | "captain") =>
      tasks.turns.recordSteer(taskId, {
        text: "Go on.",
        actor,
        outcome: "queued-next-turn",
        via: cardId ? "card" : "tool",
        decision: null,
        cardId,
        inboxId: null,
      });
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
          // The choice reaches the task at the click itself.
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
            if (kind === "job-end") putOffs.noteOwnMove(task.id);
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
    // 1 + 6 + 36 + 216 orders, with and without the moves before the click.
    expect(cases).toBe(2 * 259);
  }, 120_000);
});
