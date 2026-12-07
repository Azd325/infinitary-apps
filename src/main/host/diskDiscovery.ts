import { hostEnv } from "@core/hostEnv";
import {
  DISCOVERY_DONE,
  type DiskDiscovery,
  type PathReading,
  pathAnswer,
} from "@core/placed/diskVolumes";
import { utilityProcess } from "electron";

const DISCOVERY_TIME_LIMIT_MS = 2_000;

/** One killable process reads every path the reader has not placed on a volume yet. */
export function diskDiscovery(entry: string): DiskDiscovery {
  return (paths) =>
    new Promise((resolve) => {
      const answers = new Map<string, PathReading>();
      const probe = utilityProcess.fork(entry, [], {
        // i18n-exempt: System process name, not app interface text.
        serviceName: "Infinitary Disk Discovery",
        stdio: "ignore",
        env: hostEnv(),
      });
      const timer = setTimeout(() => probe.kill(), DISCOVERY_TIME_LIMIT_MS);
      timer.unref();
      probe.on("message", (message: unknown) => {
        const answer = pathAnswer(message);
        if (answer) answers.set(answer[0], answer[1]);
        if (message === DISCOVERY_DONE || answers.size >= paths.length) probe.kill();
      });
      // The reader starts no other discovery until this process has actually exited. A path
      // that blocks past the limit stays unanswered; the answers before it are kept.
      probe.once("exit", () => {
        clearTimeout(timer);
        resolve(answers);
      });
      probe.once("spawn", () => probe.postMessage(paths));
    });
}
