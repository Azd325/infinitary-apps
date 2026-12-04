import { mkdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { query, type SDKUserMessage } from "@anthropic-ai/claude-agent-sdk";
import { claudeEnvFor, resolveClaudeExecutable } from "../../src/core/claude/claudeCli.ts";
import { CLAUDE_SESSION_ENV } from "../../src/core/claude/claudeSessionOptions.ts";
import { claudeToolServer } from "../../src/core/claude/claudeTaskTools.ts";
import { hostEnv } from "../../src/core/hostEnv.ts";
import type { BoundTool } from "../../src/core/session/tools.ts";
import { type Block, classify, type Fork, recordedAnswer, type Step } from "./refusalReplay.ts";

/** A call the real session never made is refused before it runs, and the replay ends there. */
const STOP = "This replay ends at your next step; no tool runs.";
/** Repeated recorded calls the replay answers before it stops at the next one. */
const MAX_TURNS = 6;

const resultText = (block: Block): string =>
  typeof block.content === "string"
    ? block.content
    : Array.isArray(block.content)
      ? (block.content as Block[]).map((part) => (part.type === "text" ? (part.text ?? "") : "")).join("\n")
      : "";

export type ReplayAnswer = {
  step: Step;
  detail: string;
  /** The answer's blocks, thinking left out. */
  blocks: unknown[];
  ended: "answered" | "failed";
  usage?: unknown;
  modelUsage?: unknown;
};

/** The client's folder name for a working directory under an account's projects folder. */
const projectFolder = (cwd: string) => cwd.replace(/[^a-zA-Z0-9]/g, "-");

/**
 * Run one fork on the account's own Claude folder: the forked transcript is written under its
 * projects folder and resumed as a fork. A call the real session also made after the refusal gets
 * that session's recorded result (a shell call reads it back with `cat` from the scratch folder,
 * so no command of the session runs); the replay ends at the first story, step toward pictures,
 * or call without a record, and both transcripts are removed again.
 */
export async function replayOnce(
  fork: Fork,
  input: { configDir: string; model: string; scratch: string },
): Promise<ReplayAnswer> {
  mkdirSync(input.scratch, { recursive: true });
  const cwd = realpathSync(input.scratch);
  const folder = join(input.configDir, "projects", projectFolder(cwd));
  const sessionId = fork.entries[0]?.sessionId ?? "";
  mkdirSync(folder, { recursive: true });
  writeFileSync(
    join(folder, `${sessionId}.jsonl`),
    `${fork.entries.map((entry) => JSON.stringify({ ...entry, cwd })).join("\n")}\n`,
  );
  const abort = new AbortController();
  const tools: BoundTool[] = fork.tools.map((tool) => ({
    name: tool.name,
    label: tool.name,
    description: tool.description,
    parameters: tool.inputSchema as BoundTool["parameters"],
    run: async (params: unknown) => {
      const recorded = recordedAnswer(fork, `mcp__infinitary__${tool.name}`, params);
      if (!recorded) throw new Error(STOP);
      if (recorded.is_error) throw new Error(resultText(recorded));
      return { text: resultText(recorded) };
    },
  }));
  let readBacks = 0;
  // The only guard on every tool, built-in or the app's: a call without a record ends the replay.
  const guard = async (input: { tool_name: string; tool_input: unknown }) => {
    const recorded = recordedAnswer(fork, input.tool_name, input.tool_input);
    const allowed =
      recorded !== undefined && (input.tool_name === "Bash" || input.tool_name.startsWith("mcp__infinitary__"));
    if (!allowed) {
      abort.abort();
      return {
        hookSpecificOutput: {
          hookEventName: "PreToolUse" as const,
          permissionDecision: "deny" as const,
          permissionDecisionReason: STOP,
        },
      };
    }
    if (input.tool_name !== "Bash")
      return {
        hookSpecificOutput: {
          hookEventName: "PreToolUse" as const,
          permissionDecision: "allow" as const,
        },
      };
    const file = join(cwd, `recorded-${readBacks++}.txt`);
    writeFileSync(file, resultText(recorded));
    return {
      hookSpecificOutput: {
        hookEventName: "PreToolUse" as const,
        permissionDecision: "allow" as const,
        updatedInput: { command: `cat '${file}'` },
      },
    };
  };
  async function* prompt(): AsyncGenerator<SDKUserMessage> {
    yield {
      type: "user",
      message: { role: "user", content: fork.results as never },
      parent_tool_use_id: null,
    };
  }
  const blocks: { type: string; [key: string]: unknown }[] = [];
  let failure: string | undefined;
  let usage: unknown;
  let modelUsage: unknown;
  try {
    for await (const message of query({
      prompt: prompt(),
      options: {
        cwd,
        abortController: abort,
        resume: sessionId,
        forkSession: true,
        env: {
          ...claudeEnvFor(hostEnv(), input.configDir),
          ...CLAUDE_SESSION_ENV,
          CLAUDE_CODE_MAX_RETRIES: "0",
        },
        settingSources: [],
        strictMcpConfig: true,
        systemPrompt: fork.system,
        mcpServers: { infinitary: claudeToolServer(tools) } as never,
        model: input.model,
        ...(fork.effort ? { effort: fork.effort as never } : {}),
        maxTurns: MAX_TURNS,
        // The hook decides every call; anything that still reaches a permission prompt is refused.
        canUseTool: async () => ({
          behavior: "deny",
          message: STOP,
          interrupt: true,
        }),
        hooks: {
          PreToolUse: [{ hooks: [async (input) => guard(input as never)] }],
        },
        ...(resolveClaudeExecutable() ? { pathToClaudeCodeExecutable: resolveClaudeExecutable()! } : {}),
      },
    })) {
      if (message.type === "assistant" && !message.parent_tool_use_id) {
        usage = message.message.usage;
        for (const block of message.message.content as { type: string }[])
          if (block.type !== "thinking" && block.type !== "redacted_thinking") blocks.push(block as never);
        if (classify(blocks as never).step !== "other") abort.abort();
      }
      if (message.type === "result") {
        modelUsage = message.modelUsage;
        break;
      }
    }
  } catch (error) {
    // The abort that ends the replay at its first call surfaces as an error; any other is a failure.
    if (!abort.signal.aborted) failure = error instanceof Error ? error.name : "failed";
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
  const ended: ReplayAnswer["ended"] = blocks.length > 0 && !failure ? "answered" : "failed";
  const { step, detail } = classify(blocks as never);
  return { step, detail, blocks, ended, usage, modelUsage };
}
