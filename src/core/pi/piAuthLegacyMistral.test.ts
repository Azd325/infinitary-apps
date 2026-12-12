import { mkdirSync, writeFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { appPathsFor } from "../paths";
import { catalogRefreshesSettled } from "./modelRuntime";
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
    await catalogRefreshesSettled();
    if (offline === undefined) delete process.env.PI_OFFLINE;
    else process.env.PI_OFFLINE = offline;
  });

  let modelsPath = "";
  async function serviceWith(modelsJson?: object, authJson?: object) {
    const paths = appPathsFor(scratchDir("infinitary-legacy-mistral-"));
    modelsPath = paths.modelsPath;
    mkdirSync(paths.authDir, { recursive: true });
    if (modelsJson) writeFileSync(paths.modelsPath, JSON.stringify(modelsJson));
    if (authJson) writeFileSync(paths.authPath, JSON.stringify(authJson), { mode: 0o600 });
    return PiAuthService.create(paths);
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

  const mistralModels = (auth: PiAuthService) =>
    auth.customProviderModels().filter((model) => model.provider === "mistral");

  it("keeps serving a Mistral key saved in the base auth file", async () => {
    const auth = await serviceWith(undefined, { mistral: { type: "api_key", key: "saved-key" } });
    expect(mistralModels(auth).map((model) => model.id)).toContain("mistral-large-4");
  });

  it("keeps serving a models.json route whose key names MISTRAL_API_KEY", async () => {
    process.env.MISTRAL_API_KEY = "disposable-referenced-value";
    try {
      const auth = await serviceWith({
        providers: {
          mistral: {
            baseUrl: "https://llm.example.test/v1",
            apiKey: "$MISTRAL_API_KEY",
            api: "openai-completions",
            models: [{ id: "legacy-mistral-model" }],
          },
        },
      });
      expect(mistralModels(auth).map((model) => model.id)).toContain("legacy-mistral-model");
      expect((await auth.modelRuntime.getAuth("mistral"))?.auth.apiKey).toBe(
        "disposable-referenced-value",
      );
    } finally {
      delete process.env.MISTRAL_API_KEY;
    }
  });

  it("keeps serving a models.json route with no key of its own on MISTRAL_API_KEY", async () => {
    process.env.MISTRAL_API_KEY = "env-key";
    try {
      const auth = await serviceWith({
        providers: { mistral: { baseUrl: "https://llm.example.test/v1" } },
      });
      expect(mistralModels(auth).map((model) => model.id)).toContain("mistral-large-4");
      const resolved = await auth.modelRuntime.getAuth("mistral");
      expect(resolved?.auth.apiKey).toBe("env-key");
    } finally {
      delete process.env.MISTRAL_API_KEY;
    }
  });

  it("offers nothing on MISTRAL_API_KEY when Pi rejects the models.json that names Mistral", async () => {
    process.env.MISTRAL_API_KEY = "env-key";
    try {
      const auth = await serviceWith({ providers: { mistral: { baseUrl: 42 } } });
      expect(auth.modelRuntime.getError()).toContain("Invalid models.json");
      expect(mistralModels(auth)).toEqual([]);
      expect(await auth.modelRuntime.getAuth("mistral")).toBeUndefined();
    } finally {
      delete process.env.MISTRAL_API_KEY;
    }
  });

  it("offers nothing on MISTRAL_API_KEY when Pi loads the file but cannot compose the Mistral route", async () => {
    process.env.MISTRAL_API_KEY = "env-key";
    try {
      const auth = await serviceWith({ providers: { mistral: { oauth: "radius" } } });
      expect(auth.modelRuntime.getError()).toContain('"baseUrl" is required when "oauth" is set');
      expect(mistralModels(auth)).toEqual([]);
      expect(await auth.modelRuntime.getAuth("mistral")).toBeUndefined();
    } finally {
      delete process.env.MISTRAL_API_KEY;
    }
  });

  it("keeps a valid Mistral route on MISTRAL_API_KEY while another provider's entry fails", async () => {
    process.env.MISTRAL_API_KEY = "env-key";
    try {
      const auth = await serviceWith({
        providers: {
          mistral: { baseUrl: "https://llm.example.test/v1" },
          "broken-sibling": { models: [{ id: "no-endpoint" }] },
        },
      });
      expect(auth.modelRuntime.getError()).toContain("broken-sibling");
      expect(mistralModels(auth).map((model) => model.id)).toContain("mistral-large-4");
      expect((await auth.modelRuntime.getAuth("mistral"))?.auth.apiKey).toBe("env-key");
    } finally {
      delete process.env.MISTRAL_API_KEY;
    }
  });

  it("drops a removed Mistral endpoint and header once the file is reloaded", async () => {
    const auth = await serviceWith(
      {
        providers: {
          mistral: { baseUrl: "https://llm.example.test/v1", headers: { "x-route": "legacy" } },
        },
      },
      { mistral: { type: "api_key", key: "saved-key" } },
    );
    const model = () => auth.modelRuntime.getModel("mistral", "mistral-large-4");
    const requestHeaders = async () =>
      (await auth.modelRuntime.getAuth("mistral"))?.auth.headers ?? {};
    expect(model()?.baseUrl).toBe("https://llm.example.test/v1");
    expect(await requestHeaders()).toMatchObject({ "x-route": "legacy" });
    writeFileSync(modelsPath, JSON.stringify({ providers: {} }));
    await auth.modelRuntime.refresh({ allowNetwork: false });
    expect(model()?.baseUrl).toBe("https://api.mistral.ai");
    expect(await requestHeaders()).not.toHaveProperty("x-route");
  });

  it("stops serving MISTRAL_API_KEY once the route is removed and the file reloaded", async () => {
    process.env.MISTRAL_API_KEY = "env-key";
    try {
      const auth = await serviceWith({
        providers: { mistral: { baseUrl: "https://llm.example.test/v1" } },
      });
      expect((await auth.modelRuntime.getAuth("mistral"))?.auth.apiKey).toBe("env-key");
      writeFileSync(modelsPath, JSON.stringify({ providers: {} }));
      await auth.modelRuntime.refresh({ allowNetwork: false });
      expect(await auth.modelRuntime.getAuth("mistral")).toBeUndefined();
    } finally {
      delete process.env.MISTRAL_API_KEY;
    }
  });

  it("does not count a Mistral key found only in the environment on a fresh profile", async () => {
    process.env.MISTRAL_API_KEY = "env-key";
    try {
      expect(mistralModels(await serviceWith())).toEqual([]);
    } finally {
      delete process.env.MISTRAL_API_KEY;
    }
  });
});
