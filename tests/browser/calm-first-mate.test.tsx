import type { Appearance } from "@shared/preferences";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { fakeBridge } from "./bridge";
import { characters, firstmateIdle } from "./crew";
import { freshHome, subscribed } from "./freshHome";
import { openSize, openWindow } from "./window";

/**
 * The calm first mate (INF-8768's approved plan, for people who feel unwell
 * watching the first mate spin or flash): an Appearance switch after Crew
 * model names, off on a fresh install, turned on by Tab and Space and saved
 * with the look. With it on, a tap on the idle first mate starts no fidget.
 */

const switchOf = () =>
  document.querySelector<HTMLElement>('[data-setting="calm-firstmate"] [role="switch"]');

test("Calm first mate turns on from the keyboard, is saved, and a tap starts no fidget", async () => {
  const home = subscribed(freshHome());
  const bridge = fakeBridge(home);
  const read = home["inf:settings:appearance:get"];
  if (!read || typeof read === "function") throw new Error("The home reads no appearance");
  let saved: Appearance = read;
  bridge.answer("inf:settings:appearance:get", () => saved);
  bridge.answer("inf:settings:appearance:set", (appearance) => {
    saved = appearance;
    return saved;
  });
  await openSize();
  await openWindow(bridge);
  await firstmateIdle();

  // Section: the switch is off on a fresh install and follows Crew model names by Tab.
  await userEvent.click(page.getByRole("button", { name: "Settings", exact: true }));
  await userEvent.click(page.getByRole("tab", { name: "Appearance", exact: true }));
  await expect.poll(() => switchOf()?.getAttribute("aria-checked")).toBe("false");
  const before = document.querySelector<HTMLElement>(
    '[data-setting="crew-model-names"] [role="switch"]',
  );
  if (!before) throw new Error("Crew model names shows no switch");
  before.focus();
  await userEvent.keyboard("{Tab}");
  await expect.poll(() => document.activeElement === switchOf()).toBe(true);
  await expect
    .element(page.getByText("Your first mate stops spinning and flashing", { exact: false }))
    .toBeVisible();

  // Section: Space turns it on and the look saves it, the rest of the look as it was.
  await userEvent.keyboard(" ");
  await expect.poll(() => switchOf()?.getAttribute("aria-checked")).toBe("true");
  await expect.poll(() => saved.calmFirstmate).toBe(true);
  expect(saved.theme).toBe(read.theme);
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("button", { name: "Settings", exact: true })).toBeVisible();

  // Section: a tap on the idle first mate starts no fidget; it stays idle.
  // The home draws a fresh first mate after Settings, which greets first.
  await expect
    .poll(() => characters()[0]?.getAttribute("aria-label"), { timeout: 10_000 })
    .toBe("First mate - idle");
  const [character] = characters();
  if (!character) throw new Error("No first mate drawn");
  character.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  await new Promise((done) => setTimeout(done, 1500));
  expect(character.getAttribute("aria-label")).toBe("First mate - idle");
  expect([...new Set(bridge.unanswered)]).toEqual([]);
});
