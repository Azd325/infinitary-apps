import { describe, expect, it } from "vitest";
import type { CoreServices } from "../coreServices";
import { type AccountModels, ModelSlots } from "../routing/modelSlots";
import { openInMemoryDatabase } from "../storage/db";
import { SettingsStore } from "../storage/settingsStore";
import { modelHandlers } from "./modelHandlers";

const large = { provider: "mistral", id: "mistral-large-4" };
const route = { provider: "mistral", id: "my-own-mistral-model" };

/** A home Mistral account serving Large 4 beside a models.json route, with the seat bound to that account or to the base runtime. */
function handlers(
  boundAccount: string | undefined,
  serves = true,
  accounts: AccountModels[] = [
    { accountId: "acct-mistral", accountLabel: "key", providerId: "mistral", models: [large] },
  ],
) {
  const slots = new ModelSlots({
    settings: new SettingsStore(openInMemoryDatabase()),
    accounts: () => accounts,
    quotaModels: () => undefined,
    baseModels: () => [route],
  });
  const services = {
    slots,
    availableModels: () => [large, route],
    flagship: {
      seatAccountFor: () => boundAccount,
      servesFirstmate: () => serves,
      providerNameOf: () => "Mistral",
    },
  } as unknown as CoreServices;
  return modelHandlers(services, () => {});
}

describe("the first mate's Mistral choices share one admission rule (issue #692)", () => {
  it("offers and saves only what the seat's connection opens", async () => {
    const bound = handlers("acct-mistral");
    expect((await bound["inf:models:available"]()).map((model) => model.id)).toEqual([
      "mistral-large-4",
    ]);
    await expect(
      bound["inf:settings:firstmate-model:set"]({ provider: "mistral", id: route.id }),
    ).rejects.toThrow(/Mistral/);
    const base = handlers(undefined);
    // A limited account leaves the seat on the base runtime, which cannot open the account's model.
    expect(await base["inf:models:available"]()).toEqual([]);
    const closed = (view: Awaited<ReturnType<(typeof base)["inf:models:slots"]>>) =>
      [...view.models, ...view.byName].filter((row) => row.firstmateOpen === false);
    expect(closed(await base["inf:models:slots"]()).map((row) => row.id)).toContain(large.id);
    expect(closed(await bound["inf:models:slots"]())).toEqual([]);
  });

  it("offers and saves a base route only while the seat can stand on Mistral", async () => {
    // The managed account is paused, so the board lists no Mistral account and the route is listed.
    const open = handlers(undefined, true, []);
    expect((await open["inf:models:available"]()).map((model) => model.id)).toContain(route.id);
    // Its account still blocks the seat: the picker and the setter agree on refusing.
    const blocked = handlers(undefined, false, []);
    expect(await blocked["inf:models:available"]()).toEqual([]);
    await expect(
      blocked["inf:settings:firstmate-model:set"]({ provider: "mistral", id: route.id }),
    ).rejects.toThrow();
  });
});
