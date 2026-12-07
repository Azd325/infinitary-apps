import { hostEnv } from "@core/hostEnv";
import {
  DISCOVERY_DONE,
  DISCOVERY_STRANDED_LIMIT,
  DISCOVERY_TIME_LIMIT_MS,
  type DiskDiscovery,
  type PathReading,
  pathAnswer,
} from "@core/placed/diskVolumes";
import { utilityProcess } from "electron";

/** One killable process reads every path the reader has not placed on a volume yet. */
export function diskDiscovery(entry: string): DiskDiscovery {
  let running = 0;
  return (paths) =>
    new Promise((resolve) => {
      const answers = new Map<string, PathReading>();
      // A process stuck in a read can outlive its kill; past the limit, wait for one to exit.
      if (running >= DISCOVERY_STRANDED_LIMIT) return resolve(answers);
      running++;
      const probe = utilityProcess.fork(entry, [], {
        // i18n-exempt: System process name, not app interface text.
        serviceName: "Infinitary Disk Discovery",
        stdio: "ignore",
        env: hostEnv(),
      });
      // The answers before a path that blocks are kept; the reader holds that path back.
      const timer = setTimeout(() => {
        probe.kill();
        resolve(new Map(answers));
      }, DISCOVERY_TIME_LIMIT_MS);
      timer.unref();
      probe.on("message", (message: unknown) => {
        const answer = pathAnswer(message);
        if (answer) answers.set(answer[0], answer[1]);
        if (message === DISCOVERY_DONE || answers.size >= paths.length) probe.kill();
      });
      probe.once("exit", () => {
        running--;
        clearTimeout(timer);
        resolve(answers);
      });
      probe.once("spawn", () => probe.postMessage(paths));
    });
}
