import {
  copyFileSync,
  cpSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { GOOGLE_DATA_KEPT } from "@shared/integrations";
import { fencedAnswer, GOOGLE_DATA_FENCE } from "@shared/outsideData";
import { outsideDataDeletedNote } from "@shared/savedOutsideData";
import { X_CONTENT, X_DATA_FENCE } from "@shared/x";
import Database from "better-sqlite3";
import { beforeAll, describe, expect, it } from "vitest";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import type { OutsideDue } from "../integrations";
import { draftSlice } from "../personal/draftSlices";
import { PanelOutsideData } from "../personal/panelOutsideData";
import { PersonalStore } from "../personal/personalStore";
import { openDatabase } from "../storage/db";
import { encodeWake, FIRSTMATE_RECIPIENT } from "../storage/inboxStore";
import { setAsideWordsOnWork } from "./outsideWordsSetAside";
import { homeSetAsideWords } from "./outsideWordsSetAsideHome";

/**
 * INF-18477: "Google or X content past its days, or deleted by the person,
 * also goes from the saved data of panels in a first mate's record that a
 * move or join set aside under moved-away." The record is made up, written
 * by the app's own stores over real files.
 */

const DAY = 24 * 60 * 60 * 1000;
const OLDER_AT = Date.UTC(2026, 8, 20, 16, 5);
const LATER_AT = OLDER_AT + 10 * DAY;
const WRITTEN = { older: OLDER_AT, later: LATER_AT };
const WORDS = "The invoice for the October shoot is attached.";

/** What each panel read, by its key in the app's own record of it; two panels can share one store. */
const READS: Record<string, readonly string[]> = {
  "yours:mail": [GOOGLE_DATA_FENCE],
  "yours:posts": [X_DATA_FENCE],
  "yours:morning": [GOOGLE_DATA_FENCE, X_DATA_FENCE],
  "yours:shared": [GOOGLE_DATA_FENCE],
  "installed:shared": [X_DATA_FENCE],
  "project:repo:studio": [GOOGLE_DATA_FENCE],
  "yours:notes": ["a-kind-no-longer-kept"],
};
/** Each panel's store and what it may hold; the clock read nothing from outside. */
const STORES = {
  mail: { google: true, x: false },
  posts: { google: false, x: true },
  morning: { google: true, x: true },
  shared: { google: true, x: true },
  "repo:studio": { google: true, x: false },
  notes: { google: false, x: false },
  clock: { google: false, x: false },
};

const saved = (slice: string, when: string) => `${slice} kept its ${when} answer`;

/** The record a first mate left: each panel's store with an older and a later entry, and a draft of each. */
function leaveRecord(aside: string): void {
  const db = openDatabase(aside);
  let now = OLDER_AT;
  const store = new PersonalStore(db, () => now);
  for (const slice of Object.keys(STORES)) {
    for (const [when, at] of Object.entries(WRITTEN)) {
      now = at;
      store.set(slice, `integrations:${when}`, { subject: saved(slice, when) });
    }
    store.copySlice(slice, draftSlice(slice));
  }
  db.prepare("INSERT INTO inbox (recipient, payload, created_at) VALUES (?, ?, ?)").run(
    FIRSTMATE_RECIPIENT,
    encodeWake(
      fencedAnswer(WORDS, { label: GOOGLE_DATA_FENCE, value: "0123456789abcdef", at: LATER_AT }),
    ),
    LATER_AT,
  );
  const reads = new PanelOutsideData(join(aside, "integrations"), store);
  for (const [panel, labels] of Object.entries(READS))
    for (const label of labels) reads.noted(panel, label, LATER_AT);
  db.close();
}

/** Made once and copied into each case: making a database takes over a second. */
let record: string;
beforeAll(() => {
  record = scratchDir("infinitary-set-aside-record-");
  leaveRecord(record);
});

function computer(place = "move-1") {
  const root = scratchDir("infinitary-set-aside-panels-");
  const homeData = join(root, "userData");
  const aside = join(homeData, "moved-away", place);
  cpSync(record, aside, { recursive: true });
  return { homeData, aside, terminalFolder: () => join(root, ".claude") };
}
type Computer = ReturnType<typeof computer>;

/** The pass as each kind of computer runs it: the first mate's own, and one that runs work. */
const RUNS = {
  "the first mate's computer": async ({ homeData, terminalFolder }: Computer, due: OutsideDue) => [
    ...(await homeSetAsideWords(
      homeData,
      { inReach: () => false, version: () => undefined, ask: async () => ({ tasks: [] }) },
      { list: () => [] },
      () => LATER_AT,
      { terminalFolder, currentSession: () => null },
      () => undefined,
    ).delete(due)),
  ],
  "a computer that runs work": async (
    { homeData, terminalFolder }: Computer,
    due: OutsideDue,
  ): Promise<string[]> =>
    (await setAsideWordsOnWork(join(homeData, "work"), () => {}, { terminalFolder })([due])).tasks,
};

/** Everything of a kind up to its moment is due: past its days, or deleted by the person then. */
const due = (google: number, x: number): OutsideDue => ({
  kinds: [
    {
      label: GOOGLE_DATA_FENCE,
      until: google,
      note: outsideDataDeletedNote(GOOGLE_DATA_KEPT.what),
    },
    { label: X_DATA_FENCE, until: x, note: outsideDataDeletedNote(X_CONTENT) },
  ],
  legacy: [],
});
const NOTHING = OLDER_AT - DAY;
const ALL = LATER_AT + DAY;
/** A kind's moment, and the entries it makes due. */
const MOMENTS = {
  nothing: { until: NOTHING, takes: [] },
  "the older": { until: OLDER_AT, takes: ["older"] },
  all: { until: ALL, takes: ["older", "later"] },
} satisfies Record<string, { until: number; takes: string[] }>;
type Moment = keyof typeof MOMENTS;

const databaseFiles = (aside: string) =>
  readdirSync(aside).filter((name) => name.startsWith("firstmate.db"));

/**
 * What the panels' stores still hold, by store and entry. Read from a copy:
 * opening the record's own database leaves a log beside it, which moves the
 * folder's time and would bring the next pass back to it whatever it noted.
 */
function left(aside: string): string[] {
  const copy = scratchDir("infinitary-set-aside-read-");
  for (const name of databaseFiles(aside)) copyFileSync(join(aside, name), join(copy, name));
  const db = new Database(join(copy, "firstmate.db"), { readonly: true });
  try {
    return db
      .prepare("SELECT extension_id || ' ' || substr(key, 14) FROM plugin_kv")
      .pluck()
      .all()
      .sort() as string[];
  } finally {
    db.close();
  }
}
const bytes = (aside: string) =>
  databaseFiles(aside)
    .map((name) => readFileSync(join(aside, name), "latin1"))
    .join();

/** What should be left once each kind's moment took what it takes. */
function expected(google: Moment, x: Moment): { stays: string[]; goes: string[] } {
  const stays: string[] = [];
  const goes: string[] = [];
  for (const [slice, reads] of Object.entries(STORES))
    for (const when of Object.keys(WRITTEN)) {
      const gone =
        (reads.google && (MOMENTS[google].takes as string[]).includes(when)) ||
        (reads.x && (MOMENTS[x].takes as string[]).includes(when));
      (gone ? goes : stays).push(`${slice} ${when}`, `${draftSlice(slice)} ${when}`);
    }
  return { stays: stays.sort(), goes };
}

const EACH_MOMENT = Object.keys(MOMENTS) as Moment[];
const CASES = (Object.keys(RUNS) as (keyof typeof RUNS)[]).flatMap((on) =>
  ["move-1", "move-1/made-since"].flatMap((place) =>
    EACH_MOMENT.flatMap((google) => EACH_MOMENT.map((x) => ({ on, place, google, x }))),
  ),
);

describe("what panels saved in a first mate's record set aside", () => {
  it.each(CASES)(
    "goes exactly when a kind its panel read is due: on $on, in $place, Google $google, X $x",
    async ({ on, place, google, x }) => {
      const at = computer(place);
      const moved = new Date(LATER_AT);
      utimesSync(at.aside, moved, moved);
      await RUNS[on](at, due(MOMENTS[google].until, MOMENTS[x].until));
      const { stays, goes } = expected(google, x);
      expect(left(at.aside)).toEqual(stays);
      // The move's folder keeps the time it is told apart by (`leftRecordFor`).
      expect(statSync(at.aside).mtimeMs).toBe(moved.getTime());
      // Neither the file's freed space nor its log keeps what went.
      const file = bytes(at.aside);
      for (const slice of Object.keys(STORES))
        for (const when of Object.keys(WRITTEN))
          expect([slice, when, file.includes(saved(slice, when))]).toEqual([
            slice,
            when,
            !goes.includes(`${slice} ${when}`),
          ]);

      // What was left comes due later, and the folder is read again for it.
      await RUNS[on](at, due(ALL, ALL));
      expect(left(at.aside)).toEqual(expected("all", "all").stays);
    },
  );

  it("counts no conversation of the first mate's, as a panel's data in the live app counts none", async () => {
    const at = computer();
    expect(await RUNS["a computer that runs work"](at, due(NOTHING, ALL))).toEqual([]);
    expect(left(at.aside)).toEqual(expected("nothing", "all").stays);
  });

  it.each([
    { reads: "is not there yet", first: () => undefined },
    // The same size and time as the whole one: only the pass's own note of the fault brings it back.
    { reads: "cannot be read", first: (whole: string) => "{".padEnd(whole.length) },
  ])(
    "stays while the record's file of what panels read $reads, and goes once it can",
    async ({ first }) => {
      const at = computer();
      const file = join(at.aside, "integrations/panel-reads.json");
      const whole = readFileSync(file, "utf8");
      const { atime, mtime } = statSync(file);
      const stand = (text: string | undefined) => {
        rmSync(file, { force: true });
        if (text === undefined) return;
        writeFileSync(file, text);
        utimesSync(file, atime, mtime);
      };
      stand(first(whole));
      await RUNS["a computer that runs work"](at, due(ALL, ALL));
      expect(left(at.aside)).toEqual(expected("nothing", "nothing").stays);
      // The first mate's messages do not wait for the panels.
      expect(bytes(at.aside)).not.toContain(WORDS);

      stand(whole);
      await RUNS["a computer that runs work"](at, due(ALL, ALL));
      expect(left(at.aside)).toEqual(expected("all", "all").stays);
    },
  );

  it("is looked for again after a pass of the version that read no panel's data", async () => {
    const at = computer();
    await RUNS["a computer that runs work"](at, due(NOTHING, NOTHING));
    const file = join(at.homeData, "moved-away/outside-words.json");
    const kept = JSON.parse(readFileSync(file, "utf8")) as {
      folders: Record<string, { left: unknown }>;
    };
    for (const folder of Object.values(kept.folders)) folder.left = {};
    const kinds = JSON.stringify([[GOOGLE_DATA_FENCE, X_DATA_FENCE].sort(), [], "claude-client"]);
    writeFileSync(file, JSON.stringify({ kinds, folders: kept.folders }));
    await RUNS["a computer that runs work"](at, due(ALL, ALL));
    expect(left(at.aside)).toEqual(expected("all", "all").stays);
  });
});
