import { spawn } from "node:child_process";
import { hostEnv } from "@core/hostEnv";
import { windowsPowerShell, windowsPowerShellEnv } from "@core/storage/ownerOnly";
import { RUN_INSTALLER_SCRIPT } from "@core/update/windowsInstall";

/**
 * Asks Windows' own process service to run a PowerShell script that outlives
 * this program, through the update's starter (`RUN_INSTALLER_SCRIPT`): a
 * child of this program would end with it. True once Windows started it.
 */
export function startOutlivingScript(
  script: string,
  spawnImpl: typeof spawn = spawn,
): Promise<boolean> {
  return new Promise((resolve) => {
    const env = hostEnv();
    try {
      const child = spawnImpl(
        windowsPowerShell(env),
        ["-NoProfile", "-NonInteractive", "-Command", RUN_INSTALLER_SCRIPT],
        {
          env: {
            ...windowsPowerShellEnv(env),
            INFINITARY_UPDATE_HAND_OVER: Buffer.from(script, "utf16le").toString("base64"),
          },
          stdio: "ignore",
          windowsHide: true,
        },
      );
      child.once("error", () => resolve(false));
      child.once("exit", (code) => resolve(code === 0));
    } catch {
      resolve(false);
    }
  });
}
