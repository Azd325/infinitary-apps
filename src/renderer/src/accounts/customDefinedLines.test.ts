import { describe, expect, it } from "vitest";
import { readCustomApiFile } from "../../../core/pi/customApiFile";
import { checkedFromSource, fileModelFacts } from "./customDefinedLines";

const fileText = JSON.stringify({
  providers: {
    litellm: {
      baseUrl: "https://proxy.example.com/v1",
      api: "openai-completions",
      models: [
        {
          id: "gemini-model",
          compat: { maxTokensField: "max_completion_tokens" },
          samplingParamsByThinkingLevel: { high: { thinking_config: { thinking_level: "high" } } },
        },
      ],
    },
  },
});
const definition = readCustomApiFile(fileText).connections[0]?.definition;
const line = definition?.models[0];
if (!line) throw new Error("Expected the file's model");
const requestFields = {
  maxTokensField: "max_completion_tokens",
  samplingParamsByThinkingLevel: { high: { thinking_config: { thinking_level: "high" } } },
};

describe("a model line approved from the connection file", () => {
  it("carries the file's request fields into the saved model", () => {
    expect(fileModelFacts(definition, "gemini-model")).toEqual({ input: ["text"], requestFields });
  });

  it("counts as checked only while the saved model has the same request fields", () => {
    const original = (fields: unknown) =>
      ({
        file: { state: "current" },
        models: [
          { id: "gemini-model", checked: true, context: 0, output: 0, requestFields: fields },
        ],
      }) as unknown as Parameters<typeof checkedFromSource>[0];
    expect(checkedFromSource(original(requestFields), line)).toMatchObject({ state: "ok" });
    expect(checkedFromSource(original(undefined), line)).toEqual({});
  });
});
