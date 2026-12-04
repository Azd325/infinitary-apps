import type { WorkInvokeChannel } from "@shared/ipc";
import { workRequests } from "@shared/work";
import { describe, expect, it } from "vitest";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { PlacedTasks } from "../helper/placedTasks";
import { type TaskAsks, toolCallbacks } from "../helper/toolCallbacks";
import { answerCall, type CallbackReach, type CallingTask } from "../placed/placedCallbacks";
import type { CrewmateToolDelegate } from "./tools";

const TASK = "task-crossing";
const EVERY_CHANGE = ["followup-build-rows", "report-waits-on", "tasks-tag"];

/**
 * A computer that runs work, asking a home over the wire: each request is
 * parsed by its declared schema as the connection parses it, then answered
 * by the home's own `answerCall` with the home's callbacks.
 */
function crossing(home: Partial<CrewmateToolDelegate>, homeChanges: readonly string[]) {
  const asked: WorkInvokeChannel[] = [];
  const placed = {
    task: TASK,
    deviceId: "work-computer",
    ledger: { begin: () => {} },
    live: async () => ({ callbacks: home }),
  } as unknown as CallingTask;
  const asks: TaskAsks = {
    task: TASK,
    call: async (channel, fields) => {
      asked.push(channel);
      const [request] = workRequests[channel as keyof typeof workRequests].request.parse([
        { task: TASK, ...fields },
      ]);
      return answerCall({} as CallbackReach, placed, channel, request as Record<string, unknown>);
    },
    withDeadline: (_channel, run, toolSignal) => run(toolSignal ?? new AbortController().signal),
    log: () => {},
  };
  const tasks = new PlacedTasks(scratchDir("infinitary-tool-crossing-"));
  return {
    asked,
    computer: toolCallbacks(asks, tasks.ensure(TASK), { tasks, homeChanges: () => homeChanges }),
  };
}

describe("a crewmate tool on a computer that runs work", () => {
  // INF-8661's plan, part 8: file_followup's issue and startAs were dropped
  // on the way home, so an unsafe data reader's Build row filed an ordinary follow-up.
  it("brings a follow-up's issue and how it starts to the home's file_followup", async () => {
    const heard: unknown[] = [];
    const { computer } = crossing(
      {
        onFollowup: (input) => {
          heard.push(input);
          return "Filed INF-9120.";
        },
      },
      EVERY_CHANGE,
    );
    const followup = {
      title: "Reproduce the sign-in loop on Safari",
      goal: "Safari signs in once and lands on the dashboard",
      why: "Issue 412 reports a sign-in loop on Safari 18 after the cookie change",
      issue: 412,
      startAs: "reproduce" as const,
    };

    expect(await computer.onFollowup?.(followup)).toBe("Filed INF-9120.");
    expect(heard).toEqual([followup]);
  });

  // The coverage check (`PlacedToolFieldCoverage`) found report's waits_on
  // dropped the same way: the home took the report with no wait recorded.
  it("brings a report's waits_on to the home's report", async () => {
    const heard: unknown[][] = [];
    const { computer } = crossing(
      {
        onReport: (...args) => {
          heard.push(args.slice(0, 3));
          return "Report kept.";
        },
      },
      EVERY_CHANGE,
    );

    expect(
      await computer.onReport?.("Blocked on the schema migration.", "Waits on the migration", {
        waitsOn: ["INF-8802"],
      }),
    ).toBe("Report kept.");
    expect(heard).toEqual([
      ["Blocked on the schema migration.", "Waits on the migration", { waitsOn: ["INF-8802"] }],
    ]);
  });

  // And the tasks tool's tag filter: the home answered any tag's name as first_tag.
  it("brings a tasks query's tag filter to the home's tasks", async () => {
    const heard: unknown[] = [];
    const { computer } = crossing(
      {
        onQueryTasks: (input) => {
          heard.push(input);
          return { rows: [], total: 0 };
        },
      },
      EVERY_CHANGE,
    );

    expect(await computer.onQueryTasks?.({ key: "INF-8730", tag: "^desktop-v" })).toEqual({
      rows: [],
      total: 0,
    });
    expect(heard).toEqual([{ key: "INF-8730", tag: "^desktop-v" }]);
  });

  // followup-build-rows.md, report-waits-on.md, tasks-tag.md: a home without
  // the change would drop the field and act as if it were never given.
  it("refuses each newly carried field to an older home without asking it", async () => {
    const { computer, asked } = crossing(
      {
        onFollowup: () => "Filed.",
        onReport: () => "Report kept.",
        onQueryTasks: () => ({ rows: [], total: 0 }),
      },
      [],
    );

    expect(
      await computer.onFollowup?.({ title: "Reproduce", goal: "Done", why: "Issue", issue: 412 }),
    ).toBe(
      "Refused: the computer where your first mate lives runs an older Infinitary that cannot keep a Build row for an issue. Nothing was filed.",
    );
    expect(await computer.onReport?.("Blocked.", undefined, { waitsOn: ["INF-8802"] })).toBe(
      "Refused: the computer where your first mate lives runs an older Infinitary that cannot keep a report's waits_on. Nothing was reported; report again without waits_on and name the tasks in your text.",
    );
    await expect(
      Promise.resolve().then(() => computer.onQueryTasks?.({ key: "INF-8730", tag: "^desktop-v" })),
    ).rejects.toThrow(
      "the computer where your first mate lives runs an older Infinitary that cannot filter first_tag by tag.",
    );
    expect(asked).toEqual([]);

    expect(await computer.onFollowup?.({ title: "Reproduce", goal: "Done", why: "Issue" })).toBe(
      "Filed.",
    );
    expect(asked).toEqual(["inf:work:followup"]);
  });
});
