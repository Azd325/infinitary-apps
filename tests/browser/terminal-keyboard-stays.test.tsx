import type { PersonTerminal } from "@shared/personTerminals";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { useShellStore } from "../../src/renderer/src/app/store";
import {
  chooseTerminal,
  openTerminalOn,
  openTerminals,
  pickPlace,
} from "../../src/renderer/src/terminals/personTerminals";
import { fakeBridge } from "./bridge";
import { freshHome, subscribed } from "./freshHome";
import { messageBox, messageBoxLocator } from "./prompt";
import { openSize, openWindow } from "./window";

/**
 * A terminal that comes up by itself or late takes no keyboard from a person
 * typing elsewhere (docs/terminals.md, "Your own terminals"), and keys typed
 * ahead for it cost it nothing.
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

test("a terminal that starts late, is shown by the first mate or follows an ended one leaves the caret in the message box", async () => {
  const bridge = fakeBridge(subscribed(freshHome()));
  const typed: [string, string][] = [];
  let listed: PersonTerminal[] = [];
  const place = (computer: string) => ({ computer, name: computer, here: false, projects: [] });
  let places = async () => ({ places: ["laptop", "box", "shed"].map(place) });
  bridge.answer("inf:terminal:places", () => places());
  bridge.answer("inf:terminal:list", () => ({ terminals: listed }));
  bridge.answer("inf:terminal:resize", { ok: true });
  bridge.answer("inf:terminal:read", () => new Promise<never>(() => {}));
  bridge.answer("inf:terminal:type", ({ run, data }) => {
    typed.push([run, data]);
    return { ok: true };
  });
  let start: (() => void) | undefined;
  bridge.answer("inf:terminal:open", async ({ run, computer }) => {
    await new Promise<void>((go) => (start = go));
    const terminal = { ...on(computer), run };
    listed = [...listed, terminal];
    return { opened: true as const, terminal };
  });
  await openSize();
  await openWindow(bridge);
  useShellStore.setState({ privateDetailsShown: true });
  const shown = () =>
    document.querySelector<HTMLElement>("[data-terminal-shown]")?.dataset.terminalShown;
  const keyboard = () =>
    document.activeElement?.closest<HTMLElement>("[data-terminal-shown]")?.dataset.terminalShown;
  const drawn = () => document.querySelector("[data-terminal-shown] textarea");
  const placesUp = () => document.querySelector("[data-terminal-places] [role=option]");
  const keysInPlaces = () => document.activeElement?.matches("[data-terminal-places-keys]");
  const box = () => messageBox() as HTMLTextAreaElement;
  const caretStays = async (words: string) => {
    // Long enough for the terminal to have drawn and asked for the keyboard.
    await new Promise((later) => setTimeout(later, 100));
    await userEvent.keyboard("!");
    expect(document.activeElement).toBe(box());
    expect(box().value).toBe(`${words}!`);
    expect(typed).toEqual([]);
    await userEvent.clear(messageBoxLocator());
  };
  await expect.poll(messageBox).not.toBeNull();

  // Typed ahead, with nothing else pressed: the keys reach nothing, and the shell has the keyboard.
  useShellStore.getState().setView("settings");
  await expect
    .poll(() => document.querySelector("[data-window-region=settings-section]"))
    .not.toBeNull();
  const ahead = openTerminalOn("laptop");
  await userEvent.keyboard("l");
  await expect.poll(() => start).toBeDefined();
  await expect.poll(() => document.activeElement?.matches("[data-stage]")).toBe(true);
  await userEvent.keyboard("s{Enter}");
  // The card takes the keyboard whole once it is up, as it does on a slow computer before its terminal is drawn.
  document.querySelector<HTMLElement>("[data-window-region=card]")?.focus();
  await userEvent.keyboard("s{Enter}");
  expect(box().value).toBe("");
  expect(bridge.requests("inf:terminal:open").length).toBe(1);
  start?.();
  await ahead;
  await expect.poll(keyboard).toBeDefined();
  await userEvent.keyboard("a");
  await expect.poll(() => typed).toEqual([[shown(), "a"]]);
  typed.length = 0;

  // A shell on a slow computer, the message box clicked meanwhile.
  start = undefined;
  const late = openTerminalOn("box");
  await expect.poll(() => start).toBeDefined();
  await userEvent.click(messageBoxLocator());
  await userEvent.keyboard("late");
  (start as unknown as () => void)();
  await late;
  await expect.poll(drawn).not.toBeNull();
  await caretStays("late");

  // Return on a place: what is typed ahead picks no other place, and the shell has the keyboard.
  start = undefined;
  await pickPlace();
  await expect.poll(keysInPlaces).toBe(true);
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => start).toBeDefined();
  const asks = bridge.requests("inf:terminal:open").length;
  await userEvent.keyboard("ls{ArrowDown}{Enter}");
  (start as unknown as () => void)();
  await expect.poll(keyboard).toBeDefined();
  expect(bridge.requests("inf:terminal:open").length).toBe(asks);
  await userEvent.click(messageBoxLocator());

  // The first mate shows one while the places are read.
  listed = [on("laptop"), on("box"), on("shed")];
  let answer: () => void = () => {};
  places = () =>
    new Promise((go) => (answer = () => go({ places: ["laptop", "box", "shed"].map(place) })));
  bridge.push("inf:event", { type: "terminal_shown", computer: "shed" });
  await userEvent.keyboard("asked");
  answer();
  await expect.poll(shown).toBe("shed-run");
  await expect.poll(drawn).not.toBeNull();
  await caretStays("asked");

  // And at once, in the middle of a message.
  places = async () => ({ places: ["laptop", "box", "shed"].map(place) });
  await userEvent.keyboard("half");
  bridge.push("inf:event", { type: "terminal_shown", computer: "box" });
  await expect.poll(shown).toBe("box-run");
  await expect.poll(drawn).not.toBeNull();
  await caretStays("half");

  // With nothing written and nothing pressed since, the terminal has the keyboard.
  bridge.push("inf:event", { type: "terminal_shown", computer: "shed" });
  await expect.poll(keyboard).toBe("shed-run");

  // The one shown ends from another window: the next, then the places.
  await userEvent.click(messageBoxLocator());
  await userEvent.keyboard("ended");
  listed = [on("box")];
  bridge.push("inf:terminals", {});
  await expect.poll(shown).toBe("box-run");
  await expect.poll(drawn).not.toBeNull();
  await caretStays("ended");
  await userEvent.keyboard("last");
  listed = [];
  bridge.push("inf:terminals", {});
  await expect.poll(placesUp).not.toBeNull();
  await caretStays("last");

  // With the keyboard in the one that ends, the next has it, and then the places.
  listed = [on("laptop"), on("box")];
  await openTerminals();
  chooseTerminal("box-run");
  await openTerminals();
  await expect.poll(keyboard).toBe("box-run");
  listed = [on("laptop")];
  bridge.push("inf:terminals", {});
  await expect.poll(keyboard).toBe("laptop-run");
  listed = [];
  bridge.push("inf:terminals", {});
  await expect.poll(keysInPlaces).toBe(true);
});
