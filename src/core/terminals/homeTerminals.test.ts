import { readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import type { DeviceView } from "@shared/devices";
import type { FmEvent } from "@shared/events";
import * as m from "@shared/i18n/messages.generated";
import {
  PERSON_TERMINAL_CLOSED_ORDER,
  PERSON_TERMINAL_END_ORDER,
  PERSON_TERMINAL_LIST_ORDER,
  PERSON_TERMINAL_OPEN_ORDER,
  PERSON_TERMINAL_PLACES_ORDER,
  type PersonTerminalEnd,
} from "@shared/personTerminals";
import { TERMINAL_HOME_ID } from "@shared/terminalStep";
import { expect, it } from "vitest";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { asAView } from "../askedFromAView";
import { OPEN_TERMINAL } from "../connection/openTerminalCompatibility";
import { LocalYesRefusal } from "../policy/localYes";
import { HomeTerminals, type HomeTerminalsOptions } from "./homeTerminals";
import { TerminalFile } from "./terminalFile";

// docs/terminals.md, "Who may use one" and "What is kept": what the home
// records of a terminal, and how it hears one end whatever a link does.

const device = (id: string, more: Partial<DeviceView> = {}): DeviceView =>
  ({ id, name: `the ${id}`, kind: "work", pairedAt: 1, inReach: true, runs: [], ...more }) as never;
const HELD = { folder: "/srv/shop", home: false, shell: "zsh", startedAt: 1 };
const SIZE = { cols: 20, rows: 4 };
const PROJECTS = [{ id: "p", name: "Shop", path: "/srv/shop", origin: null }];

/** The home, with one computer that runs work whose answers a test gives. */
async function home(
  at = join(scratchDir("infinitary-terminals-"), "terminals.json"),
  projects = PROJECTS,
) {
  const file = await TerminalFile.open(at);
  const events: FmEvent[] = [];
  const asked: [string, unknown][] = [];
  const ends: ((end: PersonTerminalEnd) => void)[] = [];
  const box = {
    policyOff: false,
    drops: 0,
    holds: [] as unknown[],
    changes: [OPEN_TERMINAL] as string[],
    uses: async (): Promise<never> => {
      throw new Error("out of reach");
    },
    opens: async (run: string): Promise<unknown> => ({ opened: true, terminal: { ...HELD, run } }),
  };
  let contact: (event: { deviceId: string; contact: string }) => void = () => {};
  const terminals = new HomeTerminals({
    own: { closed: () => new Promise(() => {}), policyChanged: () => {} } as never,
    routes: {
      place: () => {},
      placeOf: () => undefined,
      read: () => box.uses(),
      type: () => box.uses(),
      resize: () => box.uses(),
    } as never,
    file,
    devices: () => [device("box"), device("laptop", { kind: "view" })],
    work: {
      version: () => ({ changes: box.changes }),
      inReach: () => true,
      onWorkDevice: (hear: typeof contact) => {
        contact = hear;
        return () => {};
      },
      ask: async (_id: string, channel: string, [ask]: unknown[]) => {
        asked.push([channel, ask]);
        if (channel === PERSON_TERMINAL_OPEN_ORDER) return box.opens((ask as { run: string }).run);
        if (channel === PERSON_TERMINAL_LIST_ORDER) return box.holds;
        if (channel === PERSON_TERMINAL_END_ORDER) return { ended: true };
        if (channel === PERSON_TERMINAL_PLACES_ORDER) return { home: "/home/me", projects: [] };
        if (channel !== PERSON_TERMINAL_CLOSED_ORDER) throw new Error(channel);
        if (box.drops-- > 0) throw new Error("out of reach");
        return new Promise((end) => ends.push(end));
      },
    } as unknown as HomeTerminalsOptions["work"],
    homeName: () => "the home",
    projects: () => projects,
    off: () => box.policyOff,
    emit: (event) => events.push(event),
    changed: () => {},
    askAgainMs: 1,
  });
  return {
    terminals,
    at,
    box,
    events,
    ends,
    back: () => contact({ deviceId: "box", contact: "in-reach" }),
    asked: (channel: string) => asked.filter(([each]) => each === channel).map(([, ask]) => ask),
    open: (run: string) =>
      asAView(() => terminals.open({ run, computer: "box", folder: "/srv/shop", ...SIZE }), {
        view: "laptop",
      }),
  };
}

it("records where, when and from which device once, and hears the end across dropped links", async () => {
  const h = await home();
  h.box.drops = 2;
  // The window's link dropped, so it asks again under the same name.
  await h.open("run-1");
  await h.open("run-1");
  await expect.poll(() => h.ends.length).toBe(1);
  expect(h.terminals.list().terminals).toMatchObject([{ run: "run-1", project: "Shop" }]);
  h.ends[0]?.({ how: "exited", exit: 3 });
  await expect.poll(() => h.events.length).toBe(2);
  const where = {
    computer: "the box",
    folder: "/srv/shop",
    home: false,
    device: "the laptop",
  };
  expect(h.events).toEqual([
    { type: "terminal_opened", ...where },
    { type: "terminal_ended", ...where, startedAt: 1, end: { how: "exited", exit: 3 } },
  ]);
  expect(h.terminals.list().terminals).toEqual([]);
});

it("writes the end of its own terminals at the next start and follows the others on", async () => {
  const first = await home();
  await first.open("there");
  const kept = JSON.parse(await readFile(first.at, "utf8"));
  const own = { ...kept.open[0], run: "own", computer: TERMINAL_HOME_ID, name: "the home" };
  await writeFile(first.at, JSON.stringify({ ...kept, open: [own, ...kept.open] }));
  const next = await home(first.at);
  expect(next.events).toMatchObject([
    { type: "terminal_ended", computer: "the home", end: { how: "lost" } },
  ]);
  expect(next.terminals.list().terminals.map(({ run }) => run)).toEqual(["there"]);
});

it("turns every switch off while its file cannot be read, and never writes over it", async () => {
  const at = join(scratchDir("infinitary-terminals-"), "terminals.json");
  await writeFile(at, '{"version": 2}');
  const h = await home(at);
  expect(await h.open("run-1")).toMatchObject({ opened: false });
  expect(h.terminals.setOn("box", true)).toBe(false);
  // The computer's own window is no other device's.
  const opened = await asAView(() => h.terminals.open({ run: "run-2", computer: "box", ...SIZE }), {
    view: "box",
  });
  expect(opened).toMatchObject({ opened: true });
  expect(await readFile(at, "utf8")).toBe('{"version": 2}');
});

it("lists a terminal it never heard open once its computer is back, and its policy ends it there", async () => {
  const h = await home();
  h.box.holds = [{ ...HELD, run: "before-the-move" }];
  h.back();
  await expect.poll(() => h.terminals.list().terminals.length).toBe(1);
  expect(h.asked(PERSON_TERMINAL_END_ORDER)).toEqual([]);
  h.box.policyOff = true;
  h.terminals.policyChanged();
  await expect
    .poll(() => h.asked(PERSON_TERMINAL_END_ORDER))
    .toEqual([{ run: "before-the-move", sure: true }]);
  expect(h.terminals.list().terminals).toMatchObject([{ closed: "policy" }]);
  await expect.poll(() => h.ends.length).toBe(1);
  // That computer heard only End, and Activity says whose it was.
  h.ends[0]?.({ how: "closed" });
  await expect.poll(() => h.events.at(-1)).toMatchObject({ end: { how: "policy" } });
});

it("names a terminal by the project whose folder matches the most of its path", async () => {
  const project = (name: string, ...under: string[]) => ({
    id: name,
    name,
    path: join(homedir(), ...under),
    origin: null,
  });
  const h = await home(undefined, [project("Shop", "shop"), project("Work", "work", "shop")]);
  const named = async (folder: string) => {
    h.box.opens = async (run) => ({ opened: true, terminal: { ...HELD, folder, run } });
    const answer = await h.open(folder);
    return answer.opened && answer.terminal.project;
  };
  expect(await named("/home/me/work/shop")).toBe("Work");
  expect(await named("C:\\Users\\me\\shop")).toBe("Shop");
  expect(await named(join(homedir(), "work", "shop"))).toBe("Work");
  expect(await named("/home/me/other")).toBeUndefined();
});

it("ends a terminal whose shell was still starting when the home's policy turned it off", async () => {
  const h = await home();
  const opens = h.box.opens;
  h.box.opens = async (run) => {
    h.box.policyOff = true;
    h.terminals.policyChanged();
    return opens(run);
  };
  await h.open("run-1");
  expect(h.asked(PERSON_TERMINAL_END_ORDER)).toEqual([{ run: "run-1", sure: true }]);
});

it("says what a computer waits on: a yes there, or its update", async () => {
  const h = await home();
  h.box.opens = async () => {
    throw new LocalYesRefusal({ state: "waiting", computer: "the box" } as never);
  };
  const waits = await h.open("run-1");
  expect(waits).toMatchObject({ opened: false, words: expect.stringContaining("the box") });
  expect(h.events).toEqual([]);
  h.box.changes = [];
  expect((await h.terminals.places()).places).toMatchObject([
    { computer: TERMINAL_HOME_ID, here: true },
    { computer: "box", closed: "older" },
  ]);
});

it("says of an open terminal whose yes ended what its computer waits for, and of a lost link nothing", async () => {
  const h = await home();
  await h.open("run-1");
  const read = () => h.terminals.read({ run: "run-1", after: 0, waitMs: 0, ...SIZE });
  const type = () => h.terminals.type({ run: "run-1", data: "x" });
  const resize = () => h.terminals.resize({ run: "run-1", ...SIZE });
  for (const use of [read, type, resize]) await expect(use()).rejects.toThrow("out of reach");
  for (const [state, words] of [
    ["waiting", m.localYesWaitingOn({ computer: "Build box" })],
    ["refused", m.localYesRefusedOn({ computer: "Build box" })],
  ] as const) {
    h.box.uses = async () => {
      throw new LocalYesRefusal({ state, kind: "terminal", computer: "Build box" } as never);
    };
    expect(await read()).toEqual({ state: "refused", words });
    for (const use of [type, resize]) expect(await use()).toEqual({ ok: false, refused: words });
  }
});
