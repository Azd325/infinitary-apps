/**
 * The runbook scan behind the offers and the naming rule is kept
 * (INF-10016's answer, which the captain chose to fix: batch offers and
 * every child's git environment walked each runbook folder synchronously,
 * and a busy disk held a walk for 1.5 s on the core's main thread).
 * Repeated reads walk nothing; an added runbook, a replaced one and an
 * edit to a person's own are each read again.
 */
import * as fs from "node:fs";
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { openInMemoryDatabase } from "../storage/db";
import { SettingsStore } from "../storage/settingsStore";
import { Runbooks } from "./runbooks";

vi.mock("node:fs", { spy: true });

const root = join(__dirname, "../../../resources/runbooks");

/** The real naming built-in, copied under another id as an added or a person's runbook whose rule says `words`. */
function namingBookAt(dir: string, id: string, words: string): string {
  cpSync(join(root, "naming"), dir, { recursive: true });
  const path = join(dir, "runbook.json");
  const manifest = JSON.parse(readFileSync(path, "utf8"));
  writeFileSync(
    path,
    JSON.stringify({
      ...manifest,
      id,
      name: words,
      author: "You",
      version: "1.0.0",
      naming: { ...manifest.naming, message: words },
    }),
  );
  return dir;
}

/** Runbooks with the built-in naming rule off, so an added or personal one decides. */
function runbooksWith(installed: () => string[], personal: string): Runbooks {
  mkdirSync(personal, { recursive: true });
  const settings = new SettingsStore(openInMemoryDatabase());
  settings.setRunbookStates({ naming: false });
  return new Runbooks(root, settings, installed, personal);
}

function lstatsUnder(folder: string): number {
  return vi.mocked(fs.lstatSync).mock.calls.filter(([path]) => String(path).startsWith(folder))
    .length;
}

afterEach(() => {
  vi.mocked(fs.lstatSync).mockClear();
});

describe("the kept runbook scan", () => {
  it("walks the runbook folders once for repeated offers and naming reads", () => {
    const home = scratchDir("inf-runbook-reads-");
    const added = namingBookAt(join(home, "plugins", "team-names"), "team-names", "Team names");
    const books = runbooksWith(() => [added], join(home, "runbooks"));
    expect(books.naming()?.message).toBe("Team names");
    const walked = lstatsUnder(home);
    expect(walked).toBeGreaterThan(0);
    for (let read = 0; read < 5; read += 1) {
      books.offers();
      books.naming();
    }
    expect(lstatsUnder(home)).toBe(walked);
  });

  it("reads again when a runbook is added, replaced or edited by hand", async () => {
    const home = scratchDir("inf-runbook-reads-");
    const installed: string[] = [];
    const books = runbooksWith(() => installed, join(home, "runbooks"));
    expect(books.naming()).toBeNull();
    installed.push(namingBookAt(join(home, "plugins", "team-names"), "team-names", "Team names"));
    expect(books.naming()?.message).toBe("Team names");
    // An update replaces the files in the same folder; the installer asks for a reread.
    namingBookAt(join(home, "plugins", "team-names"), "team-names", "Team names two");
    expect(books.naming()?.message).toBe("Team names");
    books.reread();
    expect(books.naming()?.message).toBe("Team names two");
    // A person edits their own folder in place, and the watch hears it.
    const own = runbooksWith(() => [], join(home, "own-runbooks"));
    expect(own.naming()).toBeNull();
    namingBookAt(join(home, "own-runbooks", "my-names"), "my-names", "My names");
    expect(own.naming()).toBeNull();
    // The watch hears the edit after the disk does, which a loaded computer delays past waitFor's default second.
    await vi.waitFor(() => expect(own.naming()?.message).toBe("My names"), { timeout: 4_000 });
  });
});
