import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import type { DueSpan } from "../storage/outsideDataScrub";
import { draftSliceOwner } from "./draftSlices";
import type { PersonalStore } from "./personalStore";

/**
 * Words from outside in a panel's store (docs/integrations.md, "Panels";
 * docs/task-retention.md, "Words from outside"). A kind that keeps its
 * words for a while (`IntegrationBinding.kept`, Google's 30 days) holds a
 * panel to the same days: once a panel has read words of that kind, every
 * key of its store not rewritten within those days goes, and the captain's
 * delete of words from outside empties its store. The app cannot tell which
 * of a panel's keys hold those words, so it judges by when each was written.
 *
 * One file, `userData/integrations/panel-reads.json`, 0600, written whole:
 * each panel key (`source:id`) and, per kind's label, when it last read. It
 * goes aside with the record it is part of, whose stores no app opens, so the
 * pass over what a move set aside reads it there (`setAsidePanelEntryDue`).
 */

export const PANEL_READS_FILE = "panel-reads.json";

const fileSchema = z.record(z.string(), z.record(z.string(), z.number()));

/** Whether a store entry written at `updatedAt` goes, its panel having read these kinds: the shortest-kept of them decides. */
function entryDue(labels: readonly string[], updatedAt: number, due: DueSpan): boolean {
  return labels.some((label) => due(label, updatedAt));
}

/**
 * Which entries of the panels' stores in a record set aside are due, by
 * `saved`, the text of its own `PANEL_READS_FILE`. A draft's store goes by
 * its panel's reads, which it shares: the app's next start would have
 * cleared it, and none comes here.
 */
export function setAsidePanelEntryDue(
  saved: string,
  due: DueSpan,
): (slice: string, updatedAt: number) => boolean {
  const read = new Map<string, string[]>();
  for (const [panel, labels] of Object.entries(fileSchema.parse(JSON.parse(saved)))) {
    const slice = sliceOf(panel);
    read.set(slice, [...(read.get(slice) ?? []), ...Object.keys(labels)]);
  }
  return (slice, updatedAt) =>
    entryDue(read.get(draftSliceOwner(slice) ?? slice) ?? [], updatedAt, due);
}

export class PanelOutsideData {
  private reads: Record<string, Record<string, number>>;

  constructor(
    private readonly root: string,
    private readonly store: Pick<PersonalStore, "list" | "delete" | "clearExtension">,
  ) {
    this.reads = this.read();
  }

  /** A panel received fenced words of this kind's label. */
  noted(panel: string, label: string, at: number): void {
    const labels = this.reads[panel] ?? {};
    if ((labels[label] ?? 0) >= at) return;
    this.reads[panel] = { ...labels, [label]: at };
    this.write();
  }

  /**
   * Each panel that read a kind: the keys of its store last written before
   * that kind's cutoff go.
   */
  sweep(cutoffs: ReadonlyMap<string, number>): number {
    const due: DueSpan = (label, at) => at < (cutoffs.get(label) ?? Number.NEGATIVE_INFINITY);
    let removed = 0;
    for (const [panel, read] of Object.entries(this.reads)) {
      const labels = Object.keys(read);
      if (!labels.some((label) => cutoffs.has(label))) continue;
      const slice = sliceOf(panel);
      for (const entry of this.store.list(slice)) {
        if (!entryDue(labels, entry.updatedAt, due)) continue;
        this.store.delete(slice, entry.key);
        removed += 1;
      }
    }
    return removed;
  }

  /** The captain's delete: every panel that read a kept kind has its store emptied. */
  deleteAll(): number {
    const panels = Object.keys(this.reads);
    for (const panel of panels) this.store.clearExtension(sliceOf(panel));
    this.reads = {};
    this.write();
    return panels.length;
  }

  /** The panels that read a kept kind, for a test or a reader that digs. */
  panels(): string[] {
    return Object.keys(this.reads);
  }

  private read(): Record<string, Record<string, number>> {
    try {
      return fileSchema.parse(JSON.parse(readFileSync(join(this.root, PANEL_READS_FILE), "utf8")));
    } catch {
      return {};
    }
  }

  private write(): void {
    mkdirSync(this.root, { recursive: true, mode: 0o700 });
    const file = join(this.root, PANEL_READS_FILE);
    const temp = `${file}.${process.pid}.tmp`;
    writeFileSync(temp, `${JSON.stringify(this.reads)}\n`, { mode: 0o600 });
    renameSync(temp, file);
  }
}

function sliceOf(panel: string): string {
  return panel.slice(panel.indexOf(":") + 1);
}
