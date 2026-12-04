import type { IntegrationsView, IntegrationView } from "@shared/integrations";
import { expect } from "vitest";
import { page, userEvent } from "vitest/browser";
import { useShellStore } from "../../src/renderer/src/app/store";
import { fakeBridge } from "./bridge";
import { freshHome } from "./freshHome";
import { openSize, openWindow } from "./window";

/** Settings → Integrations' MCP form refilled by a card while an earlier server's sign-in waits (INF-8837 problem 1). */

export const EU = { name: "Acme EU", runs: "https://eu.mcp.acme.example/mcp" };
export const US = { name: "Acme US", runs: "https://us.mcp.acme.example/mcp" };
const EU_PAGE = "https://eu.auth.acme.example/authorize?client_id=infinitary";
/** The first server's row, as Settings lists it once its sign-in came back. */
export const EU_ROW: IntegrationView = {
  id: "mcp-acme-eu",
  kind: "mcp",
  name: EU.name,
  account: null,
  runs: EU.runs,
  signIn: true,
  health: "ok",
  paused: false,
  actions: [],
};

/** What a card's Open sets (`cardActions.ts`): Settings → Integrations at the MCP form, filled in. */
export function arrive(server: { name: string; runs: string }) {
  useShellStore.setState({
    settingsSection: "integrations",
    settingsItem: { section: "integrations", item: `mcp?${new URLSearchParams(server)}` },
  });
}

export const EMPTY: IntegrationsView = {
  integrations: [],
  addable: [{ kind: "mcp", name: "MCP server" }],
};

/**
 * Settings → Integrations with the first server's sign-in waiting on a
 * page that has not come back; `settle` answers that server's add.
 */
export async function waitingOnEu() {
  await openSize();
  const bridge = fakeBridge(freshHome());
  let view = EMPTY;
  const settle: { add: (answer: Error | { id: string; view: IntegrationsView }) => void } = {
    add: () => {},
  };
  bridge.answer("inf:integrations:list", () => view);
  bridge.answer(
    "inf:integrations:add",
    () =>
      new Promise((resolve, reject) => {
        settle.add = (answer) => (answer instanceof Error ? reject(answer) : resolve(answer));
      }),
  );
  await openWindow(bridge);
  await userEvent.click(page.getByRole("button", { name: "Settings", exact: true }));
  await userEvent.click(page.getByRole("tab", { name: "Integrations", exact: true }));
  arrive(EU);
  const form = page.getByRole("form", { name: /MCP server/i });
  await userEvent.click(form.getByRole("button", { name: "Connect", exact: true }));
  view = { ...EMPTY, signingIn: { name: EU.name, page: EU_PAGE } };
  bridge.push("inf:integrations", view);
  await expect.element(page.getByRole("button", { name: "Open the page again" })).toBeVisible();
  return {
    bridge,
    form,
    settle,
    clear: () => {
      view = EMPTY;
      return view;
    },
  };
}
