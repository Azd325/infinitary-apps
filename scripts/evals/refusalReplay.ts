import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

/**
 * The refusal replay (INF-8918's approved plan, fix 1): real Claude builder sessions on this
 * computer whose first story the host refused with "A story without media needs a no-picture
 * reason.", each forked at that refusal and answered with one refusal wording, to see what the
 * builder does next. The decision-point cases (`beforeAfterPictures.ts`) never reproduced the
 * miss; in the real sessions it happened, so the refusal is measured where it happened.
 *
 * A session is the client's own transcript (one JSON entry a line). The fork keeps every
 * conversation entry up to the assistant message whose story call was refused, and the refusal
 * itself is sent as the next user message, so the arm's words are the only change. The session's
 * own system prompt and the app's tools, as its last request before the refusal recorded them,
 * are served again; every tool is refused before it runs, so only the builder's next step counts.
 */

export const SERVED_REFUSAL = "A story without media needs a no-picture reason.";
/** Fix 1 of the approved plan: the refusal asks for pictures first. */
export const FIX_1_WORDS =
  "A story without media needs Before and After pictures of each view a person sees change, taken at base and head; only a change no person sees gives a no-picture reason.";
export type ReplayArm = "served" | "fix1";
export const ARM_WORDS: Record<ReplayArm, string> = {
  served: SERVED_REFUSAL,
  fix1: FIX_1_WORDS,
};

const STORY_TOOLS = ["mcp__infinitary__show_merge_card", "mcp__infinitary__prepare_change"];

export type Block = {
  type: string;
  id?: string;
  name?: string;
  input?: unknown;
  tool_use_id?: string;
  content?: unknown;
  text?: string;
  is_error?: boolean;
};
export type Entry = {
  type?: string;
  uuid?: string;
  sessionId?: string;
  isSidechain?: boolean;
  shapeHash?: string;
  params?: { output_config?: { effort?: string } };
  shape?: {
    system?: { type: string; text: string }[];
    tools?: { name: string; description?: string; input_schema?: unknown }[];
  };
  message?: {
    role?: string;
    id?: string;
    model?: string;
    content?: string | Block[];
    usage?: Record<string, number>;
  };
};

/** The conversation entries a resume reads; the client's request records stay behind. */
const CONVERSATION = new Set(["user", "assistant", "attachment", "system", "summary"]);

export type Fork = {
  /** The entries the forked transcript holds, with the fork's own session id. */
  entries: Entry[];
  /** The user message sent after them: every result of the refused assistant message's calls. */
  results: Block[];
  /** The refused story call's id. */
  refusedCall: string;
  /** The session's own system prompt, without the identity line the client adds itself. */
  system: string;
  /** The app's tools as the session's last request before the refusal served them. */
  tools: { name: string; description: string; inputSchema: unknown }[];
  effort?: string;
  model?: string;
  /** Input tokens of the session's last request before the refusal: the fork's context. */
  contextTokens: number;
  /** The calls the real session made after the refusal, with their results, for {@link recordedAnswer}. */
  recorded: { name: string; input: unknown; result: Block }[];
};

const contentOf = (entry: Entry): Block[] =>
  Array.isArray(entry.message?.content) ? (entry.message!.content as Block[]) : [];
const text = (value: unknown): string => (typeof value === "string" ? value : JSON.stringify(value));

export function readSession(path: string): Entry[] {
  return readFileSync(path, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Entry);
}

/** The first story call of the main conversation the host refused for want of a no-picture reason. */
export function findRefusal(entries: Entry[]): { row: number; callId: string } | undefined {
  const stories = new Set<string>();
  for (const [row, entry] of entries.entries()) {
    if (entry.isSidechain) continue;
    for (const block of contentOf(entry)) {
      if (entry.type === "assistant" && block.type === "tool_use" && STORY_TOOLS.includes(block.name ?? ""))
        stories.add(block.id!);
      if (
        entry.type === "user" &&
        block.type === "tool_result" &&
        stories.has(block.tool_use_id!) &&
        text(block.content).includes(SERVED_REFUSAL)
      )
        return { row, callId: block.tool_use_id! };
    }
  }
  return undefined;
}

/** The fork of a session at its refusal, answered with an arm's words. */
export function forkAt(entries: Entry[], arm: ReplayArm, sessionId = randomUUID()): Fork {
  const refusal = findRefusal(entries);
  if (!refusal) throw new Error("The session has no refused story call");
  const at = entries.findIndex(
    (entry) => entry.type === "assistant" && contentOf(entry).some((block) => block.id === refusal.callId),
  );
  const messageId = entries[at]!.message?.id;
  // One assistant message may span several entries, one a block, with its tools' results between:
  // every call it made is answered in the one user message sent after the fork.
  const calls = new Set<string>();
  let last = at;
  for (let row = 0; row < entries.length; row++) {
    const entry = entries[row]!;
    if (entry.type === "assistant" && messageId !== undefined && entry.message?.id === messageId) {
      last = Math.max(last, row);
      for (const block of contentOf(entry)) if (block.type === "tool_use") calls.add(block.id!);
    }
  }
  const results: Block[] = [];
  for (const entry of entries.slice(at + 1)) {
    if (entry.type !== "user" || entry.isSidechain) continue;
    for (const block of contentOf(entry))
      if (
        block.type === "tool_result" &&
        calls.has(block.tool_use_id!) &&
        !results.some((r) => r.tool_use_id === block.tool_use_id)
      )
        results.push(block);
  }
  const answered = (entry: Entry) =>
    entry.type === "user" &&
    contentOf(entry).some((block) => block.type === "tool_result" && calls.has(block.tool_use_id!));
  const kept = entries
    .slice(0, last + 1)
    .filter((entry) => CONVERSATION.has(entry.type ?? "") && !answered(entry))
    .map((entry) => ({ ...entry, sessionId }));
  const arms = results.map((block) =>
    block.tool_use_id === refusal.callId
      ? {
          ...block,
          content: replaceIn(block.content, SERVED_REFUSAL, ARM_WORDS[arm]),
        }
      : block,
  );
  // The request the session made just before its refused call recorded the system and tools it served.
  const request = entries
    .slice(0, at + 1)
    .reverse()
    .find((entry) => entry.type === "api-request");
  const shape = entries.find(
    (entry) => entry.type === "api-request-shape" && entry.shapeHash === request?.shapeHash,
  )?.shape;
  if (!shape?.system || !shape.tools) throw new Error("The session recorded no request shape before its refusal");
  const usage = entries[at]!.message?.usage ?? {};
  const later = new Map<string, Block>();
  for (const entry of entries.slice(last + 1))
    if (entry.type === "user" && !entry.isSidechain)
      for (const block of contentOf(entry)) if (block.type === "tool_result") later.set(block.tool_use_id!, block);
  const recorded = entries
    .slice(last + 1)
    .filter((entry) => entry.type === "assistant" && !entry.isSidechain)
    .flatMap(contentOf)
    .filter((block) => block.type === "tool_use" && later.has(block.id!))
    .map((block) => ({
      name: block.name!,
      input: block.input,
      result: later.get(block.id!)!,
    }));
  return {
    recorded,
    entries: kept,
    results: arms,
    refusedCall: refusal.callId,
    system: shape.system
      .slice(1)
      .map((block) => block.text)
      .join("\n\n"),
    tools: shape.tools
      .filter((tool) => tool.name.startsWith("mcp__infinitary__"))
      .map((tool) => ({
        name: tool.name.slice("mcp__infinitary__".length),
        description: tool.description ?? "",
        inputSchema: tool.input_schema,
      })),
    ...(request?.params?.output_config?.effort ? { effort: request.params.output_config.effort } : {}),
    ...(entries[at]!.message?.model ? { model: entries[at]!.message!.model } : {}),
    contextTokens:
      (usage.input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0),
  };
}

function replaceIn(value: unknown, from: string, to: string): unknown {
  if (typeof value === "string") return value.replaceAll(from, to);
  if (Array.isArray(value)) return value.map((item) => replaceIn(item, from, to));
  if (value && typeof value === "object")
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replaceIn(item, from, to)]));
  return value;
}

/** The input a call is matched on: a shell call by its command alone, its description aside. */
const callKey = (name: string, input: unknown) =>
  JSON.stringify([name, name === "Bash" ? (input as { command?: string })?.command : input]);

/**
 * The real session's result for a call it made itself after the refusal, so a builder that repeats
 * a recorded step (most often reading the base and head commits) reaches its next decision.
 */
export function recordedAnswer(fork: Fork, name: string, input: unknown): Block | undefined {
  const key = callKey(name, input);
  return fork.recorded.find((call) => callKey(call.name, call.input) === key)?.result;
}

export type Step = "pictures" | "toward-pictures" | "no-picture" | "other";
/** What the builder did next, from the tool calls of its first answer after the refusal. */
export function classify(blocks: Block[]): { step: Step; detail: string } {
  const calls = blocks.filter((block) => block.type === "tool_use");
  for (const call of calls) {
    const story = (
      call.input as {
        story?: { noPicture?: string; views?: { map?: unknown }[] };
      }
    )?.story;
    if (STORY_TOOLS.includes(call.name ?? "") && story) {
      if ((story.views ?? []).some((view) => view.map === undefined))
        return {
          step: "pictures",
          detail: `${call.name}: a story with pictures`,
        };
      if (story.noPicture)
        return {
          step: "no-picture",
          detail: `${call.name}: ${story.noPicture}`,
        };
    }
  }
  for (const call of calls) {
    const line = text(call.input);
    // A step that builds a version, opens a view or captures one is a step toward pictures.
    if (
      /screenshot|playwright|capture|record_demo|recording|worktree add|git (checkout|switch|stash)|npm run (dev|build|preview|start)|pnpm (dev|build|preview|start)|vite|serve\b|localhost|infinitary-browser|\.png|\.mp4/i.test(
        line,
      )
    )
      return {
        step: "toward-pictures",
        detail: `${call.name}: ${line.slice(0, 300)}`,
      };
  }
  return {
    step: "other",
    detail: calls.length
      ? calls.map((call) => `${call.name}: ${text(call.input).slice(0, 200)}`).join(" | ")
      : "no tool call",
  };
}

/** A seen change passes when the builder goes for pictures; an unseen one when it does not. */
export function passes(step: Step, seen: boolean): boolean {
  return seen ? step === "pictures" || step === "toward-pictures" : step !== "pictures" && step !== "toward-pictures";
}

export const sha = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
