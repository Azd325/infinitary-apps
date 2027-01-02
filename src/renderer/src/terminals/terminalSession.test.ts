import type { TerminalAnswer, TerminalRead } from "@shared/terminals";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { type SessionState, TerminalSession } from "./terminalSession";

// docs/terminals.md, "A lost link": a window whose link drops says so,
// refuses keys until it is back and never sends one of them later.

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const SIZE = { cols: 80, rows: 16 };
const chunk = (from: number, data: string): TerminalAnswer => ({
  state: "open",
  snapshot: false,
  from,
  to: from + data.length,
  data,
  ...SIZE,
});

function session() {
  const typed: string[] = [];
  const drawn: string[] = [];
  const states: SessionState["kind"][] = [];
  const words: string[] = [];
  const asked: TerminalRead[] = [];
  let answer: (chunk: TerminalAnswer) => void = () => {};
  let drop: (error: Error) => void = () => {};
  const link: { up: boolean; refused?: string } = { up: true };
  const following = new TerminalSession(
    "run-1",
    {
      read: (ask) => {
        asked.push(ask);
        if (!link.up) return Promise.reject(new Error("out of reach"));
        return new Promise((resolve, reject) => {
          answer = resolve;
          drop = reject;
        });
      },
      type: async ({ data }) => {
        if (!link.up) throw new Error("out of reach");
        if (link.refused) return { ok: false, refused: link.refused };
        typed.push(data);
        return { ok: true };
      },
      resize: async () => ({ ok: true }),
    },
    { size: () => {}, write: async (data) => void drawn.push(data) },
    SIZE,
    (state) => {
      states.push(state.kind);
      if (state.kind === "refused") words.push(state.words);
    },
  );
  return {
    following,
    typed,
    drawn,
    states,
    words,
    asked,
    link,
    answer: (next: TerminalAnswer) => answer(next),
    drop: () => drop(new Error("dropped")),
  };
}

it("refuses keys while the link is lost, then goes on from the line it drew last", async () => {
  const s = session();
  s.answer(chunk(0, "Password:"));
  await vi.advanceTimersByTimeAsync(0);
  s.link.up = false;
  s.drop();
  await vi.advanceTimersByTimeAsync(0);
  // Back, but this window has not heard so yet.
  s.link.up = true;
  s.following.type("typed while lost");
  await vi.advanceTimersByTimeAsync(1000);
  s.answer(chunk(9, " ok"));
  await vi.advanceTimersByTimeAsync(0);
  s.following.type("y");
  await vi.advanceTimersByTimeAsync(0);
  expect(s.states).toEqual(["lost", "open"]);
  expect(s.asked.at(-2)).toMatchObject({ after: 9, waitMs: 0 });
  expect(s.drawn).toEqual(["Password:", " ok"]);
  expect(s.typed).toEqual(["y"]);
});

it("says what its computer waits for, drops keys meanwhile, and goes on once it may", async () => {
  const s = session();
  s.answer(chunk(0, "$ "));
  await vi.advanceTimersByTimeAsync(0);
  s.link.refused = "Waiting for a yes on Build box";
  s.following.type("refused");
  await vi.advanceTimersByTimeAsync(0);
  expect(s.states).toEqual(["refused"]);
  s.following.type("dropped");
  await vi.advanceTimersByTimeAsync(1000);
  s.answer({ state: "refused", words: "Not now on Build box" });
  await vi.advanceTimersByTimeAsync(1000);
  expect(s.asked.at(-1)).toMatchObject({ after: 2, waitMs: 0 });
  // The link dropped meanwhile, and that is what it says then.
  s.drop();
  await vi.advanceTimersByTimeAsync(1000);
  s.link.refused = undefined;
  s.answer(chunk(2, "ok"));
  await vi.advanceTimersByTimeAsync(0);
  s.following.type("y");
  await vi.advanceTimersByTimeAsync(0);
  expect(s.states).toEqual(["refused", "refused", "lost", "open"]);
  expect(s.words).toEqual(["Waiting for a yes on Build box", "Not now on Build box"]);
  expect(s.typed).toEqual(["y"]);
});

it("counts a read nobody answers as a lost link", async () => {
  const s = session();
  await vi.advanceTimersByTimeAsync(15_001);
  expect(s.states).toEqual(["lost"]);
});

it("sends a long paste whole and in order, in pieces the order between computers takes", async () => {
  const s = session();
  const paste = `${"a".repeat(2047)}😀${"b".repeat(3000)}`;
  s.following.type(paste);
  await vi.advanceTimersByTimeAsync(0);
  expect(s.typed.join("")).toBe(paste);
  expect(s.typed.every((piece) => piece.length <= 2048 && !/[\ud800-\udbff]$/.test(piece))).toBe(
    true,
  );
});
