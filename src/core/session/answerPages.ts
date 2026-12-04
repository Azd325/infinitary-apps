import { randomBytes } from "node:crypto";
import { Type } from "typebox";
import { type BoundTool, boundTool, type ToolOutput } from "./tools";

/**
 * The first mate's tool answers, paged inside what its model client takes
 * whole (`ControlProfile.toolAnswerWhole`). A client that cuts a longer
 * answer on its own - Antigravity's program keeps only its two ends, and
 * the first mate has no file tool to open the whole one the program saves
 * (docs/antigravity-client.md, "The first mate's seat") - would otherwise
 * hand the first mate part of an answer without saying so (INF-8950,
 * finding 1). A longer answer arrives as its first page, which names how
 * the rest is read; the rest is read from the answer the host keeps, never
 * by running the tool again, so a page never repeats a tool's effect and
 * every page comes from the same answer.
 */

export const READ_MORE_TOOL_NAME = "read_more";

/**
 * How many paged answers a seat's tools keep for `read_more`: the newest,
 * so a first mate reading several long answers in one turn can finish each,
 * while a conversation of thousands of calls holds a bounded few.
 */
const KEPT_ANSWERS = 16;

// i18n-exempt: served to the first mate, a model, never shown
const FIRST_PAGE_NOTE =
  "This answer does not fit one read. Read the rest with read_more before acting; nextOffset continues.";

function pageLine(answer: string, offset: number, next: number | null, length: number): string {
  // i18n-exempt: served to the first mate, a model, never shown
  return `answer ${answer}, offset ${offset}, nextOffset ${next ?? "none"}, length ${length}\n`;
}

const PAGE_LINE = /^answer ([0-9a-f]+), offset (\d+), nextOffset (\d+|none), length (\d+)\n/m;

export type AnswerPage = {
  answer: string;
  offset: number;
  nextOffset: number | null;
  length: number;
  text: string;
};

/** A page as its reader sees it: the page line and the characters it carries. */
export function parseAnswerPage(page: string): AnswerPage | undefined {
  const match = PAGE_LINE.exec(page);
  if (!match) return undefined;
  const [line, answer = "", offset, next, length] = match;
  return {
    answer,
    offset: Number(offset),
    nextOffset: next === "none" ? null : Number(next),
    length: Number(length),
    text: page.slice(match.index + line.length),
  };
}

function fits(text: string, whole: number): boolean {
  // A client may count either: Antigravity's cut is in bytes, Claude's in characters.
  return text.length <= whole && Buffer.byteLength(text) <= whole;
}

/**
 * One page of `text` from a 1-based character offset, as long as fits in
 * `whole` with its heading. It ends after a line break when one falls in
 * its second half, and never between the two halves of a surrogate pair,
 * so no character is split across pages.
 */
export function answerPage(
  answer: string,
  text: string,
  offset: number,
  whole: number,
  heading = "",
): string {
  const start = offset - 1;
  const head = (next: number | null) => heading + pageLine(answer, offset, next, text.length);
  let low = start;
  let high = text.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const next = mid < text.length ? mid + 1 : null;
    if (fits(head(next) + text.slice(start, mid), whole)) low = mid;
    else high = mid - 1;
  }
  let end = low;
  if (end < text.length) {
    const code = text.charCodeAt(end - 1);
    if (end - 1 > start && code >= 0xd800 && code <= 0xdbff) end -= 1;
    const lineEnd = text.lastIndexOf("\n", end - 1) + 1;
    if (lineEnd > start + (end - start) / 2) end = lineEnd;
  }
  if (end <= start && start < text.length) {
    // i18n-exempt: served to the first mate, a model, never shown
    throw new Error("A tool answer's page line does not fit the client's whole answer");
  }
  return head(end < text.length ? end + 1 : null) + text.slice(start, end);
}

/**
 * The seat's tools with each answer longer than `whole` served as its first
 * page, and `read_more`, which reads the next page of a kept answer.
 * `whole` undefined: the client takes any answer whole, and only
 * `read_more` is added, so every client offers the same tools. A page's
 * pictures and Pi's record ride the first page.
 */
export function pageToolAnswers<const T extends readonly BoundTool[]>(
  tools: T,
  whole: number | undefined,
) {
  const kept = new Map<string, string>();
  const keep = (text: string): string => {
    const answer = randomBytes(4).toString("hex");
    kept.set(answer, text);
    const oldest = kept.keys().next().value;
    if (kept.size > KEPT_ANSWERS && oldest !== undefined) kept.delete(oldest);
    return answer;
  };
  const paged = tools.map((tool) =>
    whole === undefined
      ? tool
      : {
          ...tool,
          run: async (params: unknown, signal?: AbortSignal): Promise<ToolOutput> => {
            const output = await tool.run(params, signal);
            if (fits(output.text, whole)) return output;
            const text = answerPage(
              keep(output.text),
              output.text,
              1,
              whole,
              `${FIRST_PAGE_NOTE}\n`,
            );
            return { ...output, text };
          },
        },
  ) as unknown as { [K in keyof T]: T[K] };
  const readMore = boundTool({
    name: READ_MORE_TOOL_NAME,
    // i18n-exempt: Pi's label for its own transcript, never shown in the app
    label: "Read more",
    // i18n-exempt: served to the first mate, a model, never shown
    description:
      "Read on in a tool answer that did not fit one read: answer and offset come from its page line; nextOffset continues.",
    parameters: Type.Object({
      answer: Type.String(),
      offset: Type.Integer({ minimum: 1 }),
    }),
    run: async ({ answer, offset }) => {
      const text = kept.get(answer);
      if (text === undefined) {
        return {
          // i18n-exempt: served to the first mate, a model, never shown
          text: `No kept answer ${answer}: only this conversation's newest long answers are kept. Call its tool again.`,
        };
      }
      if (offset > text.length) {
        // i18n-exempt: served to the first mate, a model, never shown
        return { text: `offset ${offset} is past answer ${answer} (length ${text.length}).` };
      }
      return { text: answerPage(answer, text, offset, whole ?? Number.POSITIVE_INFINITY) };
    },
  });
  return [...paged, readMore] as const;
}
