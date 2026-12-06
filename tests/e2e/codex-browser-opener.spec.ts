import { expect, test } from "@playwright/test";
import * as m from "@shared/i18n/messages.generated";
import { type LaunchedApp, launchApp } from "./launch";

/**
 * Intent: issue #616 & idea #513 (INF-9630) - when the system browser opener
 * fails during Codex browser sign-in, the step stays alive, shows a clear alert
 * that no browser opened pointing to Device code login (headless), displays the
 * full authorize address with a working Copy address button, and keeps the
 * paste box usable.
 */

async function openerThatFails(launched: LaunchedApp) {
  await launched.app.evaluate(({ shell }) => {
    const g = globalThis as unknown as { __opened: string[] };
    g.__opened = [];
    shell.openExternal = async (url: string) => {
      g.__opened.push(url);
      throw new Error("xdg-open failed with exit code 3: no method available");
    };
  });
}

const opened = (launched: LaunchedApp) =>
  launched.app.evaluate(() => (globalThis as unknown as { __opened: string[] }).__opened);

test("Codex browser sign-in keeps copyable address and shows alert when opener fails", async () => {
  process.env.PI_OFFLINE = "1";
  const launched = await launchApp({});
  try {
    const { page } = launched;
    await openerThatFails(launched);

    const gate = page.locator("[data-first-run-gate]");
    await expect(gate).toHaveAttribute("data-first-run-gate", "open", { timeout: 20_000 });
    await page.locator('[data-gate-choice="here"]').click();
    await gate.locator('[data-connect-provider="openai-codex"]').click();

    const step = gate.locator('[data-sign-in-step="openai-codex"]');
    await step.getByRole("button", { name: /^Browser login/ }).click();

    await expect.poll(async () => (await opened(launched)).length).toBe(1);
    const address = (await opened(launched))[0] ?? "";
    expect(address).toContain("https://auth.openai.com/oauth/authorize");

    // The step stays alive with the alert, the full address, Copy address, and the paste box.
    const alert = step.locator("[data-sign-in-open-failed]");
    await expect(alert).toBeVisible();
    await expect(alert).toHaveAttribute("role", "alert");
    await expect(alert).toHaveText(m.accountsConnectNoBrowserCodex());

    await expect(step.locator("[data-sign-in-url]")).toHaveText(address);
    await step.getByRole("button", { name: m.accountsConnectCopyAddress() }).click();
    await expect(step).toContainText(m.accountsConnectAddressCopied());
    await expect(step.locator("input")).toBeVisible();
  } finally {
    await launched.close();
  }
});
