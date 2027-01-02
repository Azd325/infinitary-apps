import { open } from "node:fs/promises";
import { join, win32 } from "node:path";

/**
 * Whether a Windows update is being installed right now (docs/alpha.md,
 * "While an update installs"). Two programs each hold one file open while
 * they work, so a program that was killed leaves a file nobody holds, which
 * reads as no update: the installer, a file beside the folder it replaces
 * (packaging/build/installer.nsh), and the hand-over that runs it, a file in
 * the data folder (`windowsHandOverScript`, ./windowsInstall.ts).
 *
 * The app's entry reads the first before any of the app loads
 * (src/main/start.ts), since an installer still copying has not written
 * everything the app needs: this module uses Node's own modules alone.
 */

/** What the installer's file adds to the install folder's own path; installer.nsh writes the same. */
export const INSTALLER_HOLD_SUFFIX = ".installing";

/** The file in the data folder the hand-over holds until it opens a copy again, or the installer that opened one ended. */
export const HAND_OVER_HOLD = "update.installing";

/** The file the installer holds while it replaces the folder this program runs from. */
export function installerHold(executable: string): string {
  return `${win32.dirname(executable)}${INSTALLER_HOLD_SUFFIX}`;
}

export function handOverHold(dataRoot: string): string {
  return join(dataRoot, HAND_OVER_HOLD);
}

/**
 * Whether a program holds the file open for writing: Windows refuses a
 * second writer (`EBUSY`). Every other answer, a file that is missing or may
 * not be opened included, is no sign of an update.
 */
export async function heldOpen(file: string, opened: typeof open = open): Promise<boolean> {
  try {
    await (await opened(file, "r+")).close();
    return false;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EBUSY";
  }
}

/** Whether an update is being installed over the program at `executable`, by its hand-over or its installer. */
export async function updateInstalling(dataRoot: string, executable: string): Promise<boolean> {
  return (await heldOpen(handOverHold(dataRoot))) || (await heldOpen(installerHold(executable)));
}
