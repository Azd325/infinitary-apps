import type { DecisionRecord } from "@shared/provenance";
import { describe, expect, it } from "vitest";
import { openInMemoryDatabase } from "../storage/db";
import { FIRSTMATE_RECIPIENT, InboxStore } from "../storage/inboxStore";
import { ScheduleStore } from "../storage/scheduleStore";
import { Scheduler } from "./scheduler";

/**
 * Issue 2424: each run's Found line and cards are that run's own result.
 * Bounded check: every mix of 1 to 3 runs, a message or none, and which of
 * those runs filed a task, with and without a card about the first run's task.
 * The expected line is written here from that rule, not read from the scheduler.
 */

const ANSWER = "The review of the login change is still running; one finding is open.";
const CLOSING = "Dependency updates: I filed the lodash update.";
const CARD = "card-1";
const CARD_TITLE = "Needs a look";

function lineFromRule(name: string, runId: number, work: readonly string[]): string {
  const who = name.trim() || `Run ${runId}`;
  const list =
    work.length > 2 ? `${work.slice(0, -1).join(", ")} and ${work.at(-1)}` : work.join(" and ");
  return work.length > 0 ? `${who}: ${list}.` : `${who}: nothing started.`;
}

function turn(
  startedAt: number,
  inboxIds: number[],
  tasks: string[],
  cards: string[],
  message: boolean,
): DecisionRecord {
  return {
    schema: 1,
    decision: "d-found",
    startedAt,
    endedAt: startedAt + 1,
    producer: {
      actor: "firstmate",
      role: "firstmate",
      model: null,
      accountId: null,
      thinkingLevel: null,
    },
    contract: { version: "1", promptSha: null, toolsSha: null },
    trigger: message ? "mixed" : "wake",
    served: {
      sessionFile: null,
      prompt: {
        textSha256: "",
        entryId: null,
        parentEntryId: null,
        frame: null,
        segments: [
          ...inboxIds.map((inboxId) => ({
            kind: "wake" as const,
            origin: "scheduled" as const,
            length: 1,
            inboxId,
          })),
          ...(message ? [{ kind: "user" as const, origin: "captain" as const, length: 1 }] : []),
        ],
        prefix: null,
      },
      steers: [],
    },
    disposition: {
      outcome: "clean",
      error: null,
      inbox: "acked",
      asks: [],
      toolCalls: [],
      cards,
      tasks,
      verdict: null,
      outcomeId: null,
      handoffInboxId: null,
    },
  };
}

describe("each automation run keeps its own found line", () => {
  it("holds for every mix of up to 3 runs, a message, and which run filed work", () => {
    const failures: string[] = [];
    for (let count = 1; count <= 3; count += 1) {
      for (const message of [false, true]) {
        for (let mask = 0; mask < 2 ** count; mask += 1) {
          for (const withCard of [false, true]) {
            if (withCard && (mask & 1) === 0) continue;
            const db = openInMemoryDatabase();
            const inbox = new InboxStore(db);
            const store = new ScheduleStore(db);
            const origins = new Map<string, { ruleId: string; run: number }>();
            const scheduler = new Scheduler({
              store,
              notify: (wake, origin) => inbox.enqueue(FIRSTMATE_RECIPIENT, wake, undefined, origin),
              inbox,
              broadcastEvent: () => {},
              startedBy: (taskId) => {
                const origin = origins.get(taskId);
                return origin ? { ...origin, at: 0 } : undefined;
              },
              cardTasks: (cardId) => (cardId === CARD ? ["work-0"] : []),
              workWords: (kind, id) => (kind === "task" ? `Work ${id.slice(5)}` : CARD_TITLE),
            });
            const rules = Array.from({ length: count }, (_, index) =>
              scheduler.create(
                { kind: "every", minutes: 60 },
                `Prompt ${index}`,
                true,
                `Rule ${index}`,
              ),
            );
            scheduler.tick(Math.max(...rules.map((rule) => rule.nextFire)) + 1);
            const rows = inbox.allFor(FIRSTMATE_RECIPIENT);
            const runs = rules.map((rule) => {
              const row = rows.find((one) => store.runByInbox(one.id)?.scheduleId === rule.id);
              const run = store.runByInbox(row?.id ?? 0);
              if (!run) throw new Error(`no run for ${rule.name}`);
              return run;
            });
            const filed: string[] = [];
            for (let index = 0; index < count; index += 1) {
              if ((mask & (1 << index)) === 0) continue;
              const id = `work-${index}`;
              const run = runs[index];
              const rule = rules[index];
              if (!run || !rule) continue;
              origins.set(id, { ruleId: rule.id, run: run.id });
              filed.push(id);
            }
            scheduler.noteDecision(
              turn(
                Date.now(),
                rows.map((row) => row.id),
                filed,
                withCard ? [CARD] : [],
                message,
              ),
              message ? ANSWER : CLOSING,
            );
            const working = runs.filter((_, index) => (mask & (1 << index)) !== 0);
            const shared = message || count > 1;
            const closingFor =
              !message && (count === 1 || working.length === 1)
                ? (count === 1 ? runs[0] : working[0])?.id
                : undefined;
            for (let index = 0; index < count; index += 1) {
              const run = runs[index];
              const rule = rules[index];
              if (!run || !rule) continue;
              const [saved] = scheduler.history(rule.id);
              const work = [
                ...((mask & (1 << index)) !== 0 ? [`Work ${index}`] : []),
                ...(withCard && index === 0 ? [CARD_TITLE] : []),
              ];
              const expectedFound =
                run.id === closingFor
                  ? CLOSING
                  : shared
                    ? lineFromRule(rule.name ?? "", run.id, work)
                    : undefined;
              const expectedCards = withCard && (!shared || index === 0) ? [CARD] : [];
              const label = `${count} runs, message ${message}, mask ${mask}, card ${withCard}, rule ${index}`;
              if (saved?.found !== expectedFound) {
                failures.push(`${label}: found ${saved?.found} wanted ${expectedFound}`);
              }
              if (message && (saved?.found === ANSWER || saved?.found?.includes(ANSWER))) {
                failures.push(`${label}: found is the message answer`);
              }
              if ((saved?.cards ?? []).join() !== expectedCards.join()) {
                failures.push(
                  `${label}: cards ${(saved?.cards ?? []).join()} wanted ${expectedCards.join()}`,
                );
              }
            }
          }
        }
      }
    }
    expect(failures).toEqual([]);
  });
});
