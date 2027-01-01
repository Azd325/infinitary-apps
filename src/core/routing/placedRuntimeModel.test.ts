import type { WorkShape } from "@shared/routingPolicy";
import { expect, it } from "vitest";
import type { QuotaService } from "../quota/quotaService";
import { openInMemoryDatabase } from "../storage/db";
import { DecisionStore } from "../storage/decisionStore";
import { SettingsStore } from "../storage/settingsStore";
import { ModelSlots } from "./modelSlots";
import { Router, requiresReasoningWait } from "./router";

const UNCLEAR: WorkShape = { kind: "unclear", kind_source: "none" };

function fakeQuota(models: unknown): QuotaService {
  return { latestModels: () => models, latest: () => undefined } as unknown as QuotaService;
}

// INF-20903: a models.json model the person placed takes the work when nothing signed in can,
// under P7's rule: a drop in level carries its cause, and an On demand ask never takes one.
it("opens a placed models.json model at its own level, with the drop's cause and no drop for an On demand ask", () => {
  const opus = { provider: "anthropic-claude", id: "claude-opus-5-5" };
  const llama = { provider: "local-lab", id: "llama-9" };
  const settings = new SettingsStore(openInMemoryDatabase());
  const slots = new ModelSlots({
    settings,
    accounts: () =>
      [opus, llama].map((model) => ({
        accountId: model.provider,
        accountLabel: "personal",
        providerId: model.provider,
        models: [model],
      })),
    quotaModels: () => undefined,
  });
  slots.reconcile();
  const place = (model: typeof opus, at: string) => {
    for (const slot of ["premium", "high", "medium", "low"] as const)
      slots.setSlotMembership(`${model.provider}/${model.id}`, slot, slot === at);
  };
  const routed = (shape: WorkShape, reading?: "spent") =>
    new Router({
      decisions: new DecisionStore(openInMemoryDatabase()),
      settings,
      quota: fakeQuota(
        reading && {
          generatedAt: "now",
          models: [
            { provider: "claude", id: opus.id, label: "opus", effectivePercentRemaining: 0 },
          ],
        },
      ),
      availableModels: () => (reading ? [opus, llama] : [llama]),
      slots,
      withheldModels: () => (reading ? [] : [{ ...opus, reason: "signed_out" }]),
    }).preview("tidy the hull fittings", shape, {
      placed: { work: [], samples: [], charges: {} },
    }).result;
  place(opus, "high");
  place(llama, "medium");
  const hard = routed({ ...UNCLEAR, intelligence: "high" });
  expect(hard).toMatchObject({ bucket: "high", servedBucket: "medium", runtimeModel: llama });
  expect(hard.withheld).toEqual({ provider: "anthropic-claude", reason: "signed_out" });

  const onDemand: WorkShape = { ...UNCLEAR, premium_ask: true };
  // With no allowance read, and with one read as spent.
  expect(requiresReasoningWait(onDemand, routed(onDemand))).toBe(true);
  expect(requiresReasoningWait(onDemand, routed(onDemand, "spent"))).toBe(true);
  place(llama, "premium");
  for (const reading of [undefined, "spent"] as const) {
    const served = routed(onDemand, reading);
    expect(served.runtimeModel).toEqual(llama);
    expect(requiresReasoningWait(onDemand, served)).toBe(false);
  }
});

// A route the person wrote for Mistral in models.json has no account to budget or pause, so
// routing chooses it only where a Mistral account serves it; a model they placed still opens.
function withMistral(signedIn: string[]) {
  const opus = { provider: "anthropic-claude", id: "claude-opus-5-5" };
  const large = { provider: "mistral", id: "mistral-large-4" };
  const settings = new SettingsStore(openInMemoryDatabase());
  const slots = new ModelSlots({
    settings,
    accounts: () => [
      {
        accountId: "claude",
        accountLabel: "personal",
        providerId: opus.provider,
        models: [opus, large],
      },
      ...(signedIn.includes("mistral")
        ? [{ accountId: "m", accountLabel: "key", providerId: "mistral", models: [large] }]
        : []),
    ],
    quotaModels: () => undefined,
  });
  slots.reconcile();
  for (const slot of ["premium", "high", "medium", "low"] as const)
    slots.setSlotMembership("mistral/mistral-large-4", slot, slot === "medium");
  slots.setSlotMembership(`${opus.provider}/${opus.id}`, "medium", true);
  const routed = new Router({
    decisions: new DecisionStore(openInMemoryDatabase()),
    settings,
    quota: fakeQuota({
      generatedAt: "now",
      models: [{ provider: "claude", id: opus.id, label: "opus", effectivePercentRemaining: 0 }],
    }),
    availableModels: () => [opus, large],
    servedProviders: () => new Set(signedIn),
    slots,
  }).preview("tidy the hull fittings", UNCLEAR, {
    placed: { work: [], samples: [], charges: {} },
  }).result;
  return { routed, large };
}

it("never chooses a Mistral route no account serves, and opens the one the person placed", () => {
  const { routed, large } = withMistral(["anthropic-claude"]);
  expect(routed.choice).toBeUndefined();
  expect(routed.runtimeModel).toEqual(large);
});

it("chooses a Mistral model once a Mistral account serves it", () => {
  const { routed, large } = withMistral(["anthropic-claude", "mistral"]);
  expect(routed.choice).toMatchObject(large);
});
