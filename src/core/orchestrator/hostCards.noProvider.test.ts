import { setCurrentLanguage } from "@shared/i18n/current";
import { wordSaidMarks } from "@shared/i18n/said";
import { afterEach, expect, it } from "vitest";
import { firstmateNoProviderSignInWords } from "./hostCards";

/**
 * Intent: issue #692 - the card for a first mate with no signed-in provider
 * names Mistral with an API key, in the language of whoever reads it when
 * they read it (docs/i18n.md, "Saved facts").
 */
afterEach(() => setCurrentLanguage("en"));

it("names Mistral with an API key in English", () => {
  setCurrentLanguage("en");
  expect(wordSaidMarks(firstmateNoProviderSignInWords())).toContain(
    ">Your first mate needs a signed-in subscription to answer: Codex, Grok, Claude, Kimi Code, Copilot, OpenCode Go, OpenRouter with an API key, Mistral with an API key, or Amazon Bedrock with your AWS sign-in.<",
  );
});

it("words a body saved under English in German once a German reader draws it", () => {
  setCurrentLanguage("en");
  const saved = firstmateNoProviderSignInWords();
  setCurrentLanguage("de");
  expect(wordSaidMarks(saved)).toContain("Mistral mit einem API-Schlüssel");
  expect(wordSaidMarks(saved)).not.toContain("needs a signed-in subscription");
});
