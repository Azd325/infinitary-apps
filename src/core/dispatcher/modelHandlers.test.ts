import * as m from "@shared/i18n/messages.generated";
import { describe, expect, it } from "vitest";
import type { CoreServices } from "../coreServices";
import { Flagship } from "../orchestrator/flagship";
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
  const saved: { provider: string; id: string }[] = [];
  const pinned: (string | null)[] = [];
  const services = {
    slots,
    saved,
    availableModels: () => [large, route],
    vault: { list: () => [{ id: "acct-mistral", enabled: serves }] },
    firstRun: { reconcile: () => {} },
    settings: {
      getFirstmateModel: () => saved.at(-1) ?? null,
      getFirstmateAccount: () => pinned.at(-1) ?? null,
      setFirstmateAccount: (id: string | null) => pinned.push(id),
    },
    firstmate: {
      applyAccountSetting: async () => {},
      applyModelSetting: async (model: { provider: string; id: string } | null) => {
        if (model) saved.push(model);
      },
    },
    flagship: {
      ineligibilityReason: () => "Mistral is paused.",
      isEligible: () => true,
      providerOf: () => "mistral",
      labelOf: (id: string) => id,
      seatAccountFor: () => boundAccount,
      servesFirstmate: () => serves,
      providerNameOf: () => "Mistral",
    },
  };
  return { ...modelHandlers(services as unknown as CoreServices, () => {}), saved, pinned };
}

describe("the first mate's Mistral choices share one admission rule (issue #692)", () => {
  it("offers and saves only what the seat's connection opens", async () => {
    const bound = handlers("acct-mistral");
    expect((await bound["inf:models:available"]()).map((model) => model.id)).toEqual([
      "mistral-large-4",
    ]);
    await expect(
      bound["inf:settings:firstmate-model:set"]({ provider: "mistral", id: route.id }),
    ).rejects.toThrow(m.accountsMistralNotOpenable({ provider: "Mistral" }));
    expect(bound.saved).toEqual([]);
    await bound["inf:settings:firstmate-model:set"]({ provider: "mistral", id: large.id });
    expect(bound.saved).toEqual([large]);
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
    await open["inf:settings:firstmate-model:set"]({ provider: "mistral", id: route.id });
    expect(open.saved).toEqual([{ provider: "mistral", id: route.id }]);
    // Its account still blocks the seat: the picker and the setter agree on refusing.
    const blocked = handlers(undefined, false, []);
    expect(await blocked["inf:models:available"]()).toEqual([]);
    await expect(
      blocked["inf:settings:firstmate-model:set"]({ provider: "mistral", id: route.id }),
    ).rejects.toThrow("Mistral is paused.");
    expect(blocked.saved).toEqual([]);
  });

  it("pins only an account whose own list holds the saved model", async () => {
    const siblings: AccountModels[] = [
      { accountId: "acct-a", accountLabel: "a", providerId: "mistral", models: [large] },
      {
        accountId: "acct-b",
        accountLabel: "b",
        providerId: "mistral",
        models: [{ provider: "mistral", id: "mistral-small-2603" }],
      },
    ];
    const bound = handlers("acct-a", true, siblings);
    await bound["inf:settings:firstmate-model:set"](large);
    await expect(bound["inf:settings:firstmate-account:set"]("acct-b")).rejects.toThrow(
      m.accountsMistralNotOpenable({ provider: "Mistral" }),
    );
    expect(bound.pinned).toEqual([]);
    await expect(bound["inf:settings:firstmate-account:set"]("acct-a")).resolves.toBe("acct-a");
  });

  it("refuses a hand-written route through the real seat choice while a Mistral account is signed in, whoever the first mate is on", async () => {
    const account = { id: "acct-mistral", providerId: "mistral", label: "key", enabled: true };
    const codex = { id: "acct-codex", providerId: "openai-codex", label: "Codex", enabled: true };
    const flagship = new Flagship({
      vault: {
        list: (providerId?: string) =>
          [account, codex].filter((row) => !providerId || row.providerId === providerId),
        get: (id: string) => [account, codex].find((row) => row.id === id),
        connectedSync: () => true,
        servesSync: () => true,
        withheldReason: () => undefined,
        withheldDetail: () => undefined,
        cutOff: () => undefined,
        availableModelsByAccount: () => [{ accountId: account.id, models: [large] }],
        runtimeFor: async () => ({}) as never,
        binding: () => ({ via: "pi-runtime" }),
      } as never,
      settings: {
        getFirstmateAccount: () => "acct-codex",
        setFirstmateAccount: () => {},
        getFirstmateModel: () => ({ provider: "openai-codex", id: "gpt-5.5" }),
      },
      quota: { latest: () => undefined },
      baseRuntime: {} as never,
    });
    const slots = new ModelSlots({
      settings: new SettingsStore(openInMemoryDatabase()),
      accounts: () => [
        { accountId: account.id, accountLabel: "key", providerId: "mistral", models: [large] },
        { accountId: codex.id, accountLabel: "Codex", providerId: "openai-codex", models: [route] },
      ],
      quotaModels: () => undefined,
      baseModels: () => [route],
    });
    const services = {
      slots,
      flagship,
      availableModels: () => [large, route],
      vault: { list: () => [account] },
      firstRun: { reconcile: () => {} },
      settings: { getFirstmateModel: () => null },
      firstmate: { applyModelSetting: async () => {} },
    };
    const api = modelHandlers(services as unknown as CoreServices, () => {});
    const view = await api["inf:models:slots"]();
    expect([...view.models, ...view.byName].find((row) => row.id === route.id)?.firstmateOpen).toBe(
      false,
    );
    await expect(
      api["inf:settings:firstmate-model:set"]({ provider: "mistral", id: route.id }),
    ).rejects.toThrow(m.accountsMistralNotOpenable({ provider: "Mistral" }));
  });
});
