import {
  assembleTasksReads,
  parseTasksFieldPage,
  parseTasksQueryText,
} from "../../src/core/pi/taskTools";
import type { TaskQueryRow } from "../../src/core/tasks/taskQuery";

/**
 * INF-416 piece K and INF-8684 fix 3: a by-key read with no field over 1,000
 * characters that fits is indented JSON. Any other is an overview naming the
 * fields still to read; those field reads are separate reads.
 * The retired $ref / $text format is refused.
 */
export function readTaskQueryText(text: string): TaskQueryRow[] {
  return parseTasksQueryText(text).rows;
}

/** The index read plus every field page, as the complete rows. */
export function readPagedTaskQuery(reads: string[]): TaskQueryRow[] {
  return assembleTasksReads(reads);
}

export async function pageTaskField(
  run: (args: { key: string; field: string; offset: number }) => Promise<{ text: string }>,
  key: string,
  field: string,
): Promise<string[]> {
  const pages: string[] = [];
  let offset = 1;
  while (true) {
    const page = await run({ key, field, offset });
    pages.push(page.text);
    const parsed = parseTasksFieldPage(page.text);
    if (!parsed?.nextOffset) return pages;
    offset = parsed.nextOffset;
  }
}
