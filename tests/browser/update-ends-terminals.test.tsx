import { formatList } from "@shared/i18n/format";
import * as m from "@shared/i18n/messages.generated";
import type { PersonTerminal } from "@shared/personTerminals";
import { TERMINAL_HOME_ID } from "@shared/terminalStep";
import type { UpdateStatus } from "@shared/update";
import { createRoot } from "react-dom/client";
import { expect, test } from "vitest";
import { UpdatePanel } from "../../src/renderer/src/app/UpdateIndicator";
import { fakeBridge } from "./bridge";
import { freshHome } from "./freshHome";

// docs/terminals.md, "Where a terminal lives": an update ends this computer's
// terminals, so its step says which beside the button, before the click.

const NOW = 1_800_000_000_000;
const OFFERED: UpdateStatus = {
  currentVersion: "0.8.20",
  channel: "stable",
  latestVersion: "0.8.21",
  updateAvailable: true,
  releaseUrl: null,
  upgradeCommand: "",
  checkedAt: NOW,
  phase: "idle",
  install: { asksPassword: false, restarts: true },
  channelChoice: true,
};

const terminal = (run: string, more: Partial<PersonTerminal>): PersonTerminal => ({
  run,
  computer: TERMINAL_HOME_ID,
  name: "Studio",
  folder: "/srv/shop",
  home: false,
  shell: "zsh",
  startedAt: NOW,
  ...more,
});

test("an update names the terminals its button ends before the click", async () => {
  const bridge = fakeBridge(freshHome());
  bridge.answer("inf:terminal:list", {
    terminals: [terminal("shop", { project: "Shop" }), terminal("home", { home: true })],
  });
  Object.assign(window, { infinitary: bridge.api });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  try {
    root.render(<UpdatePanel status={OFFERED} now={NOW} onAction={() => {}} />);
    await expect
      .poll(() => host.querySelector("[data-update-terminals]")?.textContent)
      .toBe(
        m.updateEndsTerminals({
          names: formatList([
            m.terminalFolderOn({ folder: "Shop", computer: "Studio" }),
            m.terminalHomeOn({ computer: "Studio" }),
          ]),
        }),
      );
    bridge.answer("inf:terminal:list", { terminals: [] });
    bridge.push("inf:terminals", {});
    await expect.poll(() => host.querySelector("[data-update-terminals]")).toBeNull();
  } finally {
    root.unmount();
    host.remove();
  }
});
