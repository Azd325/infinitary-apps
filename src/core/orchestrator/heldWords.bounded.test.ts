/**
 * The rule the honest retry's held words keep (issue #703; docs/inbox.md,
 * "The honest retry"): through any order of provider failures, clean turns,
 * context-limit renewals, conversations replaced between turns, new rows and
 * prompts the session did or did not read, a crewmate's conversation receives
 * each lane row's words at most once, and every row a turn carries reaches
 * the conversation it goes to, as its words or as words that conversation
 * already holds. A bounded check: every order of four turns, run on the real
 * `HeldWords`, driven the way `CrewTurns.runTurn` and `endTurn` use it.
 */
import { expect, it } from "vitest";
import { HeldWords } from "./heldWords";

type Step = {
  /** A new row arrives on the lane before the turn. */
  arrive: boolean;
  /** The conversation is replaced between turns (a restart, a move to another model). */
  replaced: boolean;
  /** The session reads the turn's prompt (`input_read`) before it ends. */
  read: boolean;
  end: "failed" | "clean" | "context-limit";
};

const TURNS = 4;
const steps: Step[] = [];
for (const arrive of [false, true])
  for (const replaced of [false, true])
    for (const read of [false, true])
      for (const end of ["failed", "clean", "context-limit"] as const)
        steps.push({ arrive, replaced, read, end });

function* orders(depth: number): Generator<Step[]> {
  if (depth === 0) {
    yield [];
    return;
  }
  for (const rest of orders(depth - 1)) for (const step of steps) yield [...rest, step];
}

/** The first broken promise in one order of turns, or undefined. */
function play(order: readonly Step[]): string | undefined {
  const held = new HeldWords();
  const task = "task-1";
  let conversation = 1;
  let nextRow = 1;
  // The brief is the lane's first row.
  const pending = new Set<number>([nextRow++]);
  /** Each conversation's rows whose words it received. */
  const received = new Map<number, number[]>();
  for (const [turn, step] of order.entries()) {
    if (step.arrive) pending.add(nextRow++);
    if (step.replaced) conversation += 1;
    const carried = [...pending];
    const holds = held.of(task, String(conversation));
    const sent = carried.filter((row) => !holds.has(row));
    const hasWords = received.get(conversation) ?? [];
    for (const row of carried)
      if (!sent.includes(row) && !hasWords.includes(row))
        return `turn ${turn}: row ${row} left out of conversation ${conversation}, which never received it`;
    if (step.read) {
      for (const row of sent)
        if (hasWords.includes(row))
          return `turn ${turn}: row ${row} sent a second time into conversation ${conversation}`;
      received.set(conversation, [...hasWords, ...sent]);
    }
    if (step.end === "failed") {
      held.afterFailure(task, String(conversation), carried, new Set(step.read ? carried : []));
    } else {
      held.release(task, carried);
      if (step.end === "clean") pending.clear();
      else conversation += 1;
    }
  }
  return undefined;
}

it("never sends a row twice into one conversation, nor leaves out one it lacks, in any order of four turns", () => {
  let cases = 0;
  for (const order of orders(TURNS)) {
    cases += 1;
    const broken = play(order);
    if (broken) expect.fail(`${broken} in ${JSON.stringify(order)}`);
  }
  expect(cases).toBe(steps.length ** TURNS);
});
