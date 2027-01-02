import type { PanelRuntimeIdentity } from "./panelStops";

/**
 * When a panel of the person's own starts again by itself
 * (docs/personal-panels.md, "Starting again by itself"): the waits, the
 * count of automatic starts and their timers, kept in memory for this
 * launch. `PanelRuntimes` owns the one instance.
 */

/** How long each automatic start waits after the end, by how many came before it in the window. */
export const PANEL_RESTART_WAITS_MS: readonly number[] = [5_000, 15_000, 60_000];
/** Automatic starts older than this no longer count. */
export const PANEL_RESTART_WINDOW_MS = 24 * 60 * 60_000;

type PanelKey = Omit<PanelRuntimeIdentity, "version">;

type Clock = {
  /** Monotonic milliseconds. */
  now: () => number;
  setTimeout: (fn: () => void, ms: number) => unknown;
  clearTimeout: (handle: unknown) => void;
};

export class PanelRestarts {
  /** When each panel was started by itself, on the clock, oldest first. */
  private readonly starts = new Map<string, number[]>();
  private readonly waits = new Map<string, unknown>();

  constructor(
    private readonly clock: Clock,
    private readonly waitsMs: readonly number[],
    private readonly start: (panel: PanelKey) => void,
  ) {}

  /** Plans the panel's next start by itself; false when it has had them all, and it stays stopped. */
  plan(panel: PanelKey): boolean {
    const key = keyOf(panel);
    const wait = this.waitsMs[this.recent(key).length];
    if (wait === undefined) return false;
    this.endWait(key);
    this.waits.set(
      key,
      this.clock.setTimeout(() => {
        this.waits.delete(key);
        this.starts.set(key, [...this.recent(key), this.clock.now()]);
        this.start(panel);
      }, wait),
    );
    return true;
  }

  waiting(panel: PanelKey): boolean {
    return this.waits.has(keyOf(panel));
  }

  /** Retry, or the panel's removal: no wait, and a count from nothing. */
  forget(panel: PanelKey): void {
    const key = keyOf(panel);
    this.endWait(key);
    this.starts.delete(key);
  }

  /** The panels switch went off, or the app is quitting: no wait goes on; the counts stay. */
  endWaits(): void {
    for (const key of [...this.waits.keys()]) this.endWait(key);
  }

  private endWait(key: string): void {
    if (!this.waits.has(key)) return;
    this.clock.clearTimeout(this.waits.get(key));
    this.waits.delete(key);
  }

  private recent(key: string): number[] {
    const since = this.clock.now() - PANEL_RESTART_WINDOW_MS;
    return (this.starts.get(key) ?? []).filter((at) => at > since);
  }
}

function keyOf(panel: PanelKey): string {
  return `${panel.source}:${panel.runtime}:${panel.id}`;
}
