import { chromium, expect, test } from "@playwright/test";
import { TERMINAL_OWN_ID } from "@shared/personTerminals";
import { TERMINAL_HOME_ID } from "@shared/terminalStep";
import { chromiumLaunchOptions } from "../helpers/browserChromiumTemp";
import { claimedPort } from "../helpers/claimedPort";
import { launchApp } from "./launch";
import { pairTab } from "./pairedBrowser";
import { typeInto, untilFocused } from "./windowKeys";

/** The person's own terminals in a paired browser page (docs/terminals.md, "Your own terminals"). */

test("a paired browser page opens the first mate's computer by key, and no computer of its own", async () => {
  test.setTimeout(120_000);
  const port = await claimedPort();
  const launched = await launchApp({
    withMockProvider: true,
    env: { INFINITARY_BROWSER_DOOR_PORT: String(port) },
  });
  const browser = await chromium.launch(chromiumLaunchOptions({}));
  try {
    const tab = await browser.newPage();
    await pairTab(launched.app, launched.page, tab);
    await tab.keyboard.press("Control+`");
    const places = tab.locator("[data-terminal-places]");
    await expect(places.locator('[role="option"][aria-selected="true"]')).toHaveAttribute(
      "data-terminal-place",
      TERMINAL_HOME_ID,
    );
    await expect(places.locator(`[data-terminal-place="${TERMINAL_OWN_ID}"]`)).toHaveCount(0);
    await untilFocused(tab.locator("[data-terminal-places-keys]"));
    await tab.keyboard.press("Enter");
    const shown = tab.locator("[data-terminal-shown]");
    const keyboard = shown.getByRole("textbox");
    await untilFocused(keyboard);
    await typeInto(keyboard, 'echo "there $PPID"');
    await tab.keyboard.press("Enter");
    await expect(shown.locator("[data-terminal-rows]")).toContainText(
      `there ${await launched.app.evaluate(() => process.pid)}`,
    );
    const { terminals } = await launched.page.evaluate(() => window.infinitary.terminal.list());
    expect(terminals).toMatchObject([{ computer: TERMINAL_HOME_ID }]);
  } finally {
    await browser.close();
    await launched.close();
  }
});
