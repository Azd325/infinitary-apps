import { expect, it } from "vitest";
import { electronAwakePort } from "./awakeHold";

/**
 * infinitary-labs/infinitary-apps#2496: a successful work join over SSH
 * prints a raw error when the awake port listens on Linux. macOS and
 * Windows keep both listeners.
 */
it.each(["linux", "darwin", "win32"] as const)("power events heard on %s", async (platform) => {
  const heard: string[] = [];
  electronAwakePort({
    electron: {
      powerSaveBlocker: {} as never,
      powerMonitor: {
        isOnBatteryPower: () => false,
        on: (event: string) => heard.push(event),
      } as never,
    },
    platform,
    packaged: true,
    env: { PATH: "/usr/bin:/bin" },
    childEnv: () => ({ PATH: "/usr/bin:/bin" }),
    ready: Promise.resolve(),
    desktop: { take: async () => undefined },
  });
  await Promise.resolve();
  expect(heard).toEqual(platform === "linux" ? [] : ["on-ac", "on-battery"]);
});
