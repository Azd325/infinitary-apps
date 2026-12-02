import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { encodeClaudeProjectDir } from "../claude/claudeTranscript";
import { ClaudeFiles } from "./outsideDataFiles";

const SESSION = "b0cd136b-1ae0-4fc3-b4e1-3c8a17807411";

// docs/task-retention.md, "Words from outside": words from outside go from
// Claude's own files too. Each Claude account keeps its sessions in a folder
// of its own, and a conversation moved between accounts leaves a copy in
// each (docs/claude-client.md), so every copy must be found.
describe("the Claude client's files of a session", () => {
  function world() {
    const home = scratchDir("fm-claude-files-");
    const cwd = join(home, "worktrees", "task-1");
    const place = (folder: string) => {
      const dir = join(home, folder, "projects", encodeClaudeProjectDir(cwd));
      mkdirSync(join(dir, SESSION, "tool-results"), { recursive: true });
      writeFileSync(join(dir, `${SESSION}.jsonl`), "{}\n");
      writeFileSync(join(dir, SESSION, "tool-results", "toolu_01.txt"), "spilled output");
      return dir;
    };
    const moved = place(".claude-infinitary-one");
    const kept = place(".claude-infinitary-two");
    const folders = [".claude", ".claude-infinitary-one", ".claude-infinitary-two"].map((name) =>
      join(home, name),
    );
    const expected = [moved, kept].flatMap((dir) => [
      join(dir, `${SESSION}.jsonl`),
      join(dir, SESSION, "tool-results", "toolu_01.txt"),
    ]);
    return { cwd, folders, expected };
  }

  it("finds the transcript and its outputs in every account's folder, for one conversation", () => {
    const { cwd, folders, expected } = world();
    expect(new ClaudeFiles(folders, false).filesOf(SESSION, cwd).sort()).toEqual(expected.sort());
  });

  it("finds the same copies on a full pass that lists the folders once", () => {
    const { cwd, folders, expected } = world();
    expect(new ClaudeFiles(folders, true).filesOf(SESSION, cwd).sort()).toEqual(expected.sort());
  });
});
