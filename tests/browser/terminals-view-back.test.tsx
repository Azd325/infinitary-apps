import * as m from "@shared/i18n/messages.generated";
import type { PersonTerminal } from "@shared/personTerminals";
import { expect, test } from "vitest";
import { useShellStore } from "../../src/renderer/src/app/store";
import { openTerminalOn, openTerminals } from "../../src/renderer/src/terminals/personTerminals";
import { fakeBridge } from "./bridge";
import { freshHome } from "./freshHome";
import { openSize, openWindow } from "./window";

/**
 * The person's own terminals as the view comes back (docs/terminals.md, "Your
 * own terminals"): the tabs are what is open now, whatever a link did
 * meanwhile, and one this window may not show says what closed it.
 */

const onBox = (run: string, closed: PersonTerminal["closed"]): PersonTerminal => ({
  run,
  computer: "box",
  name: "Build box",
  folder: "/srv/shop",
  home: false,
  shell: "zsh",
  startedAt: 1_800_000_000_000,
  closed,
});

test("the view reads what is open each time it comes back, waits on no hung link for it, gives what comes the keyboard, and says whether a policy or the switch closed one", async () => {
  const bridge = fakeBridge(freshHome());
  bridge.answer("inf:terminal:places", { places: [] });
  bridge.answer("inf:terminal:resize", { ok: true });
  let listed: PersonTerminal[] = [];
  let hangs = false;
  let held: Promise<void> | undefined;
  bridge.answer("inf:terminal:read", () => new Promise<never>(() => {}));
  bridge.answer("inf:terminal:list", async () => {
    if (hangs) return new Promise<never>(() => {});
    await held;
    return { terminals: listed };
  });
  await openSize();
  await openWindow(bridge);
  const shownRun = () =>
    document.querySelector<HTMLElement>("[data-terminal-shown]")?.dataset.terminalShown;
  const away = async () => {
    useShellStore.getState().closeTerminals();
    await expect.poll(() => document.querySelector("[data-terminals]")).toBeNull();
  };
  await openTerminals();
  await expect.poll(() => document.querySelector("[data-terminal-places]")).not.toBeNull();
  await away();

  // With none open at the last look, another window opened one.
  listed = [onBox("first", "policy")];
  await openTerminals();
  await expect.poll(shownRun).toBe("first");
  const words = () => document.querySelector("[data-terminal-shown]")?.textContent;
  expect(words()).toContain(m.terminalClosedPolicy({ computer: "Build box" }));
  await away();

  // Another window ended it and opened one, and the word of that never came.
  listed = [onBox("second", "switch")];
  await openTerminals();
  await expect.poll(shownRun).toBe("second");
  expect(words()).toContain(m.terminalClosedSwitch({ computer: "Build box" }));
  await away();

  listed = [];
  await openTerminals();
  await expect.poll(() => document.querySelector("[data-terminal-places]")).not.toBeNull();
  await away();

  // A computer's own row brings back what is open there, and starts no second shell.
  listed = [onBox("second", "switch")];
  await openTerminalOn("box");
  await expect.poll(shownRun).toBe("second");
  await away();

  // The list the view comes back with is older than the one on its way: what that one brings has the keyboard.
  useShellStore.setState({ privateDetailsShown: true });
  const keyboardIn = (place: string) => () => document.activeElement?.closest(place) != null;
  /** Open terminal, whose newer list waits until the view shows what it had. */
  const comesBack = async (showsOlder: () => Promise<void>) => {
    let release = () => {};
    held = new Promise((resolve) => {
      release = resolve;
    });
    const opening = openTerminals();
    await showsOlder();
    held = undefined;
    release();
    await opening;
  };
  const showsClosed = () =>
    expect.poll(words).toContain(m.terminalClosedSwitch({ computer: "Build box" }));
  const showsPlaces = () => expect.poll(keyboardIn("[data-terminal-places]")).toBe(true);
  listed = [onBox("second", undefined)];
  await comesBack(showsClosed);
  await expect.poll(keyboardIn('[data-terminal-shown="second"]')).toBe(true);

  const closeSecond = async () => {
    listed = [onBox("second", "switch")];
    bridge.push("inf:terminals", {});
    await showsClosed();
    await away();
  };
  await closeSecond();
  listed = [onBox("third", undefined)];
  await comesBack(showsClosed);
  await expect.poll(keyboardIn('[data-terminal-shown="third"]')).toBe(true);

  listed = [onBox("second", undefined)];
  bridge.push("inf:terminals", {});
  await expect.poll(shownRun).toBe("second");
  await closeSecond();
  listed = [];
  await comesBack(showsClosed);
  await showsPlaces();
  await away();

  // The places the last look left take it first, until the list names one opened elsewhere.
  listed = [onBox("fourth", undefined)];
  await comesBack(showsPlaces);
  await expect.poll(keyboardIn('[data-terminal-shown="fourth"]')).toBe(true);
  await away();

  listed = [onBox("second", "switch")];
  await openTerminals();
  await away();
  hangs = true;
  await openTerminals();
  await expect.poll(shownRun).toBe("second");
});
