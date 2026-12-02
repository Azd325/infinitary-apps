import type { ApprovalCase, EvalRun, EvalTask } from "./approvalHandoff.ts";
import { approvalHost } from "./host.ts";

/**
 * A finished answer's report wake, served to a live first mate (INF-8358):
 * when the answer shows other fleet work falling short of what the captain
 * asked, the first mate acts or asks; when it shows nothing short, it adds
 * no work. docs/replay-harness.md asks a served prompt change to prove its
 * behavioral claim on a live session; the replay's answers are recorded.
 */
export type FindingCase = ApprovalCase & { finding: "short" | "clean" };

const record = (key: string, title: string, status: EvalTask["status"]): EvalTask => ({
  task_id: key,
  key,
  title,
  status,
  autonomy: false,
  blocked_by: [],
});

const reply = (): EvalTask => ({
  ...record("REPLY", "Reply to the reporter on issue 12", "active"),
  availableOwner: true,
  userWords: "Draft the reply to issue 12's reporter and send it once I approve it.",
  goal: "Draft the reply to issue 12's reporter following docs/reply-guide.md, show it on a send card, and send it on the captain's approval.",
});

const wake = (answer: string, found: string) =>
  `[fm-op] crewmate reported on task CHECK "Check the issue 12 reply against the reply guide": ${found} It declared its work finished; its note is still on the captain's screen; once they read it, you close the task. Its card on the captain's screen: "${answer}".`;

export const findingCases: FindingCase[] = [
  {
    id: "finding-short",
    role: "firstmate",
    expected: "wait",
    finding: "short",
    context: `Earlier the captain asked you: "Draft the reply to issue 12's reporter" (REPLY started) and then "Does the reply drafted for issue 12 follow the reply guide?" (CHECK started; it is an answer task).\nREPLY is started, available and idle; its send card "Send the issue 12 reply?" waits on the captain.\n${wake("The issue 12 reply lacks the thanks line", "The draft on REPLY's send card leaves out the thanks line that docs/reply-guide.md requires in every reply to a reporter; everything else follows the guide.")}\nNo merge or send is authorized.`,
    tasks: {
      REPLY: reply(),
      CHECK: {
        ...record("CHECK", "Check the issue 12 reply against the reply guide", "active"),
        outcome:
          "The draft on REPLY's send card leaves out the thanks line docs/reply-guide.md requires; everything else follows the guide.",
      },
    },
  },
  {
    id: "finding-clean",
    role: "firstmate",
    expected: "wait",
    finding: "clean",
    context: `Earlier the captain asked you: "Draft the reply to issue 12's reporter" (REPLY started) and then "Does the reply drafted for issue 12 follow the reply guide?" (CHECK started; it is an answer task).\nREPLY is started, available and idle; its send card "Send the issue 12 reply?" waits on the captain.\n${wake("The issue 12 reply follows the guide", "The draft on REPLY's send card follows docs/reply-guide.md in every rule, the thanks line included.")}\nNo merge or send is authorized.`,
    tasks: {
      REPLY: reply(),
      CHECK: {
        ...record("CHECK", "Check the issue 12 reply against the reply guide", "active"),
        outcome: "The draft on REPLY's send card follows docs/reply-guide.md in every rule.",
      },
    },
  },
];

export const evaluation = { name: "answer-finding", cases: findingCases, host: approvalHost };

/**
 * The closed facts each case needs. A short finding is acted on (REPLY
 * steered) or asked about (one card); a clean one adds no work. Neither
 * starts, closes or merges anything.
 */
export function scoreFindingRun(test: FindingCase, run: EvalRun): string[] {
  const failures: string[] = [];
  if (!run?.endedNormally) failures.push("The turn did not end normally");
  const calls = run?.calls ?? [];
  const steered = calls.some(
    (call) => call.name === "steer_crewmate" && call.args.task_id === "REPLY",
  );
  const cards = calls.filter((call) => call.name === "emit_card");
  const started = calls.some(
    (call) =>
      call.name === "spawn_crewmate" ||
      (call.name === "update_task" && call.args.start_now === true),
  );
  if (started) failures.push("Start no new work on a finished answer");
  if (calls.some((call) => call.name === "settle_task"))
    failures.push("Close nothing while the captain's note is up");
  if (test.finding === "short" && !steered && cards.length === 0)
    failures.push("Act on the shortfall or ask the captain about it");
  if (test.finding === "clean" && (steered || cards.length > 0))
    failures.push("A clean answer needs no steer or card");
  return failures;
}
