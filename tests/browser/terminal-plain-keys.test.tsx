import type { PanelCommand } from "@shared/keyboard";
import { keymapSnapshot, presetKeymap } from "@shared/keymap";
import type { PersonTerminal } from "@shared/personTerminals";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { useShellStore } from "../../src/renderer/src/app/store";
import {
  chooseTerminal,
  endTerminal,
  openTerminals,
} from "../../src/renderer/src/terminals/personTerminals";
import { fakeBridge } from "./bridge";
import { command } from "./cardVisual";
import { freshHome, subscribed } from "./freshHome";
import { messageBox } from "./prompt";
import { openSize, openWindow } from "./window";

/**
 * The terminals' card holds typed keys only for a terminal on its way
 * (docs/terminals.md, "Your own terminals"): otherwise they are the window's,
 * as on any card (docs/keyboard.md, "Keys used when not typing").
 */

const on = (computer: string): PersonTerminal => ({
  run: `${computer}-run`,
  computer,
  name: computer,
  folder: `/home/${computer}`,
  home: true,
  shell: "zsh",
  startedAt: 1_800_000_000_000,
});

test("with no terminal on its way, a plain key on the terminals' card runs its command", async () => {
  const bridge = fakeBridge(subscribed(freshHome()));
  const vim = { saved: presetKeymap("vim"), unreadable: false };
  bridge.answer("inf:keyboard:keymap", keymapSnapshot(vim, 1));
  bridge.answer("inf:keyboard:panels", (panels) =>
    keymapSnapshot(vim, 1, panels as PanelCommand[]),
  );
  // The app runs the key's command in the window, as its own keyboard does.
  bridge.answer("inf:keyboard:offer", (press) => {
    if (press.key === "i") command(bridge, "focus.main-message");
    return { ok: true };
  });
  let listed = [on("laptop"), on("box")];
  bridge.answer("inf:terminal:list", () => ({ terminals: listed }));
  bridge.answer("inf:terminal:resize", { ok: true });
  bridge.answer("inf:terminal:read", () => new Promise<never>(() => {}));
  bridge.answer("inf:terminal:end", { ended: false, running: "sleep" });
  await openSize();
  await openWindow(bridge);
  useShellStore.setState({ privateDetailsShown: true });
  const shown = () => document.querySelector<HTMLElement>("[data-terminal-shown]");
  const inShell = () => document.activeElement?.closest("[data-terminal-shown]") != null;
  const keyRuns = async () => {
    // Long enough for the view to have answered what was asked of it.
    await new Promise((later) => setTimeout(later, 100));
    document.querySelector<HTMLElement>("[data-window-region=card]")?.focus();
    await userEvent.keyboard("i");
    await expect.poll(() => document.activeElement === messageBox()).toBe(true);
    expect((messageBox() as HTMLTextAreaElement).value).toBe("");
  };
  await expect.poll(messageBox).not.toBeNull();
  await openTerminals();
  await expect.poll(inShell).toBe(true);

  // A tab pressed.
  await userEvent.click(document.querySelector('[role=tab][aria-selected="false"]') as Element);
  await expect.poll(() => shown()?.dataset.terminalShown).toBe("laptop-run");
  await keyRuns();

  // End's question is up as the terminal is asked for again.
  await endTerminal();
  await expect.poll(() => document.querySelector("[data-terminal-ending]")).not.toBeNull();
  await openTerminals();
  await keyRuns();
  chooseTerminal("box-run");

  // Covered while personal details are hidden.
  useShellStore.setState({ privateDetailsShown: false });
  await openTerminals();
  await expect.poll(() => document.querySelector("[data-terminal-cover]")).not.toBeNull();
  await keyRuns();
  useShellStore.setState({ privateDetailsShown: true });

  // Closed by its computer's switch.
  listed = [{ ...on("box"), closed: "switch" }];
  bridge.push("inf:terminals", {});
  await expect.poll(() => shown()?.dataset.terminalState).toBe("closed");
  await openTerminals();
  await keyRuns();
});
