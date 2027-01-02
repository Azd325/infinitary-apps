import { constants } from "node:os";
import { platformProfile } from "@shared/platform";

/**
 * What ended a panel's process that the app did not end itself
 * (docs/personal-panels.md, "What ended it"). The process says so itself,
 * in an `exiting` message from Node's exit event, when its own code ends it;
 * a signal, or the system taking its memory back, leaves it no such word.
 * The number a host gives at the end cannot tell them apart: Electron's is
 * 15 both for SIGTERM and for the code's own exit 15.
 */
export type PanelEnd = {
  /** Its own code ended it, as the process said before it went. */
  ownExit: boolean;
  /** The signal that ended it, where the system names one. */
  signal: string | null;
  /** The code it ended with; null for a signal. */
  exitCode: number | null;
};

/**
 * `said` is the code the process's own word carried, or undefined with no
 * word. `signal` is the host's own name for the signal; a host that leaves
 * it undefined, as Electron does, gives the signal's number as the code on
 * a Mac and on Linux, and Windows has codes alone.
 */
export function panelEnd(
  said: number | undefined,
  code: number | null,
  signal: string | null | undefined,
  platform: NodeJS.Platform,
): PanelEnd {
  if (said !== undefined) return { ownExit: true, signal: null, exitCode: said };
  if (signal) return { ownExit: false, signal, exitCode: null };
  const named =
    signal === undefined && code !== null && !platformProfile(platform).windows
      ? signalNamed(code)
      : null;
  return { ownExit: false, signal: named, exitCode: named ? null : code };
}

/** A signal's name by its number, with or without the 128 a core dump or a shell adds. */
function signalNamed(code: number): string | null {
  const number = code > 128 ? code - 128 : code;
  const found = Object.entries(constants.signals).find(([, value]) => value === number);
  return found?.[0] ?? null;
}
