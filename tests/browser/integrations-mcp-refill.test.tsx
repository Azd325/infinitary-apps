import type { IntegrationsView } from "@shared/integrations";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { useShellStore } from "../../src/renderer/src/app/store";
import { fakeBridge } from "./bridge";
import { freshHome } from "./freshHome";
import { openSize, openWindow } from "./window";

/**
 * A card that refills the MCP form for another server while the first
 * server's sign-in still waits for the browser (INF-8837 problem 1): the
 * form showed the new server's fields under the old server's wait, with no
 * Connect, and Open the page again reopened the old server's page. The
 * replaced form's sign-in now ends, so the new form offers Connect.
 */

const EU = { name: "Acme EU", runs: "https://eu.mcp.acme.example/mcp" };
const US = { name: "Acme US", runs: "https://us.mcp.acme.example/mcp" };
const EU_PAGE = "https://eu.auth.acme.example/authorize?client_id=infinitary";

/** What a card's Open sets (`cardActions.ts`): Settings → Integrations at the MCP form, filled in. */
function arrive(server: { name: string; runs: string }) {
  useShellStore.setState({
    settingsSection: "integrations",
    settingsItem: { section: "integrations", item: `mcp?${new URLSearchParams(server)}` },
  });
}

test("a card refilling the MCP form ends the earlier server's sign-in wait", async () => {
  await openSize();
  const bridge = fakeBridge(freshHome());
  const empty: IntegrationsView = {
    integrations: [],
    addable: [{ kind: "mcp", name: "MCP server" }],
  };
  let view = empty;
  let rejectAdd: (error: Error) => void = () => {};
  bridge.answer("inf:integrations:list", () => view);
  // The first server's page never comes back from the browser.
  bridge.answer(
    "inf:integrations:add",
    () =>
      new Promise((_, reject) => {
        rejectAdd = reject;
      }),
  );
  bridge.answer("inf:integrations:sign-in-cancel", () => {
    view = empty;
    rejectAdd(new Error("The sign-in was cancelled."));
    return view;
  });
  await openWindow(bridge);
  await userEvent.click(page.getByRole("button", { name: "Settings", exact: true }));
  await userEvent.click(page.getByRole("tab", { name: "Integrations", exact: true }));

  arrive(EU);
  const form = page.getByRole("form", { name: /MCP server/i });
  await userEvent.click(form.getByRole("button", { name: "Connect", exact: true }));
  view = { ...empty, signingIn: { name: EU.name, page: EU_PAGE } };
  bridge.push("inf:integrations", view);
  await expect.element(page.getByRole("button", { name: "Open the page again" })).toBeVisible();

  arrive(US);
  await expect.element(form.getByRole("button", { name: "Connect", exact: true })).toBeVisible();
  const fields = [
    ...document.querySelectorAll<HTMLInputElement>("[data-integration-mcp-form] input"),
  ];
  expect(fields.map((field) => field.value)).toEqual([US.name, US.runs]);
  expect(document.querySelector("[data-integration-mcp-signing-in]")).toBeNull();
  expect(bridge.requests("inf:integrations:sign-in-cancel")).toHaveLength(1);
  // The cancelled first sign-in's refusal belongs to the form it replaced.
  await expect.poll(() => page.getByText("The sign-in was cancelled.").elements()).toEqual([]);
});
