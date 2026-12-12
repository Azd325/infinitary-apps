import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { appPathsFor } from "../paths";
import { PiAuthService } from "./piAuth";

/**
 * Issue #692: Mistral became an offered provider, but a person who already
 * defined `mistral` in models.json keeps serving accountless sessions from
 * that route.
 */
describe("a models.json that already defines Mistral", () => {
  let offline: string | undefined;
  beforeEach(() => {
    offline = process.env.PI_OFFLINE;
    process.env.PI_OFFLINE = "1";
  });
  afterEach(async () => {
    await refreshed;
    if (offline === undefined) delete process.env.PI_OFFLINE;
    else process.env.PI_OFFLINE = offline;
  });

  let refreshed: Promise<void> = Promise.resolve();
  let settle: () => void = () => {};
  async function serviceWith(modelsJson?: object) {
    const paths = appPathsFor(scratchDir("infinitary-legacy-mistral-"));
    mkdirSync(paths.authDir, { recursive: true });
    if (modelsJson) writeFileSync(paths.modelsPath, JSON.stringify(modelsJson));
    // Pi's background catalog refresh writes into the store; the scratch folder
    // goes only after it settles.
    refreshed = new Promise<void>((resolve) => {
      settle = resolve;
    });
    return PiAuthService.create(paths, () => settle());
  }

  it("keeps serving its model to account-less sessions", async () => {
    const auth = await serviceWith({
      providers: {
        mistral: {
          baseUrl: "https://llm.example.test/v1",
          apiKey: "legacy-key",
          api: "openai-completions",
          models: [{ id: "legacy-mistral-model" }],
        },
      },
    });
    expect(auth.customProviderModels()).toContainEqual({
      provider: "mistral",
      id: "legacy-mistral-model",
    });
  });

  it("serves nothing under Mistral when models.json does not define it", async () => {
    const auth = await serviceWith();
    expect(auth.customProviderModels().filter((model) => model.provider === "mistral")).toEqual([]);
  });
});
