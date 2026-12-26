/**
 * The Outside intake rule's prompt, as Settings, Automation keeps it (docs/outside-intake.md,
 * "The rule"). The page quotes the prompt once, and its last line, `Rule text <hash>`, names a
 * hash of every line above it, so the list step can tell from the hash the first mate copies into
 * its brief whether the saved prompt is the one `main` holds. The brief also names the
 * maintainer's intake directions, checked against the page's table of them.
 */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const PAGE = new URL("../../docs/outside-intake.md", import.meta.url);
const FIRST_LINE = "Outside intake round.";
const HASH_LINE = /^Rule text ([0-9a-f]{12})$/;

/** The quoted prompt as its lines, the hash line included. */
export function quotedPrompt(page) {
  const lines = page.split("\n");
  const start = lines.indexOf(`> ${FIRST_LINE}`);
  if (start < 0) throw new Error(`docs/outside-intake.md quotes no prompt starting "${FIRST_LINE}"`);
  const end = lines.findIndex((line, i) => i > start && !line.startsWith(">"));
  return lines.slice(start, end < 0 ? undefined : end).map((line) => line.replace(/^> ?/, ""));
}

/** The hash of the prompt's lines above its hash line. */
export function ruleHash(lines) {
  return createHash("sha256").update(lines.join("\n")).digest("hex").slice(0, 12);
}

/** What the page quotes, the hash it names and the hash its words have. */
export function ruleText(page) {
  const lines = quotedPrompt(page);
  const named = lines.at(-1)?.match(HASH_LINE)?.[1] ?? null;
  const words = named ? lines.slice(0, -1) : lines;
  return { text: lines.join("\n"), named, hash: ruleHash(words) };
}

/** The page's table of the maintainer's intake directions: each one's id and the revision it holds. */
export function pageDirections(page) {
  return new Map([...page.matchAll(/^\| `(d:[\w-]+)` \| (\d+) \|/gm)].map((row) => [row[1], Number(row[2])]));
}

/**
 * Why the directions a list brief carries, "d:ID REVISION" with commas between them or "none",
 * are not all held by the page; empty when they are.
 */
export function directionMismatches(page, carried) {
  const held = pageDirections(page);
  const value = carried.trim().replace(/\.$/, "");
  if (value === "none") return [];
  const unread = `Direction mismatch: cannot read "${value}" as "d:ID REVISION" entries with commas between them, or none.`;
  const out = [];
  for (const entry of value.split(",")) {
    const read = entry.trim().match(/^(d:[\w-]+) (\d+)$/);
    if (!read) return [unread];
    const [, id, revision] = read;
    if (!held.has(id)) out.push(`Direction mismatch: the page does not list ${id} (revision ${revision}).`);
    else if (Number(revision) > held.get(id)) out.push(`Direction mismatch: ${id} is at revision ${revision}, and the page holds ${held.get(id)}.`);
  }
  return out;
}

function main() {
  const { values } = parseArgs({
    options: {
      check: { type: "boolean", default: false },
      saved: { type: "string" },
      directions: { type: "string" },
      page: { type: "string" },
    },
  });
  const page = readFileSync(values.page ?? PAGE, "utf8");
  const { text, named, hash } = ruleText(page);
  if (!values.check) {
    if (named !== hash) {
      console.error(`The page's prompt ends with Rule text ${named ?? "(none)"}, but its words hash to ${hash}: fix the page first.`);
      process.exit(1);
    }
    console.log(text);
    return;
  }
  if (named !== hash) {
    console.log(`Page mismatch: the quoted prompt ends with Rule text ${named ?? "(none)"}, but its words hash to ${hash}.`);
    process.exit(1);
  }
  const mismatches = values.directions === undefined ? [] : directionMismatches(page, values.directions);
  if (values.saved !== undefined) {
    const saved = values.saved.trim().replace(/^Rule text /, "");
    if (saved !== hash) {
      mismatches.unshift(
        `Saved rule mismatch: the saved prompt names Rule text ${saved || "(none)"}, and main's is ${hash}. Save the text node scripts/intake/rule-text.mjs prints as the Outside intake rule's prompt.`,
      );
    }
  }
  if (mismatches.length) {
    console.log(mismatches.join("\n"));
    process.exit(1);
  }
  console.log(`Rule text ${hash} matches${values.saved !== undefined ? " the saved prompt" : " the page"}.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
