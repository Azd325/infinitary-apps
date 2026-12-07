import { AsyncLocalStorage } from "node:async_hooks";
import { APP_TOOL_COMMANDS_SETTING, appToolCommandsOn } from "../../src/core/axi/appToolSwitch.ts";
import { isBridgedAppTool } from "../../src/core/axi/appToolRegistry.ts";
import { SETTING_PREFIXES } from "../../src/shared/envSettings.ts";
import { SHELL_STAND_IN } from "./commandShell.ts";

/**
 * Which way an evaluated crewmate reaches the app's tools (docs/account-evaluation.md, "Tools or
 * commands"): `tools`, as every crewmate is served today, or `commands`, with the switch
 * (src/core/axi/appToolSwitch.ts) turned on for every runtime by its environment setting.
 */
export type ToolArm = "tools" | "commands";
export const TOOL_ARMS: readonly ToolArm[] = ["tools", "commands"];

export function toolArmOf(word: string | undefined): ToolArm {
  if (word === undefined) return "tools";
  if (word === "tools" || word === "commands") return word;
  throw new Error(`Unknown tool arm ${word}: name tools or commands`);
}

/** The environment setting a commands arm runs under, which turns every runtime's switch on. */
export const COMMANDS_ARM_ENV: Readonly<Record<string, string>> = {
  [`${SETTING_PREFIXES[0]}${APP_TOOL_COMMANDS_SETTING}`]: "all",
};

/** The switch an isolated host reads in `arm`: the real switch, on for every runtime only in `commands`. */
export function armSwitch(arm: ToolArm): (backend: string) => boolean {
  const env = arm === "commands" ? COMMANDS_ARM_ENV : {};
  return (backend) => appToolCommandsOn(backend, { version: "evaluation", env });
}

/**
 * Put `arm`'s environment setting on `env`, and take any earlier one off, so a tools arm never
 * inherits a commands setting from the shell that started it.
 */
export function applyToolArm(arm: ToolArm, env: NodeJS.ProcessEnv = process.env): void {
  for (const prefix of SETTING_PREFIXES) delete env[`${prefix}${APP_TOOL_COMMANDS_SETTING}`];
  if (arm === "commands") Object.assign(env, COMMANDS_ARM_ENV);
}

const current = new AsyncLocalStorage<ToolArm>();

/**
 * Prepare a case's host in `arm`. A module's own host wraps the shared isolated host
 * (`approvalHost`), which reads the arm from here, so every module runs in either arm unchanged.
 */
export function inToolArm<T>(arm: ToolArm, work: () => T): T {
  return current.run(arm, work);
}

/** The arm the host being prepared runs in: tools unless a runner asked for commands. */
export function toolArm(): ToolArm {
  return current.getStore() ?? "tools";
}

/**
 * Why a prepared builder seat does not serve `arm`, or undefined when it does: in `tools` no
 * stand-in shell; in `commands` the stand-in and no bridged app tool. A first mate keeps its tools
 * in both arms. A module whose host ignores the arm is refused here rather than run as tools twice.
 */
export function armMismatch(
  arm: ToolArm,
  role: "firstmate" | "builder",
  tools: readonly { name: string }[],
): string | undefined {
  const shell = tools.some((tool) => tool.name === SHELL_STAND_IN);
  const bridged = tools.filter((tool) => isBridgedAppTool(tool.name)).map((tool) => tool.name);
  if (role === "firstmate" || arm === "tools")
    return shell ? `A ${role} seat in the ${arm} arm was served the shell stand-in` : undefined;
  if (!shell) return "A builder seat in the commands arm was not served the shell stand-in";
  if (bridged.length > 0)
    return `A builder seat in the commands arm was still served ${bridged.join(", ")} as tools`;
  return undefined;
}
