import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { ANNOTATION_TITLE } from "../fixtures/cardAnnotations";
import { command, cursorChar, cursorDrawn, vimWindow } from "./cardVisual";
import { inCardBody } from "./stack";

/**
 * Formal verification (bounded check) for INF-9440 item 11:
 * Rule: Only the window starts or moves the card cursor, and the bridge posts only the cursor's
 * box and closed mode/option/focus facts, never card words.
 *
 * Bound:
 * - Every forged host message type (4: visual, cursor-key, cursor-scroll, cursor-question)
 *   x every forged origin/id case (2: self-posted with stolen fm+documentId, wrong documentId)
 *   x both states (2: cursor off, cursor on) = 16 forged message cases.
 * - All 18 untrusted synthetic KeyboardEvents in cursor mode.
 * - Payload key inspection of every bridge visual-moved and visual-exit message.
 */
test("bounded check: only the window starts or moves the cursor, and bridge posts no words", async () => {
  const { bridge } = await vimWindow();
  const entry = document.querySelector<HTMLElement>('[data-stage-entry="shown"]');
  if (!entry) throw new Error("missing shown card");

  // Record every visual-moved / visual-exit message the bridge posts to the window.
  const posted: Record<string, unknown>[] = [];
  const onMsg = (event: MessageEvent) => {
    if (event.data && (event.data.type === "visual-moved" || event.data.type === "visual-exit")) {
      posted.push(event.data as Record<string, unknown>);
    }
  };
  window.addEventListener("message", onMsg);

  try {
    // Card script snoops the host's document id and bridge version from a legitimate start.
    await inCardBody(ANNOTATION_TITLE, () => {
      const seen = window as unknown as { heard?: { fm: unknown; document: unknown } };
      window.addEventListener("message", (event) => {
        if (!seen.heard && event.data?.type === "visual") {
          seen.heard = { fm: event.data.fm, document: event.data.document };
        }
      });
    });

    entry.focus();
    command(bridge, "cards.cursor");
    await expect.poll(() => cursorDrawn()).toBe(true);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => cursorDrawn()).toBe(false);

    // 1. Cursor OFF: all 4 message types x 2 forged shapes = 8 cases must never start the cursor.
    const forgedOff = await inCardBody(ANNOTATION_TITLE, async () => {
      const heard = (window as unknown as { heard: { fm: unknown; document: unknown } }).heard;
      const payloads = [
        { type: "visual", on: true, mode: "cursor", vim: true, top: 0, page: 400 },
        { type: "cursor-key", key: "w", top: 0, page: 400 },
        { type: "cursor-scroll", top: 200, page: 400 },
        { type: "cursor-question", step: 1, top: 0, page: 400 },
      ];
      for (const p of payloads) {
        window.postMessage({ ...heard, ...p }, "*");
        window.postMessage({ fm: heard.fm, document: "wrong-doc-id", ...p }, "*");
      }
      await new Promise<void>((done) => {
        window.addEventListener("message", (e) => e.data === "after-off" && done());
        window.postMessage("after-off", "*");
      });
      return document.querySelector("[data-inf-cursor]") !== null;
    });
    expect(forgedOff).toBe(false);

    // 2. Cursor ON: all 4 message types x 2 forged shapes (8 cases) + 18 untrusted KeyboardEvents
    // must never move or exit the cursor.
    command(bridge, "cards.cursor");
    await expect.poll(() => cursorDrawn()).toBe(true);
    const startCh = await cursorChar();
    expect(startCh).toBe("A");

    const afterForgedOn = await inCardBody(ANNOTATION_TITLE, async () => {
      const heard = (window as unknown as { heard: { fm: unknown; document: unknown } }).heard;
      const payloads = [
        { type: "visual", on: false },
        { type: "cursor-key", key: "w", top: 0, page: 400 },
        { type: "cursor-scroll", top: 500, page: 400 },
        { type: "cursor-question", step: 1, top: 0, page: 400 },
      ];
      for (const p of payloads) {
        window.postMessage({ ...heard, ...p }, "*");
        window.postMessage({ fm: heard.fm, document: "wrong-doc-id", ...p }, "*");
      }
      const untrustedKeys = [
        "h",
        "j",
        "k",
        "l",
        "w",
        "b",
        "e",
        "0",
        "$",
        "G",
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        " ",
        "Enter",
        "1",
        "Escape",
      ];
      for (const key of untrustedKeys) {
        window.dispatchEvent(
          new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
        );
        document.body.dispatchEvent(
          new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
        );
      }
      await new Promise<void>((done) => {
        window.addEventListener("message", (e) => e.data === "after-on" && done());
        window.postMessage("after-on", "*");
      });
      return {
        drawn: document.querySelector("[data-inf-cursor]") !== null,
        ch: document.querySelector("[data-inf-cursor]")?.textContent ?? "",
      };
    });
    expect(afterForgedOn).toEqual({ drawn: true, ch: "A" });

    // 3. Legitimate window move still works and bridge posts ONLY allowed closed fields, never words.
    await userEvent.keyboard("w");
    await expect.poll(() => cursorChar()).toBe("c");
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => cursorDrawn()).toBe(false);

    const allowedKeys = new Set([
      "fm",
      "type",
      "document",
      "top",
      "height",
      "mode",
      "options",
      "field",
      "focus",
    ]);
    expect(posted.length).toBeGreaterThanOrEqual(3);
    for (const msg of posted) {
      for (const k of Object.keys(msg)) {
        expect(allowedKeys.has(k)).toBe(true);
      }
      expect(JSON.stringify(msg)).not.toContain("change");
      expect(JSON.stringify(msg)).not.toContain("queue");
    }
  } finally {
    window.removeEventListener("message", onMsg);
  }
});
