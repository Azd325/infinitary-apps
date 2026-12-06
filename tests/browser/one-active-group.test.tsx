import type { AccountView } from "@shared/accounts";
import { ANTIGRAVITY_PROVIDER_ID } from "@shared/antigravity";
import * as m from "@shared/i18n/messages.generated";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { fakeBridge } from "./bridge";
import { shown } from "./devicesTab";
import { freshHome } from "./freshHome";
import { APP_WINDOW, openWindow } from "./window";

// Intent: INF-9589's approved plan (the captain's ask to make clear that "active" holds within one
// provider): a one-at-a-time provider's accounts read as one group, and a press on a hollow stop,
// by pointer or key, only arms the question under the group; only its Make {to} active switches
// the account in use, and Cancel or Escape changes nothing.
// Fixture: two Antigravity accounts as the home lists them, Personal in use and Work not.

test("a hollow stop asks before switching, and only the question's Make active switches", async () => {
  await page.viewport(APP_WINDOW.width, APP_WINDOW.height);
  const account = (id: string, label: string, pinned: boolean, createdAt: number): AccountView => ({
    id,
    providerId: ANTIGRAVITY_PROVIDER_ID,
    kind: "subscription_oauth",
    label,
    enabled: true,
    connected: true,
    pinned,
    createdAt,
    plan: "Google AI Pro",
    antigravityLogin: "own-folder",
  });
  let accounts = [
    account("acct_agy_personal", "Personal", true, 1_700_000_000_000),
    account("acct_agy_work", "Work", false, 1_700_000_000_100),
  ];
  const bridge = fakeBridge({ ...freshHome() });
  bridge.answer("inf:accounts:list", () => accounts);
  bridge.answer("inf:accounts:pin", (providerId, id) => {
    accounts = accounts.map((row) =>
      row.providerId === providerId ? { ...row, pinned: row.id === id } : row,
    );
    return { ok: true };
  });
  await openWindow(bridge);
  await userEvent.click(page.getByRole("button", { name: "Settings", exact: true }));
  await userEvent.click(page.getByRole("tab", { name: "Intelligence", exact: true }));

  const personal = await shown('[data-account-row="acct_agy_personal"]');
  const work = await shown('[data-account-row="acct_agy_work"]');
  expect(personal.querySelector("[data-one-active-caption]")?.textContent).toBe("one at a time");
  expect(
    personal.querySelector("[data-one-active-stop][data-lit]")?.getAttribute("aria-label"),
  ).toBe("Personal, the active Antigravity account");
  expect(work.querySelector(".fm-subs-verdict")?.textContent).toBe("not active");

  const stop = page.getByRole("button", { name: "Work, not active", exact: true });
  const question = () => document.querySelector("[data-one-active-confirm]");
  const make = page.getByRole("button", { name: "Make Work active", exact: true });

  await userEvent.click(stop);
  await expect.poll(question).not.toBeNull();
  expect(question()?.textContent).toContain("Make Work the active Antigravity account?");
  expect(question()?.textContent).toContain(
    "Tasks on Personal move to Work and start a new conversation.",
  );
  expect(bridge.requests("inf:accounts:pin")).toEqual([]);
  await userEvent.click(
    page.getByRole("group", { name: "Switch the active Antigravity account" }).getByRole("button", {
      name: m.settingsSubscriptionsResetSlotsCancel(),
      exact: true,
    }),
  );
  await expect.poll(question).toBeNull();

  (stop.element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(question).not.toBeNull();
  await expect.element(make).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(question).toBeNull();
  await expect.element(stop).toHaveFocus();
  // Escape answered the question alone: Settings is still open.
  await expect.element(page.getByRole("tab", { name: "Intelligence", exact: true })).toBeVisible();
  expect(bridge.requests("inf:accounts:pin")).toEqual([]);

  await userEvent.keyboard(" ");
  await expect.poll(question).not.toBeNull();
  await userEvent.click(make);
  expect(bridge.requests("inf:accounts:pin")).toEqual([[ANTIGRAVITY_PROVIDER_ID, "acct_agy_work"]]);
  await expect.poll(question).toBeNull();
});
