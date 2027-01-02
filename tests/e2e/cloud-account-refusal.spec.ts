import { expect, test } from "@playwright/test";
import * as m from "../../src/shared/i18n/messages.generated";
import { type KeyedService, keyedService } from "../helpers/keyedServices";
import { pathWithStoppedPodman } from "../helpers/podmanStandIn";
import { cloudRow } from "./cloudAccounts";
import type { LaunchedApp } from "./launch";
import { openProject } from "./projects";
import { launchSecrets } from "./secretsHarness";
import { settingsSection } from "./settings";
import { focusOn, pressKey, runFromSearch, typeInto } from "./windowKeys";

/**
 * An account that its provider makes no sandbox for, by keyboard
 * (docs/integrations.md, "Cloud sandboxes"; design skill
 * `components/integrations/CloudSandboxes`). INF-25993's goal: "A refusal for
 * the account, such as a missing plan, marks the row the way a refused key
 * does, quoting the provider", "Try again clears the mark once the provider
 * makes a sandbox", "Where a provider answers plan state without making one,
 * connecting reads it too". boat.dev is a local server that takes one key.
 */

const KEY = "boat_invented-key-for-the-journey";
const BOAT = { provider: "boat.dev" };
const SAID = "Start the plan to create sandboxes.";

let stand: KeyedService;
let launched: LaunchedApp;
/** Whether the account has the plan boat.dev asks for. */
let paid: boolean;
test.beforeEach(async () => {
  paid = false;
  stand = await keyedService("boat", KEY);
  stand.answers(({ method, path }) => {
    if (path === "/api/v1/limits")
      return { status: 200, body: { canStart: paid, checkoutRequired: !paid } };
    const sandbox = { id: "one", state: "ready", labels: {} };
    if (method === "GET" && path === "/api/v1/sandboxes/one")
      return { status: 200, body: { sandbox } };
    if (method !== "POST" || path !== "/api/v1/sandboxes")
      // No machine is there to open a connection to, which a try does not need.
      return path.endsWith("/sshkey") ? { status: 400, body: {} } : undefined;
    return paid
      ? { status: 201, body: { sandbox } }
      : { status: 402, body: { code: "billing_required", message: SAID } };
  });
  launched = await launchSecrets({
    env: { INFINITARY_CLOUD_SANDBOX_URL: stand.url, PATH: pathWithStoppedPodman() },
  });
});
test.afterEach(async () => {
  await launched.close();
  await stand.close();
});

test("an account that needs a plan says so as it is connected, and until the provider makes a sandbox", async () => {
  const { app, page } = launched;
  const { repo } = await page.evaluate(() =>
    window.infinitary.repos.setup({ kind: "init", name: "website" }),
  );
  await page.evaluate((id) => window.infinitary.devices.runsOn(id, "cloud"), repo.id);
  await runFromSearch(app, page, "settings.integrations");
  const tab = settingsSection(page, "integrations");
  const row = cloudRow(page, "boat");
  const unable = tab.locator('[data-integration-cloud-unable="boat"]');
  const tryAgain = unable.locator("[data-integration-cloud-try]");

  await test.step("the new row says at once that the account makes none", async () => {
    await pressKey(tab.locator('[data-integration-cloud-chip="boat"]'), "Enter");
    const form = tab.locator('[data-integration-cloud-setup="boat"]');
    const field = form.getByLabel(m.integrationsCloudKeyField(BOAT));
    await focusOn(field);
    await typeInto(field, KEY);
    await pressKey(field, "Enter");
    await expect(row).toContainText(m.integrationsCloudUnableState());
    await expect(unable).toContainText(m.integrationsCloudUnable(BOAT));
    expect(stand.asked.every(({ method }) => method === "GET")).toBe(true);
  });

  await test.step("Try again, still refused, quotes the provider there and on the project", async () => {
    await pressKey(page.locator("[data-cloud-allow]"), "Enter");
    await pressKey(tryAgain, "Enter");
    const words = m.integrationsCloudUnableSaid({ ...BOAT, said: SAID });
    await expect(unable.getByRole("alert")).toHaveText(m.integrationsCloudTryNone(BOAT));
    await expect(unable).toContainText(words);
    await pressKey(page.getByRole("tab", { name: "Projects", exact: true }), "Enter");
    const settings = await openProject(page, repo.id);
    await expect(settings.locator("[data-runs-on-cloud]")).toContainText(words);
    await runFromSearch(app, page, "settings.integrations");
  });

  await test.step("once the provider makes one, which is deleted again, the row is as any other", async () => {
    paid = true;
    await pressKey(tryAgain, "Enter");
    await expect(unable).toHaveCount(0);
    await expect(row).not.toContainText(m.integrationsCloudUnableState());
    await expect
      .poll(() => stand.asked.map(({ method, path }) => `${method} ${path}`))
      .toContain("DELETE /api/v1/sandboxes/one");
  });
});
