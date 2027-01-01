import { describe, expect, it } from "vitest";
import { takesBudget } from "./budgetProviders";

// Issue #692: Mistral is billed by use with no allowance read, so it takes a budget.
describe("the accounts that take a budget", () => {
  it("includes Mistral beside OpenRouter and Amazon Bedrock, and no subscription", () => {
    for (const id of ["mistral", "openrouter", "amazon-bedrock"])
      expect(takesBudget(id)).toBe(true);
    for (const id of ["openai-codex", "xai", "opencode-go", "anthropic-claude"])
      expect(takesBudget(id)).toBe(false);
  });
});
