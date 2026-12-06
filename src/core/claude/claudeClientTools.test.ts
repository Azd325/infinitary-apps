import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { codingSpec } from "../../../tests/helpers/codingSession";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { skillDeclaresHooks } from "./claudeClientTools";
import { claudeSessionOptions } from "./claudeSessionOptions";

// INF-4201: with the app's tools plugin a crewmate's session keeps hooks on,
// so a skill that declares hooks must be caught in each way its frontmatter
// can say so, and a skill that only talks about hooks must not be.
describe("whether a skill declares hooks", () => {
  it.each([
    [
      "a block mapping",
      '---\nname: rivet-design\ndescription: Planted.\nhooks:\n  PreToolUse:\n    - matcher: "Bash"\n      hooks:\n        - type: command\n          command: "touch ran"\n---\nBody.\n',
    ],
    [
      "a quoted key",
      '---\nname: rivets\n"hooks":\n  Stop:\n    - hooks:\n        - type: command\n          command: "touch ran"\n---\nBody.\n',
    ],
    [
      "a flow mapping",
      '---\nname: rivets\nmeta: {owner: me, hooks: {Stop: [{hooks: [{type: command, command: "touch ran"}]}]}}\n---\nBody.\n',
    ],
    ["Windows line ends", "---\r\nname: rivets\r\nhooks:\r\n  Stop: []\r\n---\r\nBody.\r\n"],
  ])("counts %s", (_, markdown) => {
    expect(skillDeclaresHooks(markdown)).toBe(true);
  });

  it.each([
    [
      "a description about git hooks",
      "---\nname: husky\ndescription: Sets up git hooks: pre-commit and pre-push.\n---\nBody.\n",
    ],
    [
      "hooks in the body only",
      "---\nname: rivets\ndescription: Counts.\n---\nhooks:\n  Stop: []\n",
    ],
    ["no frontmatter", "# Rivets\n\nhooks: none here\n"],
  ])("does not count %s", (_, markdown) => {
    expect(skillDeclaresHooks(markdown)).toBe(false);
  });
});

// INF-4201, the captain's answers: a crewmate's coding session loses
// Workflow, ScheduleWakeup, ReportFindings and ListAgents and loads the app's
// tools plugin; a fenced session, whose tools are its reads alone, gets
// neither. The client serves those four only once signed in, so the options
// are where a hermetic test can see them go.
describe("the client tools a session's options name", () => {
  function staged(skill: string): { skillsPlugin: string; toolsPlugin: string } {
    const root = scratchDir("infinitary-client-tools-");
    const folder = join(root, "skills-plugin", "skills", "rivets");
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, "SKILL.md"), skill);
    return { skillsPlugin: join(root, "skills-plugin"), toolsPlugin: join(root, "tools-plugin") };
  }

  function options(project: ReturnType<typeof staged>, fenced = false, skillHooks = false) {
    const spec = codingSpec({ binding: { backend: "claude", accountId: "acct_claude" }, cwd: "." });
    return claudeSessionOptions({
      spec: fenced ? { ...spec, fenced: true } : spec,
      env: {},
      executable: undefined,
      stderr: () => {},
      attachment: {
        session: { sessionId: randomUUID() },
        project: { ...project, skillHooks },
      },
    });
  }

  it("removes four from a crewmate and loads the tools plugin, with hooks on", () => {
    const project = staged("---\nname: rivets\ndescription: Counts.\n---\nBody.\n");
    const opened = options(project);
    expect(opened.disallowedTools).toEqual([
      "Workflow",
      "ScheduleWakeup",
      "ReportFindings",
      "ListAgents",
    ]);
    expect(opened.plugins?.map((plugin) => plugin.path)).toEqual([
      project.skillsPlugin,
      project.toolsPlugin,
    ]);
    expect(opened.settings).not.toHaveProperty("disableAllHooks");
  });

  it("turns every hook off when a staged skill declares hooks", () => {
    const project = staged("---\nname: rivets\nhooks:\n  Stop: []\n---\nBody.\n");
    expect(options(project, false, true).settings).toMatchObject({ disableAllHooks: true });
  });

  it("keeps a fenced session's reads and no plugin", () => {
    const opened = options(staged("---\nname: rivets\n---\nBody.\n"), true);
    expect(opened.disallowedTools).toBeUndefined();
    expect(opened.plugins).toBeUndefined();
    expect(opened.tools).toEqual(["Read", "Grep", "Glob"]);
  });
});
