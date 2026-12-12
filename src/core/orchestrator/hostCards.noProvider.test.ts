import { setCurrentLanguage } from "@shared/i18n/current";
import { afterEach, expect, it } from "vitest";
import { firstmateNoProviderSignInWords } from "./hostCards";

/**
 * Intent: issue #692 - the card for a first mate with no signed-in provider
 * names Mistral with an API key, in the person's language.
 */
afterEach(() => setCurrentLanguage("en"));

it("names Mistral with an API key in English", () => {
  setCurrentLanguage("en");
  expect(firstmateNoProviderSignInWords()).toBe(
    "Your first mate needs a signed-in subscription to answer: Codex, Grok, Claude, Kimi Code, Copilot, OpenCode Go, OpenRouter with an API key, Mistral with an API key, or Amazon Bedrock with your AWS sign-in.",
  );
});

it("says it in German for a person who reads German", () => {
  setCurrentLanguage("de");
  expect(firstmateNoProviderSignInWords()).toContain("Mistral mit einem API-Schlüssel");
});
