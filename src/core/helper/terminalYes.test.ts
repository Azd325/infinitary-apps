import { writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  PERSON_TERMINAL_CLOSED_ORDER,
  PERSON_TERMINAL_END_ORDER,
  PERSON_TERMINAL_OPEN_ORDER,
} from "@shared/personTerminals";
import { TERMINAL_READ_ORDER, TERMINAL_RESIZE_ORDER, TERMINAL_TYPE_ORDER } from "@shared/terminals";
import { expect, it } from "vitest";
import { helperHomeFixture, join_, person } from "../../../tests/helpers/helperHome";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { localYesRefusalOf, readLocalYes } from "../policy/localYes";
import { askDoor } from "../policy/localYesDoor";
import { createManagedPolicy } from "../policy/managedPolicy";
import type { PtyExit, PtyProcess } from "../terminals/pty";
import { startHelper } from "./run";

// docs/managed-policy.md, "A yes on this computer": where a computer's own
// policy asks for one, its home opens no terminal there and uses none left
// open without the yes of the person at it. Everything but the shell is real.

const shell = {
  starts: 0,
  typed: [] as string[],
  write: (_: string): void => {},
};
// Handed in, never a module mock: test files share a worker, which may hold the real one.
const spawnTerminal = async (): Promise<PtyProcess> => {
  let exit: (exit: PtyExit) => void = () => {};
  shell.starts++;
  return {
    onData: (hear) => {
      shell.write = hear;
    },
    onExit: (hear) => {
      exit = hear;
    },
    write: (data) => void shell.typed.push(data),
    resize: () => {},
    pause: () => {},
    resume: () => {},
    kill: () => exit({ exitCode: 0 }),
  };
};

const { home, runs } = helperHomeFixture();
const SIZE = { cols: 20, rows: 4 };

it("opens, reads and types in no terminal without the yes of the person there, nor once it ended mid-read", async () => {
  const at = await home();
  const dataDir = scratchDir("infinitary-helper-");
  const joined = await join_(await at.link(), dataDir, person().io);
  if (!joined.ok) throw new Error(joined.reason);
  const policyDir = scratchDir("infinitary-helper-yes-");
  writeFileSync(join(policyDir, "managed-policy.json"), '{"requireLocalApproval":true}');
  const owner = await createManagedPolicy({ standIns: { policyDir } });
  try {
    const started = startHelper({ dataDir, managedPolicy: owner, spawnTerminal, say: () => {} });
    if (!started.ok) throw new Error(started.reason);
    runs.push(started.run);
    await expect.poll(() => started.run.state().contact).toBe("in-reach");
    const order = (channel: string, ask: unknown) =>
      at
        .connection()
        .ask(joined.grant.deviceId, channel, [ask])
        .catch((error: unknown) => `refused: ${localYesRefusalOf(error)?.refusal.state}`);
    const open = () => order(PERSON_TERMINAL_OPEN_ORDER, { run: "mine", ...SIZE });
    const read = (waitMs: number) =>
      order(TERMINAL_READ_ORDER, { run: "mine", after: 0, waitMs, ...SIZE });
    const type = (data: string) => order(TERMINAL_TYPE_ORDER, { run: "mine", data });
    const answer = async () => {
      const ask = readLocalYes(dataDir)?.asks.find(({ kind }) => kind === "terminal");
      await askDoor(dataDir, { verb: "answer", ask: ask?.id, answer: "allow" });
    };

    expect(await open()).toBe("refused: waiting");
    expect(shell.starts).toBe(0);
    await answer();
    expect(await open()).toMatchObject({ opened: true });
    expect(await type("before")).toEqual({ ok: true });
    await expect.poll(() => shell.typed).toEqual(["before"]);

    // The shell writes only once the yes ended, into a read that waits for it.
    const waiting = read(10_000);
    await order(TERMINAL_RESIZE_ORDER, { run: "mine", ...SIZE });
    await askDoor(dataDir, { verb: "end" });
    shell.write("after the yes\r\n");
    expect(await waiting).toBe("refused: waiting");
    expect(await read(0)).toBe("refused: waiting");
    expect(await type("without")).toBe("refused: waiting");
    // Keys reach a shell a moment later and in order, so a further yes shows none got through.
    await answer();
    expect(await type("after")).toEqual({ ok: true });
    await expect.poll(() => shell.typed.at(-1)).toBe("after");
    expect(shell.typed).toEqual(["before", "after"]);

    // Ending one reaches nothing in it, and waits for nobody.
    expect(await order(PERSON_TERMINAL_END_ORDER, { run: "mine", sure: true })).toEqual({
      ended: true,
    });
    expect(await order(PERSON_TERMINAL_CLOSED_ORDER, "mine")).toEqual({ how: "closed" });
  } finally {
    owner.stop();
  }
});
