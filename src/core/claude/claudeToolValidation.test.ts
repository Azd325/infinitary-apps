import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { Type } from "typebox";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { piToolOf } from "../pi/toolSpec";
import { boundTool, stringEnum, zodParameter } from "../session/tools";
import { claudeToolServer } from "./claudeTaskTools";

/**
 * INF-9094 part p2-schema-translator: schema refusals on the Claude seat's
 * MCP tool server and uncaught ZodErrors inside any bound tool's run go
 * through `zodRefusal` rather than the SDK's "Input validation error" or raw JSON.
 */
describe("claudeToolServer and boundTool schema refusals", () => {
  it("translates MCP input validation failures into plain sentences without Input validation error or JSON", async () => {
    const innerSchema = z.object({
      id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
      mode: z.enum(["plan", "run"]),
      parts: z.array(z.object({ goal: z.string().min(1).max(20) })),
    });
    const demoTool = boundTool({
      name: "demo_tool",
      label: "Demo",
      description: "Demo tool",
      parameters: Type.Object({
        id: Type.String({ pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" }),
        mode: stringEnum(["plan", "run"]),
        parts: Type.Array(
          Type.Object({
            goal: Type.String({ minLength: 1, maxLength: 20 }),
          }),
        ),
        payload: Type.Optional(zodParameter(innerSchema)),
      }),
      run: () => ({ text: "ok" }),
    });

    const server = claudeToolServer([demoTool]);
    const client = new Client({ name: "test-client", version: "1.0.0" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await server.instance.connect(serverTransport);
    await client.connect(clientTransport);

    try {
      const result = await client.callTool({
        name: "demo_tool",
        arguments: {
          id: "Bad_ID",
          mode: "bogus",
          parts: [{ goal: "x".repeat(25) }, { goal: "y".repeat(30) }],
        },
      });
      expect(result.isError).toBe(true);
      const text = (result.content as { type: string; text: string }[])[0]?.text ?? "";
      expect(text).not.toContain("Input validation error");
      expect(text).not.toContain('[{"code"');
      expect(text).toContain("demo_tool refused:");
      expect(text).toContain('id is "Bad_ID"');
      expect(text).toContain('mode is "bogus"; use one of: "plan", "run".');
      expect(text).toContain("parts[0].goal (25 chars) and parts[1].goal (30 chars)");
      expect(text).toContain("at most 20 characters pass.");
    } finally {
      await client.close();
      await server.instance.close();
    }
  });

  it("translates uncaught ZodErrors thrown inside a bound tool's run on both Pi and Claude", async () => {
    const strictSchema = z.object({
      count: z.number().int().min(1).max(5),
      tag: z.enum(["a", "b"]),
    });
    const throwingTool = boundTool({
      name: "inner_parse",
      label: "Inner parse",
      description: "Parses inside run",
      parameters: Type.Object({
        count: Type.Number(),
        tag: Type.String(),
      }),
      run: (params) => {
        strictSchema.parse(params);
        return { text: "ok" };
      },
    });

    // Pi boundary
    const pi = piToolOf(throwingTool);
    await expect(
      pi.execute("call-1", { count: 9, tag: "z" }, undefined, undefined, undefined as never),
    ).rejects.toThrow('count is 9, and at most 5 pass. tag is "z"; use one of: "a", "b".');

    // Claude MCP boundary
    const server = claudeToolServer([throwingTool]);
    const client = new Client({ name: "test-client", version: "1.0.0" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await server.instance.connect(serverTransport);
    await client.connect(clientTransport);
    try {
      const result = await client.callTool({
        name: "inner_parse",
        arguments: { count: 9, tag: "z" },
      });
      expect(result.isError).toBe(true);
      const text = (result.content as { type: string; text: string }[])[0]?.text ?? "";
      expect(text).toBe('count is 9, and at most 5 pass. tag is "z"; use one of: "a", "b".');
      expect(text).not.toContain('[{"code"');
    } finally {
      await client.close();
      await server.instance.close();
    }
  });
});
