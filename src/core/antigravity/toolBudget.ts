import type { BoundTool } from "../session/tools";

/**
 * Antigravity's customization budget, and what the app serves it.
 *
 * The program gives the app's MCP tools, the person's skills, workflows,
 * subagents and plugins one shared budget (`customization_token_budget`,
 * 20,000 of its tokens when unset). Every turn it sorts them largest first,
 * ties by name, and cuts until the rest fits; a cut tool is missing from
 * that turn, and a call of it answers "tool X is not enabled for server Y".
 * An eager tool counts its name, description and JSON input schema at its
 * estimate of UTF-8 bytes divided by 3, rounded up. The prompt is not
 * counted, so each tool's field descriptions, most of a schema's weight,
 * reach the model in the instructions instead (`agyFieldGuide`).
 * Read from the 1.5.23 program and its own per-turn records (issue #324);
 * nothing in the protocol names the budget or the cut.
 */

/** The program's customization budget when unset, in its own estimated tokens. */
export const AGY_CUSTOMIZATION_BUDGET = 20_000;

/** A tool as the app's tool server lists it to the program. */
export type AgyServedTool = { name: string; description: string; inputSchema: { type: "object" } };

/** The program's estimate of one served tool: UTF-8 bytes of name, description and schema / 3, up. */
export function agyTokens(tool: AgyServedTool): number {
  const bytes =
    Buffer.byteLength(tool.name) +
    Buffer.byteLength(tool.description) +
    Buffer.byteLength(JSON.stringify(tool.inputSchema));
  return Math.ceil(bytes / 3);
}

/** The program's estimate of a whole served list. */
export function agyListTokens(tools: readonly AgyServedTool[]): number {
  return tools.reduce((sum, tool) => sum + agyTokens(tool), 0);
}

/**
 * The tools the program would cut from this list on its own, in its order:
 * largest first, ties by name, until the rest fits `budget`.
 */
export function agyCut(
  tools: readonly AgyServedTool[],
  budget = AGY_CUSTOMIZATION_BUDGET,
): string[] {
  const sized = tools
    .map((tool) => ({ name: tool.name, tokens: agyTokens(tool) }))
    .sort((a, b) => b.tokens - a.tokens || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  let total = sized.reduce((sum, tool) => sum + tool.tokens, 0);
  const cut: string[] = [];
  for (const tool of sized) {
    if (total <= budget) break;
    cut.push(tool.name);
    total -= tool.tokens;
  }
  return cut;
}

type Schema = Record<string, unknown>;

function isSchema(value: unknown): value is Schema {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A schema with every `description` taken out, at any depth; the rest unchanged. */
function bare(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(bare);
  if (!isSchema(schema)) return schema;
  const out: Schema = {};
  for (const [key, value] of Object.entries(schema)) {
    if (key === "description" && typeof value === "string") continue;
    // A property may itself be named description: only a schema's own note goes.
    out[key] =
      key === "properties" && isSchema(value)
        ? Object.fromEntries(Object.entries(value).map(([name, field]) => [name, bare(field)]))
        : bare(value);
  }
  return out;
}

/** One tool as the app serves it to Antigravity: its own description, its schema bare. */
export function agyServedTool(tool: BoundTool): AgyServedTool {
  return {
    name: tool.name,
    description: tool.description,
    inputSchema: bare(tool.parameters) as { type: "object" },
  };
}

/**
 * The field descriptions `agyServedTool` takes out of one schema, each by
 * its path: `.field` for an object's field, `[]` for an array's items and
 * `|n` for a union's nth member, so a member's fields keep their own lines.
 */
function fieldLines(schema: unknown, path: string, lines: string[]): void {
  if (!isSchema(schema)) return;
  if (path && typeof schema.description === "string") {
    lines.push(`- ${path}: ${schema.description}`);
  }
  if (isSchema(schema.properties)) {
    for (const [name, field] of Object.entries(schema.properties)) {
      fieldLines(field, path ? `${path}.${name}` : name, lines);
    }
  }
  if (isSchema(schema.patternProperties)) {
    for (const field of Object.values(schema.patternProperties)) {
      fieldLines(field, `${path}.*`, lines);
    }
  }
  if (isSchema(schema.items)) fieldLines(schema.items, `${path}[]`, lines);
  for (const key of ["anyOf", "oneOf"] as const) {
    const members = schema[key];
    if (!Array.isArray(members)) continue;
    members.forEach((member, index) => {
      fieldLines(member, `${path}|${index + 1}`, lines);
    });
  }
}

/**
 * The field guide the instructions carry on Antigravity: every field
 * description the served schemas leave out, tool by tool, in the order the
 * tools are served. Empty when no tool has one.
 */
export function agyFieldGuide(tools: readonly BoundTool[]): string {
  const sections: string[] = [];
  for (const tool of tools) {
    const lines: string[] = [];
    fieldLines(tool.parameters, "", lines);
    if (lines.length > 0) sections.push(`${tool.name}\n${lines.join("\n")}`);
  }
  if (sections.length === 0) return "";
  // i18n-exempt: served to the model, never shown
  return `What each field of Infinitary's tools means. Antigravity counts every tool's schema against a budget it shares with skills and cuts tools past it, so the tools reach you with bare schemas and their field notes are here. A path names a field inside a field with a dot, an array's items with [] and the nth shape a field may take with |n.\n<tool_fields>\n${sections.join("\n\n")}\n</tool_fields>`;
}

/**
 * The tool a program answer names as cut, when it is one of `own`: the
 * program names the tool with or without its server's prefix
 * (`mcp_infinitary_emit_card`) in "tool X is not enabled for server Y".
 */
export function agyNotEnabled(
  text: string,
  own: ReadonlySet<string>,
  server: string,
): string | undefined {
  const said = /tool\s+"?([\w.:/-]+)"?\s+is not enabled for server\s+"?([\w.:/-]+)"?/i.exec(text);
  if (!said) return undefined;
  const [, tool = "", named = ""] = said;
  if (named !== server) return undefined;
  if (own.has(tool)) return tool;
  // Longest first, so a prefixed name is never read as a shorter tool it ends in.
  return [...own]
    .sort((a, b) => b.length - a.length)
    .find((name) => tool.endsWith(name) && /[/_:.]$/.test(tool.slice(0, -name.length)));
}
