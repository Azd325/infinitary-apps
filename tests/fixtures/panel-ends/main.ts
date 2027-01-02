import { join } from "node:path";
import { type PanelEnd, panelEnd } from "@core/panels/panelEnds";
import type { PanelChildMessage } from "@core/panels/panelProtocol";
import { app } from "electron";
import { createPanelProcessSpawner } from "../../../src/main/host/panelProcess";

/**
 * A bare Electron app running a panel's process through the product's own
 * spawner, for `src/main/host/panelProcess.windows.integration.test.ts`. The
 * built process is beside this entry.
 */
declare global {
  /** Starts a panel from a compiled module, has it end, and says how the app read that end. */
  var panelEnds:
    | ((entryUrl: string, by: "its own code" | "outside") => Promise<PanelEnd>)
    | undefined;
}

void app.whenReady().then(() => {
  const spawner = createPanelProcessSpawner(join(import.meta.dirname, "panelProcess.mjs"));
  globalThis.panelEnds = (entryUrl, by) =>
    new Promise((resolve) => {
      const child = spawner.spawn();
      let said: number | undefined;
      child.onMessage((raw) => {
        const message = raw as PanelChildMessage;
        if (message.type === "exiting") said = message.code;
        if (message.type !== "loaded") return;
        if (by === "outside") process.kill(child.pid as number, "SIGTERM");
        else child.postMessage({ type: "invoke", call: 1, action: "end", input: null });
      });
      child.onExit((code, signal) => resolve(panelEnd(said, code, signal, process.platform)));
      child.postMessage({
        type: "load",
        entryUrl,
        id: "ends",
        minIntervalMs: 60_000,
        beatMs: 250,
        maxBytes: 1024 * 1024,
      });
    });
});
app.on("window-all-closed", () => {});
