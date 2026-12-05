import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { ANNOTATION_TITLE } from "../fixtures/cardAnnotations";
import { caretDrawn, command, selected, vimWindow } from "./cardVisual";
import { inCardBody } from "./stack";

/** Picking words in a card by keys (`./cardVisual`): one window per file. */
test("a card's own script can neither move nor copy the words, nor start the mode", async () => {
  const { bridge, frame } = await vimWindow();
  // The page posts the host's start message to itself: the bridge hears only its parent.
  await inCardBody(ANNOTATION_TITLE, () => {
    window.postMessage({ fm: 2, type: "visual", on: true, document: "any" }, "*");
  });
  await expect.poll(caretDrawn).toBe(false);

  frame.focus();
  command(bridge, "cards.select-words");
  await expect.poll(selected).toBe("A");
  // Script-made presses are not trusted: nothing moves and nothing is copied.
  await inCardBody(ANNOTATION_TITLE, () => {
    for (const key of ["e", "w", "y"])
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  });
  expect(await selected()).toBe("A");
  expect(await caretDrawn()).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.poll(caretDrawn).toBe(false);
});
