import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { HOME_APP, stops, world } from "../../../tests/helpers/computerUpdateWorld";
import { scratchDir } from "../../../tests/helpers/scratchDirs";

import { type BackgroundContext, readInstalled, rewriteInBackground } from "../helper/background";
import * as packageCopy from "../helper/packageCopy";
import { trialPathOf } from "../helper/updateTrial";
import { hostEnv } from "../hostEnv";
import * as platform from "../platform";

vi.setConfig({ testTimeout: 10_000 });
afterEach(async () => {
  for (const stop of stops.splice(0).reverse()) await stop();
  vi.restoreAllMocks();
});

const oldVersion = "0.1.20";
const build = "#!/bin/sh\nexit 1\n";

// INF-7881's kept-copy route: the real home connection and watcher shell,
// with a controllable Linux probe and user's service manager on test hosts.
async function joinedPackage(eligible: boolean, nudge: boolean) {
  vi.spyOn(platform, "hostPlatform").mockReturnValue("linux");
  vi.spyOn(platform, "thisDeviceSystem").mockReturnValue({ system: "linux", chip: "x64" });
  vi.spyOn(packageCopy, "canKeepPackageCopy").mockResolvedValue(eligible);
  const linuxAppImage = join(scratchDir("infinitary-image-source-"), "infinitary.AppImage");
  writeFileSync(linuxAppImage, build, { mode: 0o700 });
  const at = await world({ linuxAppImage, nudge, fromAnotherMac: true });
  const sys = scratchDir("infinitary-systemd-");
  const request = join(sys, "systemd-request");
  const commands = join(sys, "systemctl-log");
  const systemctl = join(sys, "systemctl");
  writeFileSync(systemctl, `#!/bin/sh\nprintf '%s\\n' "$*" >> '${commands}'\n`, { mode: 0o700 });
  writeFileSync(join(sys, "systemd-run"), `#!/bin/sh\nshift 4\nprintf '%s' "$3" > '${request}'\n`, {
    mode: 0o700,
  });
  const context: BackgroundContext = {
    flavor: "release",
    dataDir: at.dataDir,
    uid: 1000,
    homeDir: sys,
    configHome: sys,
    runtime: () => "systemd",
    systemctl: Object.assign(
      async (args: readonly string[]) => ({
        ok: true,
        output: args.includes("show") ? "active" : "",
      }),
      { program: systemctl },
    ),
  };
  const service = { label: "infinitary-work.service", file: join(sys, "infinitary-work.service") };
  const executable = join(sys, "infinitary");
  writeFileSync(executable, "#!/bin/sh\nprintf '0.1.20\\n'\n", { mode: 0o700 });
  rewriteInBackground(context, service, { launcher: { executable, args: [] }, app: null, env: {} });
  const unit = readFileSync(service.file, "utf8");
  const record = readFileSync(join(at.dataDir, "installed.json"), "utf8");
  const old = () =>
    at.start(
      {
        appVersion: oldVersion,
        readsInstallation: true,
        packageKind: "deb",
        trialSeconds: 1,
        system: { system: "linux", chip: "x64" },
      },
      context,
    );
  const run = old();
  await expect.poll(() => at.view()?.otherVersion?.app).toBe(oldVersion);
  return { at, run, old, service, executable, unit, record, request, commands, context };
}

it("automatically fetches the Mac's AppImage before stopping the package and reports the kept copy when back", async () => {
  const { at, run, service, executable, context } = await joinedPackage(true, true);
  expect(await run.ended).toBe("updated");
  const kept = join(at.dataDir, "app", "infinitary.AppImage");
  expect(readInstalled(at.dataDir)).toEqual({ service, app: kept });
  expect(readFileSync(kept, "utf8")).toBe(build);
  expect(readFileSync(service.file, "utf8")).toContain(kept);
  expect(readFileSync(service.file, "utf8")).not.toContain(`"${executable}"`);
  expect(execFileSync(executable, { env: hostEnv(), encoding: "utf8" }).trim()).toBe(oldVersion);
  expect(existsSync(trialPathOf(at.dataDir))).toBe(true);
  at.start({ appVersion: HOME_APP, system: { system: "linux", chip: "x64" } }, context);
  await expect.poll(() => at.view()).toMatchObject({ workVersion: HOME_APP, keepsOwnCopy: true });
  await expect.poll(() => existsSync(trialPathOf(at.dataDir))).toBe(false);
  expect(at.nudged.updates).toEqual([at.deviceId]);
});

it("puts back the package unit and record when the first AppImage does not launch", async () => {
  const { at, run, old, service, unit, record, request, commands } = await joinedPackage(
    true,
    false,
  );
  const update = at.computers.update(at.deviceId);
  void update.catch(() => {});
  expect(await run.ended).toBe("updated");
  const kept = join(at.dataDir, "app", "infinitary.AppImage");
  expect(() => execFileSync(kept, { env: hostEnv() })).toThrow();
  execFileSync("/bin/sh", ["-c", readFileSync(request, "utf8")], { env: hostEnv() });
  expect(existsSync(kept)).toBe(false);
  expect(readFileSync(service.file, "utf8")).toBe(unit);
  expect(readFileSync(join(at.dataDir, "installed.json"), "utf8")).toBe(record);
  expect(readFileSync(commands, "utf8").trim().split("\n")).toEqual([
    "--user daemon-reload",
    "--user restart infinitary-work.service",
  ]);
  old();
  await expect.poll(() => at.view()?.otherVersion?.app).toBe(oldVersion);
  await update;
});

it("leaves an ineligible package alone and asks for its password only after a click", async () => {
  const { at, service, unit } = await joinedPackage(false, true);
  await expect.poll(() => at.nudged.raised.length).toBeGreaterThan(0);
  expect(at.nudged.updates).toEqual([]);
  expect(
    await at.computers.update(at.deviceId, { connection: true, packageFallback: true }),
  ).toMatchObject({ asks: "password", connection: true });
  expect(readFileSync(service.file, "utf8")).toBe(unit);
  expect(readInstalled(at.dataDir)).toEqual({ service, app: null });
});
