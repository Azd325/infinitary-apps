import { type FindSpan, findMatches } from "@shared/cardFind";
import type { IBufferLine, Terminal } from "@xterm/xterm";

/** One match in a terminal's kept lines, in the cells `Terminal.select` takes. */
export type TerminalMatch = { row: number; column: number; cells: number };

/** Every place the words stand in the kept lines, oldest first; a line the screen wrapped is one line. */
export function findInTerminal(
  { buffer, cols }: Pick<Terminal, "buffer" | "cols">,
  words: string,
): TerminalMatch[] {
  const matches: TerminalMatch[] = [];
  const { active } = buffer;
  for (let row = 0; row < active.length; ) {
    const lines: IBufferLine[] = [];
    for (let at = row; at < active.length; at++) {
      const line = active.getLine(at);
      if (!line || (lines.length > 0 && !line.isWrapped)) break;
      lines.push(line);
    }
    const text = lines.map((line) => line.translateToString()).join("");
    const found = findMatches(text, words);
    if (found.length > 0) {
      const cells = cellsOf(lines, cols);
      for (const span of found) matches.push(matchAt(span, cells, row, cols));
    }
    row += Math.max(1, lines.length);
  }
  return matches;
}

/** The cell each character of the joined lines stands in, and the one after the last. */
function cellsOf(lines: readonly IBufferLine[], cols: number): number[] {
  const cells: number[] = [];
  for (const [index, line] of lines.entries())
    for (let column = 0; column < line.length; column++) {
      const cell = line.getCell(column);
      if (!cell || cell.getWidth() === 0) continue;
      for (let unit = 0; unit < (cell.getChars().length || 1); unit++)
        cells.push(index * cols + column);
    }
  cells.push(lines.length * cols);
  return cells;
}

function matchAt({ start, end }: FindSpan, cells: number[], row: number, cols: number) {
  const first = cells[start] ?? 0;
  const after = cells[end] ?? first + 1;
  return { row: row + Math.floor(first / cols), column: first % cols, cells: after - first };
}
