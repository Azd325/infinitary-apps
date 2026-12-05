import type { ChangePresentation } from "@shared/changePresentation";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { refusalOf as commandDoorRefusal } from "../axi/commandDoor";
import { askAhead } from "../integrations/askAhead";
import { atVersion } from "../orchestrator/storyRevisions";
import { actionRequest } from "../pi/appTools";
import { EMIT_CARD_TOOL } from "../pi/cardTool";
import { stageChangePresentation } from "../pi/changePresentation";
import { REPORT_TOOL } from "../pi/crewmateTaskTools";
import { OPEN_CHANGE_TOOL } from "../pi/forgeTools";
import { createScheduleTools } from "../pi/scheduleTools";
import { parsePlanChanges } from "../tasks/planChain";
import { bindTool } from "./tools";

/**
 * INF-9094 part p2-schema-translator: owner tests stating the exact
 * translated refusal sentence at each reworded agent-facing schema site.
 */
describe("reworded agent-facing schema refusal sites", () => {
  it("report tool translates validation.observations wrong type and discriminated union kind", async () => {
    const tool = bindTool(REPORT_TOOL, {
      cwd: process.cwd(),
      onReport: vi.fn(async () => "recorded"),
    });
    await expect(
      tool.run({
        text: "Done.",
        validation: {
          kind: "run",
          id: "run-1",
          head: "a".repeat(40),
          scenarioRevision: 1,
          completion: "complete",
          verdict: "go",
          reason: "checked",
          observations: "x",
          evidence: [],
        },
      }),
    ).rejects.toThrow(
      "Live validation refused: validation.observations is text (1 character), and a list passes.",
    );

    await expect(
      tool.run({
        text: "Done.",
        validation: { kind: "bogus" },
      }),
    ).rejects.toThrow(
      'Live validation refused: validation.kind is "bogus"; use one of: "plan", "run", "review", "request", "effect-state".',
    );
  });

  it("schedule_prompt translates event_filter faults with event_filter prefix", async () => {
    const [schedule] = createScheduleTools({
      create: vi.fn() as never,
      cancel: vi.fn(async () => true),
    });
    if (!schedule) throw new Error("expected schedule tool");
    await expect(
      schedule.run({
        prompt: "Check mail",
        on_event: "google/message_received",
        event_filter: { from: 5 },
      }),
    ).rejects.toThrow("event_filter.from is a number (5), and text passes.");
  });

  it("CommandDoor numbers arguments from 1 (argument 1, argument 2)", () => {
    const tupleSchema = z.tuple([z.string().min(1), z.object({ limit: z.number().int().min(1) })]);
    const rawArgs = ["", { limit: 0 }];
    const parsed = tupleSchema.safeParse(rawArgs);
    if (parsed.success) throw new Error("expected parse failure");
    expect(commandDoorRefusal(parsed.error, "inf:tasks:list", rawArgs)).toBe(
      "inf:tasks:list: argument 1 is empty, and it needs non-empty text. argument 2.limit is 0, and at least 1 pass.",
    );
  });

  it("askAhead prints full translated sentences for invalid rows", async () => {
    const answer = await askAhead("t-1", [{ name: "", action: "send", reason: "" }], {
      reader: false,
      asks: { allow: vi.fn() } as never,
      check: vi.fn(),
    });
    expect(answer.refused).toBe("invalid");
    expect(answer.text).toContain(
      "list[0].name is empty, and it needs non-empty text. list[0].reason is empty, and it needs non-empty text.",
    );
  });

  it("parsePlanChanges prints changes parameter paths, what came, and what passes", () => {
    const result = parsePlanChanges([{ id: "Bad_ID", goal: "x".repeat(2005) }]);
    expect(result).toEqual({
      refused:
        'changes[0].id is "Bad_ID", and it must be letters, digits and hyphens, such as "INF-123". changes[0].goal is 2,005 characters, and at most 2,000 characters pass.',
    });
  });

  it("stageChangePresentation prints story paths including custom check paths", async () => {
    const base = "a".repeat(40);
    const head = "b".repeat(40);
    await expect(
      stageChangePresentation(
        {
          title: "fix: sample",
          base,
          head,
          publishable: true,
          why: ["Why."],
          whatChanged: ["One change."],
          before: ["Before."],
          after: ["After."],
          views: [
            {
              id: "main-view",
              caption: "Main",
              kind: "changed",
              before: [],
              after: [
                {
                  path: "after.png",
                  alt: "After shot",
                  inspected: true,
                  captureHead: head,
                  faults: [],
                },
              ],
            },
          ],
          checked: [{ check: "unit", result: "passed" }],
          verification: ["checked"],
          risk: {
            blast: { level: "low", why: "narrow" },
            behavior: { level: "low", why: "fix" },
            undo: { level: "low", why: "revert" },
            evidence: { level: "low", why: "shown" },
            sensitivity: { level: "low", why: "none" },
            novelty: { level: "low", why: "existing" },
            deps: { level: "low", why: "none" },
          },
          requiredActions: [],
          unfinished: [],
        },
        { worktree: process.cwd(), dir: process.cwd(), taskId: "t-1" },
      ),
    ).rejects.toThrow(
      "Story refused: story.views[0].before: View main-view needs Before evidence.",
    );
  });

  it("atVersion translates invalid story.head with story prefix", () => {
    const base = "a".repeat(40);
    const head = "b".repeat(40);
    const validStory = {
      version: 2,
      revision: 1,
      taskId: "t-1",
      title: "fix: sample",
      base,
      head,
      publishable: true,
      destination: { host: "local-only", visibility: "local", nativeMedia: false },
      why: ["Why."],
      whatChanged: ["One change."],
      before: ["Before."],
      after: ["After."],
      views: [],
      noPicture: "Internal only.",
      assets: [],
      checked: [{ check: "unit", result: "passed" }],
      verification: ["checked"],
      risk: {
        blast: { level: "low", why: "narrow" },
        behavior: { level: "low", why: "fix" },
        undo: { level: "low", why: "revert" },
        evidence: { level: "low", why: "shown" },
        sensitivity: { level: "low", why: "none" },
        novelty: { level: "low", why: "existing" },
        deps: { level: "low", why: "none" },
      },
      requiredActions: [],
      unfinished: [],
    } as unknown as ChangePresentation;

    expect(() => atVersion(validStory, "short", "rebased")).toThrow(
      'story.head is "short", and it must be a full 40-character lowercase hex commit id',
    );
  });

  it("open_change translates openChangeInputSchema faults", async () => {
    const tool = bindTool(OPEN_CHANGE_TOOL, {
      onOpenChange: vi.fn(async () => "ok"),
    });
    await expect(
      tool.run({
        title: "fix: demo",
        presentation: 0,
      }),
    ).rejects.toThrow("presentation is 0, and more than 0 pass.");
  });

  it("actionRequest translates app_change value faults with value prefix", async () => {
    await expect(
      actionRequest(vi.fn(async () => ({})) as never, "window-size", { size: 999 }),
    ).rejects.toThrow("value.size is 999; use one of: 100, 110, 125, 150.");
  });

  it("emit_card translates declared required_actions faults with required_actions prefix", async () => {
    const tool = bindTool(EMIT_CARD_TOOL, {
      onCard: vi.fn(() => "card-1"),
    });
    await expect(
      tool.run({
        title: "Plan ready",
        body: "<p>Ready.</p>",
        actions: [
          { id: "go", label: "Approve", default: true },
          { id: "no", label: "Not now", declines: true },
        ],
        required_actions: [{ id: "Bad_ID" }] as never,
      }),
    ).rejects.toThrow(
      'Card refused: required_actions[0].id is "Bad_ID", and it must be lowercase letters, digits and hyphens, such as "save-row".',
    );
  });
});
