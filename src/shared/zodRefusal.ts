import { servedNumber } from "@shared/i18n/format";
import { z } from "zod";

/**
 * One translator for every zod schema refusal an agent can meet
 * (INF-9094, "A refusal carries what passes"). Turns zod issues into plain
 * sentences naming each parameter path (`parts[0].goal`), what came (length,
 * count, size or type), and what passes (the bound, the enum's values, the
 * required field, or a pattern in words with one example). Never prints JSON,
 * reports every fault rather than only the first, and folds repeated faults
 * on sibling array items into one sentence.
 */

export type ZodRefusalOptions = {
  /** The raw value passed to the schema, so the refusal can state what came. */
  input?: unknown;
  /** Parameter name prefix prepended to each issue path (e.g. "parts" or ["story"]). */
  prefix?: string | readonly PropertyKey[];
  /** Label used when an issue's full path is empty. Defaults to "the input". */
  root?: string;
};

type RawIssue = z.core.$ZodIssue & {
  origin?: string;
  maximum?: number | bigint;
  minimum?: number | bigint;
  inclusive?: boolean;
  expected?: string;
  format?: string;
  pattern?: string;
  values?: readonly unknown[];
  keys?: readonly string[];
  errors?: readonly (readonly RawIssue[])[];
};

type FlatIssue = {
  issue: RawIssue;
  /** Path relative to `options.input`, used to read what came. */
  inputPath: readonly PropertyKey[];
  /** Full parameter path including `options.prefix`. */
  fullPath: readonly PropertyKey[];
};

const KNOWN_PATTERNS: readonly { test: (source: string) => boolean; words: string }[] = [
  {
    test: (s) => s === "^[a-z0-9]+(?:-[a-z0-9]+)*$",
    words: 'lowercase letters, digits and hyphens, such as "save-row"',
  },
  {
    test: (s) => s === "^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$",
    words: 'letters, digits and hyphens, such as "INF-123"',
  },
  {
    test: (s) =>
      s === "^[A-Za-z0-9_-]+$" ||
      s === "^[a-zA-Z0-9_-]+$" ||
      /^\^\[A-Za-z0-9_-\]\{\d+,\d+\}\$$/.test(s),
    words: 'letters, digits, hyphens and underscores, such as "save_row-1"',
  },
  {
    test: (s) =>
      s === "^[0-9a-f]{40}$" ||
      s === "^[0-9a-f]{40}(?:[0-9a-f]{24})?$" ||
      s === "^[a-f0-9]{40,64}$" ||
      s === "^[0-9a-f]{40,64}$",
    words:
      'a full 40-character lowercase hex commit id, such as "a1b2c3d4e5f60718293a4b5c6d7e8f9012345678"',
  },
  {
    test: (s) => s === "^[0-9a-f]{64}$",
    words:
      'a 64-character lowercase hex SHA-256 digest, such as "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"',
  },
  {
    test: (s) => s === "^[^\\r\\n]*$" || s === "^[^\\r\\n\\u2028\\u2029]+$",
    words: 'one line with no line breaks, such as "Run the migration"',
  },
  {
    test: (s) => s === "\\S",
    words: 'non-blank text, such as "Checked locally"',
  },
  {
    test: (s) => s === "^\\d+\\.\\d+\\.\\d+(?:-[0-9A-Za-z.-]+)?$" || s === "^\\d+\\.\\d+\\.\\d+$",
    words: 'a semantic version, such as "1.4.0"',
  },
  {
    test: (s) => s === "^#[0-9a-fA-F]{6}$",
    words: 'a six-digit hex color, such as "#3b82f6"',
  },
  {
    test: (s) => s === "^[^/]+\\/.+$",
    words: 'provider/model, such as "anthropic/claude-sonnet-4-5"',
  },
  {
    test: (s) => s === "^([01]\\d|2[0-3]):[0-5]\\d$",
    words: 'a 24-hour clock time, such as "09:30"',
  },
  {
    test: (s) => s === "^[a-z0-9-]+$" || /^\^\[a-z0-9-\]\{\d+,\d+\}\$$/.test(s),
    words: 'lowercase letters, digits and hyphens, such as "my-item"',
  },
  {
    test: (s) => s === "^own-[a-z0-9-]{1,36}$",
    words: '"own-" followed by lowercase letters, digits and hyphens, such as "own-midnight"',
  },
  {
    test: (s) => s === "^[A-Za-z][A-Za-z0-9]*$",
    words: 'a letter followed by letters and digits, such as "rulesCount"',
  },
];

const MAX_ENUM_LISTED = 12;
const ENUM_HEAD = 8;

function formatCount(n: number | bigint): string {
  if (typeof n === "bigint") {
    return n >= BigInt(Number.MIN_SAFE_INTEGER) && n <= BigInt(Number.MAX_SAFE_INTEGER)
      ? servedNumber(Number(n))
      : String(n);
  }
  return servedNumber(n);
}

function plural(n: number | bigint, one: string, many: string): string {
  return n === 1 || n === 1n ? one : many;
}

/** Format a zod path in the tool's parameter names: `["parts", 0, "goal"]` -> `parts[0].goal`. */
export function formatZodPath(path: readonly PropertyKey[], root = "the input"): string {
  if (path.length === 0) return root;
  let out = "";
  for (const segment of path) {
    if (typeof segment === "number") {
      out += `[${segment}]`;
    } else {
      const key = String(segment);
      if (out.length === 0) out = key;
      else out += `.${key}`;
    }
  }
  return out;
}

function templatePathOf(path: readonly PropertyKey[], root: string): string {
  if (path.length === 0) return root;
  let out = "";
  for (const segment of path) {
    if (typeof segment === "number") {
      out += "[*]";
    } else {
      const key = String(segment);
      if (out.length === 0) out = key;
      else out += `.${key}`;
    }
  }
  return out;
}

function lookupInput(
  input: unknown,
  hasInput: boolean,
  path: readonly PropertyKey[],
): { found: true; value: unknown } | { found: false } {
  if (!hasInput) return { found: false };
  let cur: unknown = input;
  for (const segment of path) {
    if (cur === null || cur === undefined || typeof cur !== "object") return { found: false };
    if (Array.isArray(cur)) {
      if (typeof segment !== "number" || segment < 0 || segment >= cur.length)
        return { found: false };
      cur = cur[segment];
    } else {
      const key = String(segment);
      if (!Object.hasOwn(cur, key)) return { found: true, value: undefined };
      cur = (cur as Record<string, unknown>)[key];
    }
  }
  return { found: true, value: cur };
}

function typeWord(expected: string | undefined): string {
  switch (expected) {
    case "string":
      return "text";
    case "number":
      return "a number";
    case "int":
      return "a whole number";
    case "bigint":
      return "an integer";
    case "boolean":
      return "true or false";
    case "array":
      return "a list";
    case "object":
    case "record":
      return "an object";
    case "null":
      return "null";
    case "date":
      return "a date";
    default:
      return expected ? `a ${expected}` : "a valid value";
  }
}

function actualTypeWord(value: unknown): string {
  if (value === null) return "null";
  if (value === undefined) return "missing";
  if (Array.isArray(value))
    return `a list of ${formatCount(value.length)} ${plural(value.length, "item", "items")}`;
  switch (typeof value) {
    case "string":
      return value.length === 0
        ? "empty text"
        : `text (${formatCount(value.length)} ${plural(value.length, "character", "characters")})`;
    case "number":
      return Number.isFinite(value) ? `a number (${value})` : "a non-finite number";
    case "boolean":
      return `a boolean (${value})`;
    case "object":
      return "an object";
    default:
      return typeof value;
  }
}

function formatScalar(value: unknown): string {
  if (typeof value === "string") {
    const clean = value.replace(/[\r\n\t]+/g, " ").trim();
    if (clean.length === 0) return '""';
    if (clean.startsWith("{") || clean.startsWith("[")) {
      return `text (${formatCount(value.length)} ${plural(value.length, "character", "characters")})`;
    }
    const clipped = clean.length > 60 ? `${clean.slice(0, 57)}…` : clean;
    return `"${clipped}"`;
  }
  if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
    return String(value);
  }
  if (value === null) return "null";
  return actualTypeWord(value);
}

function stripRegexSlashes(pattern: string): string {
  if (pattern.startsWith("/") && pattern.lastIndexOf("/") > 0) {
    return pattern.slice(1, pattern.lastIndexOf("/"));
  }
  return pattern;
}

function patternInWords(
  pattern: string | undefined,
  format: string | undefined,
  message: string,
): string {
  // Preserve explicit domain descriptions attached to `.regex(..., "...")`.
  if (
    message &&
    !message.startsWith("Invalid string:") &&
    !message.startsWith("Invalid input") &&
    !message.startsWith("Invalid ") &&
    !looksLikeJson(message)
  ) {
    return message.replace(/\.+$/, "");
  }
  if (pattern) {
    const source = stripRegexSlashes(pattern);
    for (const known of KNOWN_PATTERNS) {
      if (known.test(source)) return known.words;
    }
    return `a string matching ${source}`;
  }
  if (format && format !== "regex") {
    switch (format) {
      case "email":
        return 'an email address, such as "name@example.com"';
      case "url":
        return 'a URL, such as "https://example.com"';
      case "uuid":
        return 'a UUID, such as "550e8400-e29b-41d4-a716-446655440000"';
      case "datetime":
        return 'an ISO timestamp, such as "2026-12-05T10:00:00Z"';
      case "date":
        return 'an ISO date, such as "2026-12-05"';
      default:
        return `a valid ${format}`;
    }
  }
  return "a valid format";
}

function looksLikeJson(text: string): boolean {
  const trimmed = text.trim();
  return (
    (trimmed.startsWith("[{") && trimmed.endsWith("}]")) ||
    (trimmed.startsWith('{"code":') && trimmed.endsWith("}"))
  );
}

function endSentence(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function capitalize(text: string): string {
  return text.length > 0 ? text.slice(0, 1).toUpperCase() + text.slice(1) : text;
}

function pathKey(path: readonly PropertyKey[]): string {
  return path.map((p) => (typeof p === "number" ? `#${p}` : `.${String(p)}`)).join("");
}

/**
 * Expand `invalid_union` issues into the closest branch's issues, or combine
 * discriminant literal mismatches into one `invalid_value` issue.
 */
function expandIssues(
  issues: readonly RawIssue[],
  inputPrefix: readonly PropertyKey[],
  fullPrefix: readonly PropertyKey[],
): FlatIssue[] {
  const out: FlatIssue[] = [];
  for (const issue of issues) {
    const localPath = issue.path ?? [];
    const inputPath = [...inputPrefix, ...localPath];
    const fullPath = [...fullPrefix, ...localPath];
    if (issue.code === "invalid_union" && Array.isArray(issue.errors) && issue.errors.length > 0) {
      const nonEmpty = issue.errors.filter((branch) => branch.length > 0);
      if (nonEmpty.length === 0) {
        out.push({ issue, inputPath, fullPath });
        continue;
      }
      // If every branch has a literal/enum mismatch at the same path (e.g. a
      // bad discriminant like `kind: "bogus"`), list all valid values at once.
      const firstLiteralPath = nonEmpty[0]?.find(
        (item) =>
          item.code === "invalid_value" && Array.isArray(item.values) && item.values.length > 0,
      )?.path;
      if (firstLiteralPath) {
        const targetKey = pathKey(firstLiteralPath);
        const allMatch = nonEmpty.every((branch) =>
          branch.some(
            (item) =>
              item.code === "invalid_value" &&
              Array.isArray(item.values) &&
              item.values.length > 0 &&
              pathKey(item.path ?? []) === targetKey,
          ),
        );
        if (allMatch) {
          const combined = new Set<unknown>();
          for (const branch of nonEmpty) {
            for (const item of branch) {
              if (
                item.code === "invalid_value" &&
                Array.isArray(item.values) &&
                pathKey(item.path ?? []) === targetKey
              ) {
                for (const v of item.values) combined.add(v);
              }
            }
          }
          const synthetic: RawIssue = {
            code: "invalid_value",
            values: [...combined],
            path: firstLiteralPath,
            message: "Invalid option",
          } as RawIssue;
          out.push({
            issue: synthetic,
            inputPath: [...inputPath, ...firstLiteralPath],
            fullPath: [...fullPath, ...firstLiteralPath],
          });
          continue;
        }
      }
      // Otherwise choose the branch that matched its literal discriminant(s),
      // breaking ties by fewest issues, and report every issue in that branch.
      const best = nonEmpty.reduce((winner, candidate) => {
        const wDisc = winner.filter(
          (i) => i.code === "invalid_value" && i.values?.length === 1,
        ).length;
        const cDisc = candidate.filter(
          (i) => i.code === "invalid_value" && i.values?.length === 1,
        ).length;
        if (cDisc !== wDisc) return cDisc < wDisc ? candidate : winner;
        return candidate.length < winner.length ? candidate : winner;
      });
      out.push(...expandIssues(best, inputPath, fullPath));
      continue;
    }
    out.push({ issue, inputPath, fullPath });
  }
  return out;
}

function faultSignature(issue: RawIssue, isMissing: boolean): string {
  switch (issue.code) {
    case "too_big":
      return `too_big:${issue.origin ?? ""}:${String(issue.maximum ?? "")}:${Boolean(issue.inclusive)}`;
    case "too_small":
      return `too_small:${issue.origin ?? ""}:${String(issue.minimum ?? "")}:${Boolean(issue.inclusive)}`;
    case "invalid_type":
      return `invalid_type:${issue.expected ?? ""}:${isMissing ? "missing" : "wrong"}`;
    case "invalid_value":
      return `invalid_value:${(issue.values ?? []).map(String).join("|")}`;
    case "invalid_format":
      return `invalid_format:${issue.format ?? ""}:${issue.pattern ?? ""}:${issue.message ?? ""}`;
    case "unrecognized_keys":
      return `unrecognized_keys:${(issue.keys ?? []).join(",")}`;
    case "custom":
      return `custom:${issue.message ?? ""}`;
    default:
      return `${issue.code}:${issue.message ?? ""}`;
  }
}

function isMissingField(issue: RawIssue, found: boolean, value: unknown): boolean {
  if (issue.code !== "invalid_type") return false;
  if (found) return value === undefined;
  return /received undefined\b/.test(issue.message ?? "");
}

function formatEnumPass(values: readonly unknown[]): string {
  if (values.length === 1) return `only ${formatScalar(values[0])} passes`;
  if (values.length <= MAX_ENUM_LISTED) {
    return `use one of: ${values.map(formatScalar).join(", ")}`;
  }
  const head = values.slice(0, ENUM_HEAD).map(formatScalar).join(", ");
  return `use one of ${formatCount(values.length)} values, starting with ${head}`;
}

function boundWord(
  issue: RawIssue,
  kind: "big" | "small",
): { limit: string; verb: string; unit: string } {
  const n = kind === "big" ? issue.maximum : issue.minimum;
  const bound = n !== undefined ? formatCount(n) : "the limit";
  const inclusive = issue.inclusive !== false;
  const origin = issue.origin;
  if (origin === "string") {
    const unit = n !== undefined ? plural(n, "character", "characters") : "characters";
    const cmp =
      kind === "big"
        ? inclusive
          ? "at most"
          : "fewer than"
        : inclusive
          ? "at least"
          : "more than";
    return { limit: `${cmp} ${bound} ${unit}`, verb: "holds", unit };
  }
  if (origin === "array" || origin === "set") {
    const unit = n !== undefined ? plural(n, "item", "items") : "items";
    const cmp =
      kind === "big"
        ? inclusive
          ? "at most"
          : "fewer than"
        : inclusive
          ? "at least"
          : "more than";
    return { limit: `${cmp} ${bound} ${unit}`, verb: "holds", unit };
  }
  const cmp =
    kind === "big" ? (inclusive ? "at most" : "less than") : inclusive ? "at least" : "more than";
  return { limit: `${cmp} ${bound}`, verb: "must be", unit: "" };
}

function measureOf(origin: string | undefined, found: boolean, value: unknown): string | undefined {
  if (!found) return undefined;
  if (origin === "string" && typeof value === "string") {
    if (value.length === 0) return "is empty";
    return `is ${formatCount(value.length)} ${plural(value.length, "character", "characters")}`;
  }
  if (origin === "array" && Array.isArray(value)) {
    return `has ${formatCount(value.length)} ${plural(value.length, "item", "items")}`;
  }
  if (origin === "set" && value instanceof Set) {
    return `has ${formatCount(value.size)} ${plural(value.size, "item", "items")}`;
  }
  if (
    (origin === "number" || origin === "int" || origin === "bigint") &&
    (typeof value === "number" || typeof value === "bigint")
  ) {
    return `is ${formatCount(value)}`;
  }
  return undefined;
}

function shortMeasureOf(
  origin: string | undefined,
  found: boolean,
  value: unknown,
): string | undefined {
  if (!found) return undefined;
  if (origin === "string" && typeof value === "string") {
    return value.length === 0 ? "empty" : `${formatCount(value.length)} chars`;
  }
  if (origin === "array" && Array.isArray(value)) {
    return `${formatCount(value.length)} ${plural(value.length, "item", "items")}`;
  }
  if (origin === "set" && value instanceof Set) {
    return `${formatCount(value.size)} ${plural(value.size, "item", "items")}`;
  }
  if (
    (origin === "number" || origin === "int" || origin === "bigint") &&
    (typeof value === "number" || typeof value === "bigint")
  ) {
    return formatCount(value);
  }
  return undefined;
}

function customMessageOf(issue: RawIssue): string | undefined {
  const msg = (issue.message ?? "").trim();
  if (!msg || looksLikeJson(msg)) return undefined;
  if (
    msg.startsWith("Invalid input") ||
    msg.startsWith("Invalid option") ||
    msg.startsWith("Invalid string:") ||
    msg.startsWith("Too big:") ||
    msg.startsWith("Too small:") ||
    msg.startsWith("Unrecognized key")
  ) {
    return undefined;
  }
  return msg;
}

function formatSingle(entry: FlatIssue, input: unknown, hasInput: boolean, root: string): string {
  const { issue, inputPath, fullPath } = entry;
  const where = formatZodPath(fullPath, root);
  const looked = lookupInput(input, hasInput, inputPath);
  const found = looked.found;
  const value = looked.found ? looked.value : undefined;

  if (issue.code !== "custom" && issue.code !== "invalid_format") {
    const custom = customMessageOf(issue);
    if (custom) {
      if (fullPath.length === 0 || custom.startsWith(where) || custom.startsWith(`"${where}"`)) {
        return endSentence(custom);
      }
      return endSentence(`${where}: ${custom}`);
    }
  }

  switch (issue.code) {
    case "too_big": {
      const { limit } = boundWord(issue, "big");
      const came = measureOf(issue.origin, found, value);
      if (came) return endSentence(`${where} ${came}, and ${limit} pass`);
      return endSentence(`${where} is too large; ${limit} pass`);
    }
    case "too_small": {
      const { limit } = boundWord(issue, "small");
      const came = measureOf(issue.origin, found, value);
      if (
        issue.origin === "string" &&
        issue.minimum === 1 &&
        issue.inclusive !== false &&
        found &&
        typeof value === "string"
      ) {
        if (value.length === 0)
          return endSentence(`${where} is empty, and it needs non-empty text`);
        if (value.trim().length === 0)
          return endSentence(`${where} is blank, and it needs non-empty text`);
      }
      if (came) return endSentence(`${where} ${came}, and ${limit} pass`);
      return endSentence(`${where} is too small; ${limit} pass`);
    }
    case "invalid_type": {
      if (isMissingField(issue, found, value)) {
        return endSentence(`${where} is required (${typeWord(issue.expected)})`);
      }
      if (issue.expected === "int" && found && typeof value === "number") {
        return endSentence(`${where} is ${value}, and a whole number passes`);
      }
      if (found) {
        return endSentence(
          `${where} is ${actualTypeWord(value)}, and ${typeWord(issue.expected)} passes`,
        );
      }
      return endSentence(`${where} must be ${typeWord(issue.expected)}`);
    }
    case "invalid_value": {
      const values = issue.values ?? [];
      const pass = values.length > 0 ? formatEnumPass(values) : "provide a valid value";
      if (found && value !== undefined) {
        return endSentence(`${where} is ${formatScalar(value)}; ${pass}`);
      }
      if (found && value === undefined) {
        return endSentence(`${where} is required; ${pass}`);
      }
      return endSentence(`${where} is not valid; ${pass}`);
    }
    case "invalid_format": {
      const expected = patternInWords(issue.pattern, issue.format, issue.message ?? "");
      if (found && value !== undefined) {
        return endSentence(`${where} is ${formatScalar(value)}, and it must be ${expected}`);
      }
      return endSentence(`${where} must be ${expected}`);
    }
    case "unrecognized_keys": {
      const keys = issue.keys ?? [];
      const label = fullPath.length === 0 ? capitalize(root) : where;
      const word = keys.length === 1 ? "unrecognized field" : "unrecognized fields";
      return endSentence(
        `${label} has ${word} ${keys.join(", ")}; remove ${keys.length === 1 ? "it" : "them"}`,
      );
    }
    case "custom": {
      const raw = (issue.message ?? "").trim();
      const msg = !raw || looksLikeJson(raw) ? "failed validation" : raw;
      if (fullPath.length === 0) return endSentence(msg);
      if (msg.startsWith(where)) return endSentence(msg);
      return endSentence(`${where}: ${msg}`);
    }
    default: {
      const raw = (issue.message ?? "").replace(/^Invalid input:\s*/i, "").trim();
      const msg = !raw || looksLikeJson(raw) ? "is not valid" : raw;
      return endSentence(`${where}: ${msg}`);
    }
  }
}

function joinList(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function formatFoldedGroup(
  group: readonly FlatIssue[],
  input: unknown,
  hasInput: boolean,
  root: string,
): string {
  const first = group[0];
  if (!first) return "";
  if (group.length === 1) return formatSingle(first, input, hasInput, root);
  const issue = first.issue;
  const tpl = templatePathOf(first.fullPath, root);

  const labelItems = (): string => {
    if (group.length <= 3) {
      return joinList(
        group.map((entry) => {
          const p = formatZodPath(entry.fullPath, root);
          const looked = lookupInput(input, hasInput, entry.inputPath);
          const m =
            issue.code === "too_big" || issue.code === "too_small"
              ? shortMeasureOf(issue.origin, looked.found, looked.found ? looked.value : undefined)
              : undefined;
          return m ? `${p} (${m})` : p;
        }),
      );
    }
    const sample = group.slice(0, 2).map((entry) => formatZodPath(entry.fullPath, root));
    return `${formatCount(group.length)} items at ${tpl} (${sample.join(", ")} and ${formatCount(group.length - 2)} more)`;
  };

  const subject = labelItems();
  const lookedFirst = lookupInput(input, hasInput, first.inputPath);
  const missing = isMissingField(
    issue,
    lookedFirst.found,
    lookedFirst.found ? lookedFirst.value : undefined,
  );

  switch (issue.code) {
    case "too_big": {
      const { limit } = boundWord(issue, "big");
      return endSentence(`${subject} exceed the limit; ${limit} pass`);
    }
    case "too_small": {
      const { limit } = boundWord(issue, "small");
      if (issue.origin === "string" && issue.minimum === 1 && issue.inclusive !== false) {
        return endSentence(`${subject} are empty, and each needs non-empty text`);
      }
      return endSentence(`${subject} are below the limit; ${limit} pass`);
    }
    case "invalid_type": {
      if (missing) return endSentence(`${subject} are required (${typeWord(issue.expected)})`);
      return endSentence(`${subject} have the wrong type; ${typeWord(issue.expected)} passes`);
    }
    case "invalid_value": {
      const values = issue.values ?? [];
      const pass = values.length > 0 ? formatEnumPass(values) : "provide a valid value";
      return endSentence(`${subject} are not valid; ${pass}`);
    }
    case "invalid_format": {
      const expected = patternInWords(issue.pattern, issue.format, issue.message ?? "");
      return endSentence(`${subject} do not match the expected format; each must be ${expected}`);
    }
    case "unrecognized_keys": {
      const keys = issue.keys ?? [];
      const word = keys.length === 1 ? "unrecognized field" : "unrecognized fields";
      return endSentence(
        `${subject} have ${word} ${keys.join(", ")}; remove ${keys.length === 1 ? "it" : "them"}`,
      );
    }
    case "custom": {
      const raw = (issue.message ?? "").trim();
      const msg = !raw || looksLikeJson(raw) ? "failed validation" : raw;
      return endSentence(`${subject}: ${msg}`);
    }
    default: {
      const raw = (issue.message ?? "").replace(/^Invalid input:\s*/i, "").trim();
      const msg = !raw || looksLikeJson(raw) ? "are not valid" : raw;
      return endSentence(`${subject}: ${msg}`);
    }
  }
}

/**
 * Translate a `z.ZodError` or list of zod issues into plain sentences naming
 * each fault's parameter path, what came, and what passes.
 */
export function zodRefusal(
  error: z.ZodError | readonly z.core.$ZodIssue[],
  options: ZodRefusalOptions = {},
): string {
  const issues: readonly RawIssue[] =
    error instanceof z.ZodError
      ? (error.issues as readonly RawIssue[])
      : (error as readonly RawIssue[]);
  const root = options.root ?? "the input";
  if (issues.length === 0) return endSentence(`${capitalize(root)} did not pass validation`);

  const hasInput = Object.hasOwn(options, "input");
  const fullPrefix: readonly PropertyKey[] =
    options.prefix === undefined
      ? []
      : typeof options.prefix === "string"
        ? [options.prefix]
        : options.prefix;

  const flat = expandIssues(issues, [], fullPrefix);
  const seen = new Set<string>();
  const unique: FlatIssue[] = [];
  for (const entry of flat) {
    const looked = lookupInput(options.input, hasInput, entry.inputPath);
    const missing = isMissingField(
      entry.issue,
      looked.found,
      looked.found ? looked.value : undefined,
    );
    const sig = faultSignature(entry.issue, missing);
    const dedupeKey = `${pathKey(entry.fullPath)}::${sig}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    unique.push(entry);
  }

  // Group repeated faults on sibling array items (paths containing a numeric index).
  const groups: FlatIssue[][] = [];
  const groupIndex = new Map<string, number>();
  for (const entry of unique) {
    const hasIndex = entry.fullPath.some((segment) => typeof segment === "number");
    if (!hasIndex) {
      groups.push([entry]);
      continue;
    }
    const looked = lookupInput(options.input, hasInput, entry.inputPath);
    const missing = isMissingField(
      entry.issue,
      looked.found,
      looked.found ? looked.value : undefined,
    );
    const key = `${templatePathOf(entry.fullPath, root)}::${faultSignature(entry.issue, missing)}`;
    const existing = groupIndex.get(key);
    const bucket = existing !== undefined ? groups[existing] : undefined;
    if (bucket) {
      bucket.push(entry);
    } else {
      groupIndex.set(key, groups.length);
      groups.push([entry]);
    }
  }

  return groups
    .map((group) => formatFoldedGroup(group, options.input, hasInput, root))
    .filter(Boolean)
    .join(" ");
}

/**
 * Parse `input` with `schema`, throwing a plain-English refusal from
 * `zodRefusal` instead of a raw `ZodError` when validation fails.
 */
export function parseWithZodRefusal<T>(
  schema: z.ZodType<T>,
  input: unknown,
  options?: Omit<ZodRefusalOptions, "input"> & { lead?: string },
): T {
  const parsed = schema.safeParse(input);
  if (parsed.success) return parsed.data;
  const text = zodRefusal(parsed.error, { ...options, input });
  throw new Error(options?.lead ? `${options.lead}: ${text}` : text);
}
