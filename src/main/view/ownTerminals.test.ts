import { OPEN_TERMINAL } from "@core/connection/openTerminalCompatibility";
import { TERMINAL_OWN_ID } from "@shared/personTerminals";
import { TERMINAL_HOME_ID } from "@shared/terminalStep";
import { expect, it } from "vitest";
import { OwnTerminals } from "./ownTerminals";

// docs/terminals.md, "A computer that only controls": its window lists its own
// computer first, and the first mate's computer is never asked about its shells.

function laptop() {
  const asked: string[] = [];
  const there = {
    changes: [OPEN_TERMINAL] as string[],
    reached: true,
    changed: 0,
    holds: Promise.resolve(),
    heard: { terminals: [{ run: "there" }] },
  };
  const own = new OwnTerminals({
    name: async () => "the laptop",
    off: () => true,
    changed: () => there.changed++,
    answerWaitMs: 5,
  });
  const link = {
    name: () => "the home",
    changes: () => there.changes,
    inReach: () => there.reached,
    ask: async (channel: string) => {
      asked.push(channel);
      await there.holds;
      return channel === "inf:terminal:list"
        ? there.heard
        : { places: [{ computer: TERMINAL_HOME_ID, name: "the home", here: false, projects: [] }] };
    },
  };
  const answer = (channel: string, ...args: unknown[]) =>
    own.answer(channel as never, args, link as never);
  return { there, asked, answer };
}

it("lists its own computer first, and names a first mate's computer that needs its update", async () => {
  const { there, answer } = laptop();
  const mine = { computer: TERMINAL_OWN_ID, here: true, closed: "policy" };
  expect(await answer("inf:terminal:places")).toMatchObject({
    places: [mine, { computer: TERMINAL_HOME_ID }],
  });
  there.changes = [];
  expect(await answer("inf:terminal:places")).toMatchObject({
    places: [mine, { computer: TERMINAL_HOME_ID, closed: "older" }],
  });
});

it("opens its own here and leaves the others to the first mate's computer", async () => {
  const { asked, answer } = laptop();
  const size = { cols: 20, rows: 4 };
  expect(
    await answer("inf:terminal:open", { run: "mine", computer: TERMINAL_OWN_ID, ...size }),
  ).toMatchObject({ opened: false, words: expect.stringContaining("the laptop") });
  expect(answer("inf:terminal:open", { run: "x", computer: "box", ...size })).toBeUndefined();
  expect(answer("inf:terminal:type", { run: "x", data: "ls" })).toBeUndefined();
  expect(asked).toEqual([]);
});

it("keeps the tabs it last heard while the first mate's computer is out of reach", async () => {
  const { there, answer } = laptop();
  await answer("inf:terminal:list");
  there.reached = false;
  expect(await answer("inf:terminal:list")).toEqual({ terminals: [{ run: "there" }] });
});

it("lists its own computer while the link holds up the answer, and says so once it comes", async () => {
  const { there, answer } = laptop();
  let release = () => {};
  there.holds = new Promise((resolve) => {
    release = resolve;
  });
  expect(await answer("inf:terminal:places")).toMatchObject({
    places: [{ computer: TERMINAL_OWN_ID }],
  });
  expect(there.changed).toBe(0);
  release();
  await expect.poll(() => there.changed).toBe(1);
  expect(await answer("inf:terminal:places")).toMatchObject({
    places: [{ computer: TERMINAL_OWN_ID }, { computer: TERMINAL_HOME_ID }],
  });
  expect(there.changed).toBe(1);
});
