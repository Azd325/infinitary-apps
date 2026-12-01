import { execFile } from "node:child_process";
import { rmSync } from "node:fs";
import { basename, join } from "node:path";
import { LINUX_APP_FILE, SANDBOX_PROBE } from "../devices/farSystems";
import { hostEnv } from "../hostEnv";
import {
  type BackgroundContext,
  backgroundState,
  rewriteInBackground,
  type Service,
} from "./background";
import { fetchedLauncher, keepApp } from "./join";
import {
  beginTrial,
  disarmTrial,
  putBack,
  setAside,
  setAsidePath,
  trialInProgress,
  trialWatchOf,
  watchTrial,
} from "./updateTrial";

// FUSE 2's library alone does not give the user's AppImage a mount device.
// i18n-exempt: shell probe, not a displayed message.
const FUSE_PROBE = `test -c /dev/fuse && test -r /dev/fuse && test -w /dev/fuse && PATH="$PATH:/sbin:/usr/sbin" ldconfig -p | grep -q '^[[:space:]]*libfuse[.]so[.]2[[:space:]]'`;

export async function canKeepPackageCopy(
  context: BackgroundContext,
  service: Service,
): Promise<boolean> {
  if (!("systemctl" in context) || !trialWatchOf(context, service)) return false;
  if ((await backgroundState(context, service)) !== "running") return false;
  return new Promise((resolve) => {
    execFile(
      "/bin/sh",
      ["-c", `${SANDBOX_PROBE} && ${FUSE_PROBE}`],
      { env: hostEnv(), timeout: 3_000 },
      (error) => resolve(!error),
    );
  });
}

export async function keepPackageCopy(
  { context, env }: { context: BackgroundContext; env: Readonly<Record<string, string>> },
  service: Service,
  bundle: string,
  seconds?: number,
): Promise<void> {
  const watch = trialWatchOf(context, service);
  if (!("systemctl" in context) || !watch?.wrap.length || basename(bundle) !== LINUX_APP_FILE)
    throw new Error("This run cannot start the home's AppImage on trial.");
  const { dataDir } = context;
  const previous = setAsidePath(dataDir);
  const pairs = setAside(previous, [
    { path: service.file },
    { path: join(dataDir, "installed.json") },
  ]);
  if (pairs.length !== 2) {
    rmSync(previous, { recursive: true, force: true });
    throw new Error("This run cannot save its package service and install record.");
  }
  let kept: string | undefined;
  let trial = false;
  let switching = false;
  const reload = () => context.systemctl(["--user", "daemon-reload"]);
  try {
    kept = keepApp(bundle, dataDir);
    const copy = fetchedLauncher(kept);
    if (!copy) throw new Error("This run could not keep the home's AppImage.");
    // Probe again at launch; the service must not let an AppImage launcher fall back to no sandbox.
    const launcher = {
      executable: "/bin/sh",
      args: [
        "-c",
        // i18n-exempt: the systemd launcher’s shell command.
        `${SANDBOX_PROBE} || exit 1; exec "$@"`,
        "infinitary",
        copy.executable,
        ...copy.args,
      ],
    };
    beginTrial(dataDir, kept, previous);
    trial = true;
    await watchTrial(dataDir, watch, {
      seconds,
      required: true,
      restore: { restore: pairs, remove: [kept], commands: watch.reload(service) },
    });
    if (!trialInProgress(dataDir)) throw new Error("The update trial expired before switching.");
    switching = true;
    rewriteInBackground(context, service, { launcher, env, app: kept, recordFirst: true });
    // Reload without stopping this run; systemd starts the new unit when the run exits.
    if (!(await reload()).ok) throw new Error("The user service could not read the new unit.");
  } catch (error) {
    if (trial && !disarmTrial(dataDir)) throw error;
    if (switching) putBack(pairs, previous);
    else rmSync(previous, { recursive: true, force: true });
    if (kept) rmSync(kept, { force: true });
    if (switching && !(await reload()).ok)
      throw new Error("The package unit is back on disk, but systemd could not reload it.", {
        cause: error,
      });
    throw error;
  }
}
