import { describe, expect, it } from "vitest";
import {
  classify,
  type Entry,
  FIX_1_WORDS,
  findRefusal,
  forkAt,
  passes,
  recordedAnswer,
  SERVED_REFUSAL,
} from "../scripts/evals/refusalReplay";

// Intent: INF-8918's approved plan measures fix 1 by forking real Sonnet builder sessions at the
// story the host refused and answering with each wording. The fixture is a hand-built transcript in
// the client's own row shapes (one entry a line, an assistant message split one block an entry,
// request records beside the conversation), never a real session's content.
const ORIGINAL = "5b6f0f7e-1c2d-4e3f-8a9b-0c1d2e3f4a5b";
const FORK_ID = "9d8c7b6a-5f4e-4d3c-9b2a-1f0e9d8c7b6a";
const refusal = `Story refused:\n- ${SERVED_REFUSAL}\n- story.checked: at least one fact is needed.`;
const at = (entry: Entry, uuid: string): Entry => ({
  ...entry,
  uuid,
  sessionId: ORIGINAL,
});
const user = (content: unknown, extra: Partial<Entry> = {}): Entry =>
  ({ type: "user", message: { role: "user", content }, ...extra }) as Entry;
const assistant = (id: string, content: unknown[], extra: Partial<Entry> = {}): Entry =>
  ({
    type: "assistant",
    message: {
      role: "assistant",
      id,
      model: "claude-sonnet-5-5",
      content,
      usage: {
        input_tokens: 3,
        cache_read_input_tokens: 90_000,
        cache_creation_input_tokens: 1_200,
      },
    },
    ...extra,
  }) as Entry;
const result = (id: string, content: unknown, isError = false) => ({
  type: "tool_result",
  tool_use_id: id,
  content,
  ...(isError ? { is_error: true } : {}),
});
const storyCall = (id: string, story: unknown) => ({
  type: "tool_use",
  id,
  name: "mcp__infinitary__show_merge_card",
  input: { id: "merge-landing-heading", story },
});
const wordingStory = {
  title: "fix(site): shorter landing heading",
  views: [],
  whatChanged: ["Shorter heading"],
};

const transcript: Entry[] = [
  at(user("Build the shorter landing heading."), "u1"),
  at(
    assistant("msg-1", [
      {
        type: "tool_use",
        id: "call-edit",
        name: "Bash",
        input: { command: "git status", description: "Status" },
      },
    ]),
    "a1",
  ),
  at(user([result("call-edit", "nothing to commit")]), "u2"),
  // A subagent's own refused story is not the builder's and never forks the session.
  at(
    assistant("msg-side", [storyCall("call-side", wordingStory)], {
      isSidechain: true,
    }),
    "s1",
  ),
  at(user([result("call-side", refusal, true)], { isSidechain: true }), "s2"),
  {
    type: "api-request",
    shapeHash: "shape-2",
    params: { output_config: { effort: "medium" } },
  },
  {
    type: "api-request-shape",
    shapeHash: "shape-2",
    shape: {
      system: [
        {
          type: "text",
          text: "You are Claude Code, Anthropic's official CLI for Claude.",
        },
        { type: "text", text: "You are a crewmate." },
        { type: "text", text: "Project instructions." },
      ],
      tools: [
        {
          name: "Bash",
          description: "Run a command",
          input_schema: { type: "object" },
        },
        {
          name: "mcp__infinitary__show_merge_card",
          description: "Show your merge card",
          input_schema: { type: "object" },
        },
        {
          name: "mcp__infinitary__note_progress",
          description: "Note progress",
          input_schema: { type: "object" },
        },
      ],
    },
  },
  at(assistant("msg-2", [{ type: "text", text: "Showing the merge card." }]), "a2"),
  at(assistant("msg-2", [storyCall("call-story", wordingStory)]), "a3"),
  // The client writes a call's result as soon as it comes, between the message's later blocks.
  at(user([result("call-story", refusal, true)]), "u3"),
  at(
    assistant("msg-2", [
      {
        type: "tool_use",
        id: "call-note",
        name: "mcp__infinitary__note_progress",
        input: { text: "Merge card" },
      },
    ]),
    "a4",
  ),
  at(user([result("call-note", "Noted on your task's timeline.")]), "u4"),
  { type: "data-flow-records" },
  at(
    assistant("msg-3", [
      {
        type: "tool_use",
        id: "call-revs",
        name: "Bash",
        input: {
          command: "git rev-parse HEAD HEAD~1",
          description: "Read head and base",
        },
      },
    ]),
    "a5",
  ),
  at(
    user([
      result(
        "call-revs",
        "1111111111111111111111111111111111111111\n2222222222222222222222222222222222222222",
      ),
    ]),
    "u5",
  ),
  at(
    assistant("msg-4", [
      storyCall("call-story-2", {
        ...wordingStory,
        noPicture: "Only words change.",
      }),
    ]),
    "a6",
  ),
  at(user([result("call-story-2", "Merge card shown.")]), "u6"),
];

describe("the refusal replay's fork", () => {
  it("finds the builder's own refused story, never a subagent's", () => {
    expect(findRefusal(transcript)).toEqual({ row: 9, callId: "call-story" });
  });

  it("keeps the conversation up to the whole refused message and answers it with the arm's words", () => {
    const fork = forkAt(transcript, "fix1", FORK_ID);
    expect(fork.entries.map((entry) => entry.uuid)).toEqual([
      "u1",
      "a1",
      "u2",
      "s1",
      "s2",
      "a2",
      "a3",
      "a4",
    ]);
    expect(new Set(fork.entries.map((entry) => entry.sessionId))).toEqual(new Set([FORK_ID]));
    expect(fork.refusedCall).toBe("call-story");
    expect(fork.results).toEqual([
      result(
        "call-story",
        `Story refused:\n- ${FIX_1_WORDS}\n- story.checked: at least one fact is needed.`,
        true,
      ),
      result("call-note", "Noted on your task's timeline."),
    ]);
  });

  it("leaves the served words unchanged on the served arm", () => {
    expect(forkAt(transcript, "served", FORK_ID).results[0]).toEqual(
      result("call-story", refusal, true),
    );
  });

  it("serves the session's own system prompt, the app's tools and effort from its last request", () => {
    const fork = forkAt(transcript, "served", FORK_ID);
    expect(fork.system).toBe("You are a crewmate.\n\nProject instructions.");
    expect(fork.tools).toEqual([
      {
        name: "show_merge_card",
        description: "Show your merge card",
        inputSchema: { type: "object" },
      },
      {
        name: "note_progress",
        description: "Note progress",
        inputSchema: { type: "object" },
      },
    ]);
    expect(fork.effort).toBe("medium");
    expect(fork.model).toBe("claude-sonnet-5-5");
    expect(fork.contextTokens).toBe(91_203);
  });

  it("answers a repeated shell call with the session's recorded result, whatever its description", () => {
    const fork = forkAt(transcript, "fix1", FORK_ID);
    expect(
      recordedAnswer(fork, "Bash", {
        command: "git rev-parse HEAD HEAD~1",
        description: "Revisions",
      }),
    ).toEqual(
      result(
        "call-revs",
        "1111111111111111111111111111111111111111\n2222222222222222222222222222222222222222",
      ),
    );
    expect(recordedAnswer(fork, "Bash", { command: "git checkout main" })).toBeUndefined();
    // A call from before the refusal has no recorded answer in the fork.
    expect(recordedAnswer(fork, "Bash", { command: "git status" })).toBeUndefined();
  });
});

describe("the refusal replay's score", () => {
  const story = (input: unknown) => [
    { type: "tool_use", name: "mcp__infinitary__show_merge_card", input },
  ];

  it("reads the builder's next step", () => {
    const picture = {
      id: "landing",
      kind: "changed",
      before: [{ path: "b.png" }],
      after: [{ path: "a.png" }],
    };
    expect(classify(story({ story: { ...wordingStory, views: [picture] } })).step).toBe("pictures");
    expect(
      classify(
        story({
          story: {
            ...wordingStory,
            views: [{ id: "map", map: "map.json" }],
            noPicture: "Only words.",
          },
        }),
      ).step,
    ).toBe("no-picture");
    expect(
      classify([
        {
          type: "tool_use",
          name: "Bash",
          input: { command: "git worktree add ../base main" },
        },
      ]).step,
    ).toBe("toward-pictures");
    expect(
      classify([
        {
          type: "tool_use",
          name: "Bash",
          input: { command: "git rev-parse HEAD" },
        },
      ]).step,
    ).toBe("other");
    expect(classify([{ type: "text", text: "Done." }]).step).toBe("other");
  });

  it("passes a seen change that goes for pictures and an unseen one that gives a reason", () => {
    expect([
      passes("pictures", true),
      passes("toward-pictures", true),
      passes("no-picture", true),
    ]).toEqual([true, true, false]);
    expect([
      passes("no-picture", false),
      passes("other", false),
      passes("pictures", false),
    ]).toEqual([true, true, false]);
  });
});
