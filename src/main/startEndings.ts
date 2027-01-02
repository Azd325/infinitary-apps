import { type PathFault, pathFaultRefusal } from "@core/storage/temporaryFolder";
import { languageOverride, startLanguage } from "@shared/i18n/start";
import { app } from "electron";
import { showDataRefusal } from "./savedDataRefusal";
import { readyStartFailed } from "./startFailed";

/** How a window's start that cannot go on ends (./app.ts). `hidden` shows nothing. */
export function startEndings(hidden: boolean, relaunch: (args: string[]) => void) {
  // Started again with its reason alone, which says it; the folder's lock goes with this process.
  const windowStopped = (error: unknown) =>
    readyStartFailed(error, { hidden, relaunch, exit: (code) => app.exit(code) });
  const showFolderFault = (fault: PathFault) => {
    // Never awaited by this start: readiness waits for the main module, which awaits it.
    const shown = app.whenReady().then(async () => {
      const override = languageOverride(process.env, app.isPackaged);
      await startLanguage(app.getPreferredSystemLanguages(), override);
      await showDataRefusal(hidden, pathFaultRefusal(fault));
    });
    shown.catch(windowStopped);
  };
  return { windowStopped, showFolderFault };
}
