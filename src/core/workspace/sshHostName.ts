import { execFileSync } from "node:child_process";
import { hostEnv } from "../hostEnv";

const read = new Map<string, string | undefined>();

/**
 * The host an SSH host alias names, as this computer's own `ssh` resolves
 * it from the person's SSH config (`ssh -G`, which prints the resolved
 * options and connects to nothing). Only the core on the computer that keeps
 * the task record installs it (`useSshHostName`), so the forge a project is
 * stamped with travels with it to a task on another computer
 * (`docs/forge.md`, "An SSH host alias"). Each alias is read once per run:
 * an SSH config edited later is read at the next start.
 */
export function sshHostName(alias: string): string | undefined {
  if (!read.has(alias)) read.set(alias, resolved(alias));
  return read.get(alias);
}

function resolved(alias: string): string | undefined {
  // Never hand ssh a word it could read as an option or a user@host.
  if (!/^[a-z0-9_][a-z0-9._-]*$/i.test(alias)) return undefined;
  try {
    const printed = execFileSync("ssh", ["-G", "--", alias], {
      env: hostEnv(),
      encoding: "utf8",
      // A config whose Match exec hangs must not hold the main process.
      timeout: 3_000,
      stdio: ["ignore", "pipe", "ignore"],
      windowsHide: true,
    });
    return hostNameIn(printed);
  } catch {
    return undefined;
  }
}

/** The `hostname` line of `ssh -G`'s output, lower case. */
export function hostNameIn(printed: string): string | undefined {
  const line = printed.split(/\r?\n/).find((entry) => entry.startsWith("hostname "));
  return line?.slice("hostname ".length).trim().toLowerCase() || undefined;
}
