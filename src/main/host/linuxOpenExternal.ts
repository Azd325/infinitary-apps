import { spawn } from "node:child_process";
import { hostEnv } from "@core/hostEnv";

/**
 * How long to watch `xdg-open` for an immediate failure before assuming it
 * launched a browser that stays in the foreground. Electron's own Linux
 * `shell.openExternal` spawns `xdg-open` fire-and-forget and resolves even
 * when `xdg-open` exits 3 ("no method available") or is missing from PATH.
 */
export const LINUX_OPEN_EARLY_EXIT_MS = 1_500;

export type LinuxOpenExternalOptions = {
  command?: string;
  env?: NodeJS.ProcessEnv;
  earlyExitMs?: number;
};

/**
 * Open a URL on Linux via `xdg-open` using `hostEnv()`. Rejects when the
 * binary cannot be spawned or exits non-zero within `earlyExitMs`; resolves
 * on exit 0 or once `xdg-open` has stayed alive past the early-exit window.
 */
export function openExternalOnLinux(
  url: string,
  options: LinuxOpenExternalOptions = {},
): Promise<void> {
  const command = options.command ?? "xdg-open";
  const env = options.env ?? hostEnv();
  const earlyExitMs = options.earlyExitMs ?? LINUX_OPEN_EARLY_EXIT_MS;

  return new Promise<void>((resolve, reject) => {
    const child = spawn(command, [url], {
      env,
      stdio: ["ignore", "ignore", "pipe"],
      detached: true,
    });

    let settled = false;
    let stderr = "";
    const onStderr = (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    };
    child.stderr?.on("data", onStderr);

    const detach = () => {
      child.stderr?.off("data", onStderr);
      child.stderr?.resume();
      (child.stderr as { unref?: () => void } | null)?.unref?.();
      child.unref();
    };

    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      child.off("error", onError);
      child.off("exit", onExit);
      if (error) reject(error);
      else resolve();
    };

    const onError = (caught: NodeJS.ErrnoException) => {
      const code = caught.code ? ` (${caught.code})` : "";
      // i18n-exempt: internal diagnostic error; the sign-in step renders its own catalog message
      finish(new Error(`Could not start ${command}${code}: ${caught.message}`));
    };

    const onExit = (code: number | null, signal: NodeJS.Signals | null) => {
      if (code === 0) {
        detach();
        finish();
        return;
      }
      const detail = stderr.trim();
      // i18n-exempt: internal diagnostic error; the sign-in step renders its own catalog message
      const why = signal ? `signal ${signal}` : `exit code ${code ?? "unknown"}`;
      // i18n-exempt: internal diagnostic error; the sign-in step renders its own catalog message
      finish(new Error(`${command} failed with ${why}${detail ? `: ${detail}` : ""}`));
    };

    const timer = setTimeout(() => {
      detach();
      finish();
    }, earlyExitMs);

    child.on("error", onError);
    child.on("exit", onExit);
  });
}
