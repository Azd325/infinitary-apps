import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { ANNOTATION_TITLE } from "../fixtures/cardAnnotations";
import { command, selected, strip, vimWindow } from "./cardVisual";
import { inCardBody } from "./stack";

/** Picking words in a card by keys (`./cardVisual`): one window per file. */
test("V lights the part holding the moving end, and v from Point at starts on its first word", async () => {
  const { bridge, frame } = await vimWindow();
  const { useShellStore } = await import("../../src/renderer/src/app/store");
  frame.focus();
  command(bridge, "cards.select-words");
  await expect.poll(selected).toBe("A");
  // Vim's j is the window's move down, which main presses into the body as ArrowDown.
  await userEvent.keyboard("{ArrowDown}");
  command(bridge, "cards.point-at");
  await expect.poll(() => useShellStore.getState().pointAtCard).not.toBeNull();
  await expect.poll(strip).toBeNull();
  const lit = () =>
    inCardBody(
      ANNOTATION_TITLE,
      () => document.querySelector("[data-inf-point-lit]")?.textContent ?? "",
    );
  await expect.poll(lit).toBe("The card now names the batch and the check that failed.");

  frame.focus();
  command(bridge, "cards.select-words");
  await expect.poll(selected).toBe("T");
  await expect.poll(() => useShellStore.getState().pointAtCard).toBeNull();
  await userEvent.keyboard("e");
  await expect.poll(selected).toBe("The");
});
