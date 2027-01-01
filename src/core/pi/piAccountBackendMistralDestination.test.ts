import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { catalogRefreshesSettled } from "./modelRuntime";
import { PiAccountBackend } from "./piAccountBackend";

/**
 * Issue #692: a managed Mistral key never reaches an origin the shared
 * models.json names, even when that entry appears after sign-in.
 */
describe("a managed Mistral account beside a models.json that defines Mistral", () => {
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

  function setup() {
    const root = scratchDir("infinitary-mistral-destination-");
    const modelsPath = join(root, "models.json");
    writeFileSync(
      modelsPath,
      JSON.stringify({
        providers: {
          mistral: {
            baseUrl: "https://llm.example.test/v1",
            apiKey: "legacy-key",
            api: "openai-completions",
            models: [{ id: "legacy-mistral-model" }],
          },
        },
      }),
    );
    const dir = join(root, "accounts", "mistral", "acct_1");
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, "auth.json"),
      JSON.stringify({ mistral: { type: "api_key", key: "managed-key" } }),
      { mode: 0o600 },
    );
    const backend = new PiAccountBackend({ modelsPath });
    return { backend, account: { providerId: "mistral", accountId: "acct_1", dir }, modelsPath };
  }

  it("serves Mistral's own models, not the shared file's route", async () => {
    const { backend, account } = setup();
    const runtime = await backend.runtimeFor(account);
    const served = runtime.getModels("mistral");
    expect(served.map((model) => model.id)).not.toContain("legacy-mistral-model");
    expect(served.map((model) => model.id)).toContain("mistral-large-4");
    expect(served.every((model) => !model.baseUrl.includes("example.test"))).toBe(true);
  });

  it("hands sessions a models.json of the account's own, never the shared one", () => {
    const { backend, account, modelsPath } = setup();
    const binding = backend.binding(account);
    if (binding.via !== "pi-runtime") throw new Error("a Pi account binds through its runtime");
    expect(binding.modelsPath).not.toBe(modelsPath);
  });
});
