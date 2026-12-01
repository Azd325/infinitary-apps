import { expect, test } from "@playwright/test";
import { CardStore } from "../../src/core/storage/cardStore";
import { openDatabase } from "../../src/core/storage/db";
import { scratchDir } from "../helpers/scratchDirs";
import { launchApp } from "./launch";
import { expectUpdateSeen, pagerAt, shownCard } from "./stack";

const tide = "Tide table for Friday";
const booking = "Crane booking moved";
const fees = "Harbour fees paid";

// INF-7928, option 2: preview the destination dimly without moving the unread cues off the held note.
test("the pager previews pending destinations while unread cues follow the held drawing", async () => {
  const userDataDir = scratchDir("infinitary-pending-pager-");
  const db = openDatabase(userDataDir);
  try {
    const cards = new CardStore(db);
    for (const [index, title] of [tide, booking, fees].entries()) {
      cards.upsert({
        id: `harbour-${index}`,
        title,
        body:
          index === 0
            ? `<p>${title}.</p>`
            : `<p>${title}</p><time data-local-time datetime="2026-12-04T13:00:00Z"></time><script>const time = document.querySelector('[data-local-time]'); time.textContent = new Date(time.dateTime).toLocaleString();</script>`,
        author: "firstmate",
        meta: "firstmate",
        priority: 25,
        status: "ready",
        actions: [],
        createdAt: 1000 + index,
      });
    }
  } finally {
    db.close();
  }
  const { app, page, close } = await launchApp({ userDataDir });
  try {
    const next = page.getByRole("button", { name: "Next card", exact: true });
    const previous = page.getByRole("button", { name: "Previous card", exact: true });
    await shownCard(page, tide).locator("[data-card-title]").click();
    await expectUpdateSeen(page, "harbour-0");
    await previous.click();
    await expectUpdateSeen(page, "harbour-2");
    await next.click();
    await expect(shownCard(page, tide)).toHaveCSS("opacity", "1");

    // Gate the actual scripted documents, including any preparation after reload.
    await app.evaluate(
      ({ ipcMain }, gated) => {
        const channel = "inf:frames:mount";
        const handlers = (
          ipcMain as typeof ipcMain & {
            _invokeHandlers: Map<string, Parameters<typeof ipcMain.handle>[1]>;
          }
        )._invokeHandlers;
        const mount = handlers.get(channel);
        if (!mount) throw new Error("Frame mount handler missing");
        const pending = new Promise<void>((resolve) => {
          Object.assign(globalThis, { releasePagerDraws: resolve });
        });
        ipcMain.removeHandler(channel);
        ipcMain.handle(channel, async (event, request) => {
          if (request?.kind === "card" && gated.includes(request.title)) await pending;
          return mount(event, request);
        });
      },
      [booking, fees],
    );
    await page.reload();
    await expect(shownCard(page, tide)).toBeVisible();

    const held = page.locator('[data-stage-entry="outgoing"][data-stage-entry-id="harbour-0"]');
    const number = page.locator("[data-pager-number]");
    const after = page.locator('[data-unread-dot="after"]');
    const before = page.locator('[data-unread-dot="before"]');
    const badge = page.locator("[data-card-new]");

    await next.click();
    await expect(held).toHaveCSS("opacity", "1");
    await expect(pagerAt(page, 2, 3)).toBeVisible();
    await expect(after, "the unseen booking is still after the visible tide note").toHaveCount(1);
    await expect(badge).toHaveText("1 new");
    await expect(before).toHaveCount(0);
    await expect(number).toHaveCSS("opacity", "0.4");

    await next.click();
    await expect(held).toHaveCSS("opacity", "1");
    await expect(pagerAt(page, 3, 3)).toBeVisible();
    await expect(before).toHaveCount(0);
    await expect(number).toHaveCSS("opacity", "0.4");
    await next.click();
    await expect(pagerAt(page, 1, 3)).toBeVisible();
    await expect(held).toHaveCount(0);
    await expect(shownCard(page, tide)).toBeVisible();
    await expect(number).toHaveCSS("opacity", "1");

    await next.click();
    await expect(held).toBeVisible();
    await app.evaluate(() => {
      (globalThis as typeof globalThis & { releasePagerDraws: () => void }).releasePagerDraws();
    });
    await expectUpdateSeen(page, "harbour-1");
    await expect(pagerAt(page, 2, 3)).toBeVisible();
    await expect(shownCard(page, booking)).toBeVisible();
    await expect(number).toHaveCSS("opacity", "1");
    await expect(after).toHaveCount(0);
    await expect(badge).toHaveCount(0);
  } finally {
    await close();
  }
});
