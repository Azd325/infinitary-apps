import type { AccountModels } from "../../../src/core/routing/modelSlots";

/**
 * The Gemini models one Antigravity sign-in offered when its program last
 * handed over its list, as `AntigravityOffers` keeps them: two of the names
 * hold "Neon", which is what makes mapping an everyday name a judgment.
 */
export const ANTIGRAVITY_OFFERED: AccountModels = {
  accountId: "acct-antigravity",
  accountLabel: "work",
  providerId: "google-antigravity",
  models: [
    { provider: "google-antigravity", id: "gemini-4-neon", name: "Gemini 4 Neon" },
    { provider: "google-antigravity", id: "gemini-4-carbon", name: "Gemini 4 Carbon" },
    { provider: "google-antigravity", id: "gemini-4-hydrogen", name: "Gemini 4 Hydrogen" },
    {
      provider: "google-antigravity",
      id: "gemini-pro-orchestrator-neon",
      name: "Orchestrator (Neon)",
    },
    {
      provider: "google-antigravity",
      id: "gemini-pro-orchestrator",
      name: "Orchestrator (Carbon)",
    },
    {
      provider: "google-antigravity",
      id: "gemini-pro-orchestrator-argon",
      name: "Orchestrator (Argon)",
    },
  ],
};
