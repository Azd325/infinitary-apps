import { hostPlatform } from "../core/platform";
import { heldOpen, installerHold } from "../core/update/windowsInstalling";

/**
 * What Electron starts (package.json's `main`): the app's entry
 * (./index.ts), unless a Windows installer is still writing this copy
 * (docs/alpha.md, "While an update installs"). Loading the app then fails on
 * whatever file is not there yet, and once the folder's lock is held a
 * failed start keeps every later one out. So this module reaches nothing but
 * Node's own modules before it knows (tests/window-loads-no-core.test.ts),
 * and a start it ends opens no data folder.
 */
if (hostPlatform() === "win32" && (await heldOpen(installerHold(process.execPath)))) {
  let code = 1;
  try {
    const { sayInstalling } = await import("./installingNotice");
    code = await sayInstalling();
  } catch (error) {
    // The words are files of this copy too, and may be the ones not written yet.
    process.stderr.write(`[update] could not say an update is being installed: ${String(error)}\n`);
  }
  process.exit(code);
} else {
  await import("./index");
}
