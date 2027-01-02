import type { PersonTerminal } from "@shared/personTerminals";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { useShellStore } from "../../src/renderer/src/app/store";
import {
  chooseTerminal,
  openTerminalOn,
  openTerminals,
  pickPlace,
  startTerminal,
} from "../../src/renderer/src/terminals/personTerminals";
import { fakeBridge } from "./bridge";
import { freshHome } from "./freshHome";
import { openSize, openWindow } from "./window";

/**
 * Keys reach the terminal the person asked for and no other
 * (docs/terminals.md, "Your own terminals"): while a computer's own is on its
 * way no terminal has the keyboard, and a press that waited gives way to one
 * made since.
 */

const on = (computer: string, run: string): PersonTerminal => ({
  run,
  computer,
  name: computer,
  folder: `/home/${computer}`,
  home: true,
  shell: "zsh",
  startedAt: 1_800_000_000_000,
});

test("keys typed while another computer's terminal is on its way reach no open one, and a later press wins", async () => {
  const bridge = fakeBridge(freshHome());
  const typed: [string, string][] = [];
  let listed = [on("laptop", "laptop-run")];
  const place = (computer: string) => ({ computer, name: computer, here: false, projects: [] });
  bridge.answer("inf:terminal:places", { places: [place("laptop"), place("box"), place("shed")] });
  bridge.answer("inf:terminal:resize", { ok: true });
  bridge.answer("inf:terminal:read", (ask) => ({
    state: "open",
    snapshot: false,
    from: ask.after,
    to: ask.after,
    data: "",
    cols: ask.cols,
    rows: ask.rows,
  }));
  bridge.answer("inf:terminal:type", ({ run, data }) => {
    typed.push([run, data]);
    return { ok: true };
  });
  let list = async () => ({ terminals: listed });
  bridge.answer("inf:terminal:list", () => list());
  let start: (() => void) | undefined;
  const coming: { computer: string; run: string; go: (opens: boolean) => void }[] = [];
  bridge.answer("inf:terminal:open", async ({ run, computer }) => {
    const opens = await new Promise<boolean>((go) => {
      start = () => go(true);
      coming.push({ computer, run, go });
    });
    if (!opens) return { opened: false, words: `no shell on ${computer}` };
    const terminal = on(computer, run);
    listed = [...listed, terminal];
    return { opened: true, terminal };
  });
  await openSize();
  await openWindow(bridge);
  useShellStore.setState({ privateDetailsShown: true });
  const shown = () =>
    document.querySelector<HTMLElement>("[data-terminal-shown]")?.dataset.terminalShown;
  const keyboard = () =>
    document.activeElement?.closest<HTMLElement>("[data-terminal-shown]")?.dataset.terminalShown;
  await openTerminals();
  await expect.poll(keyboard).toBe("laptop-run");
  await userEvent.keyboard("a");
  await expect.poll(() => typed).toEqual([["laptop-run", "a"]]);

  // The list hangs, then the shell does: the keys of both waits reach no shell.
  let answer: () => void = () => {};
  list = () => new Promise((go) => (answer = () => go({ terminals: listed })));
  void openTerminalOn("box");
  await expect.poll(shown).toBeUndefined();
  await userEvent.keyboard("b");
  list = async () => ({ terminals: listed });
  answer();
  await expect.poll(() => start).toBeDefined();
  await userEvent.keyboard("c");
  start?.();
  await expect.poll(keyboard).toBeDefined();
  const box = keyboard();
  expect(box).not.toBe("laptop-run");
  await userEvent.keyboard("d");
  await expect.poll(() => typed.at(-1)).toEqual([box, "d"]);
  expect(typed).toEqual([
    ["laptop-run", "a"],
    [box, "d"],
  ]);

  // Open terminal waits on the list; New terminal pressed since keeps its places.
  list = () => new Promise((go) => (answer = () => go({ terminals: listed })));
  const waited = openTerminals();
  const since = pickPlace();
  answer();
  await Promise.all([waited, since]);
  await expect.poll(() => document.querySelector("[data-terminal-places]")).not.toBeNull();

  // A tab pressed while a shell starts keeps the keyboard.
  listed = [on("laptop", "laptop-run")];
  list = async () => ({ terminals: listed });
  start = undefined;
  const opening = openTerminalOn("box");
  await expect.poll(() => start).toBeDefined();
  chooseTerminal("laptop-run");
  (start as unknown as () => void)();
  await opening;
  await expect.poll(() => document.querySelectorAll('[role="tab"]').length).toBe(2);
  expect(shown()).toBe("laptop-run");

  // Two rows pressed while the first's shell starts: the second has the keyboard, the first joins the tabs.
  listed = [on("laptop", "laptop-run")];
  await openTerminals();
  coming.length = 0;
  typed.length = 0;
  const startOn = (computer: string) => coming.find((each) => each.computer === computer);
  void openTerminalOn("box");
  await expect.poll(() => startOn("box")).toBeDefined();
  void openTerminalOn("shed");
  await expect.poll(() => startOn("shed")).toBeDefined();
  // The same row again asks for no second shell.
  await openTerminalOn("shed");
  expect(coming.map(({ computer }) => computer)).toEqual(["box", "shed"]);
  startOn("box")?.go(true);
  await expect.poll(() => document.querySelectorAll('[role="tab"]').length).toBe(2);
  await userEvent.keyboard("e");
  expect(shown()).toBeUndefined();
  startOn("shed")?.go(true);
  await expect.poll(keyboard).toBe(startOn("shed")?.run);
  await userEvent.keyboard("f");
  await expect.poll(() => typed).toEqual([[startOn("shed")?.run, "f"]]);

  // Back on the first row while it still starts, it is the one asked for again.
  listed = [on("laptop", "laptop-run")];
  await openTerminals();
  coming.length = 0;
  void openTerminalOn("box");
  await expect.poll(() => startOn("box")).toBeDefined();
  void openTerminalOn("shed");
  await expect.poll(() => startOn("shed")).toBeDefined();
  await openTerminalOn("box");
  startOn("shed")?.go(true);
  startOn("box")?.go(true);
  await expect.poll(keyboard).toBe(startOn("box")?.run);

  // A place that could not open says so, and takes nothing from the tab pressed since.
  listed = [on("laptop", "laptop-run")];
  await openTerminals();
  coming.length = 0;
  const refused = startTerminal("box");
  await expect.poll(() => startOn("box")).toBeDefined();
  // Return twice on one place asks for one shell.
  void startTerminal("box");
  expect(coming.length).toBe(1);
  chooseTerminal("laptop-run");
  startOn("box")?.go(false);
  await refused;
  await expect
    .poll(() => document.querySelector("[data-terminal-words]")?.textContent)
    .toBe("no shell on box");
  expect(shown()).toBe("laptop-run");
});
