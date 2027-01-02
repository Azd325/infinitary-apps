import { describe, expect, it, vi } from "vitest";
import { besideShell, commandRun, JOINED, stopped } from "../../tests/helpers/besideShell";
import { stopEachTest } from "../../tests/helpers/shellStandIns";
import { RUN_UPDATED_EXIT } from "./runCommand";

/**
 * The window beside a command whose app is being updated by a Windows installer (docs/alpha.md,
 * "While an update installs"; outside issue #3936), against the stand-ins in
 * `tests/helpers/besideShell.ts`.
 */

stopEachTest();

const INSTALLING = { state: "waiting", ending: "updated", installing: true };

/** The notice the window shows. */
function shown(at: ReturnType<typeof besideShell>) {
  const mac = at.shell.thisMac();
  return mac.role === "home" ? mac.command : undefined;
}

describe("the window beside a command while an update is being installed", () => {
  it("says so and starts nothing here, however the command ended, and offers it once that is over", async () => {
    const command = commandRun();
    await command.open().settled();
    let installing = true;
    const at = besideShell(command.doorDir, {
      starts: true,
      entry: "windows-task",
      updateInstalling: async () => installing,
    });
    await at.shell.start();
    await command.stop();
    for (const records of [
      stopped("updated", RUN_UPDATED_EXIT),
      { running: false, run: null, lastStop: null },
    ]) {
      at.command.records = records;
      await expect.poll(() => shown(at)).toEqual(INSTALLING);
      expect(at.shell.startHere()).toBe(false);
    }
    // An installer that failed, or was stopped, opened nothing: the person can start it here.
    installing = false;
    await expect.poll(() => shown(at)).toMatchObject({ state: "stopped", ending: "crashed" });
    // One that begins after the notice offered it takes the offer back.
    installing = true;
    await expect.poll(() => shown(at)).toEqual(INSTALLING);
    expect(at.shell.startHere()).toBe(false);
    expect(at.starter.start).not.toHaveBeenCalled();
    expect(at.relaunch).not.toHaveBeenCalled();
  });

  // The goal's words: "it opens normally once the update is done". The installer's own program runs
  // on for some seconds after it opened the app, whose window has just started its first mate.
  it("says nothing of an update in the window the installer opened, while its first mate starts", async () => {
    const records = stopped("updated", RUN_UPDATED_EXIT);
    let asked = 0;
    const at = besideShell(commandRun().doorDir, {
      starts: true,
      entry: "windows-task",
      records,
      startedAt: Date.now() + 1,
      updateInstalling: async () => {
        asked += 1;
        return true;
      },
    });
    await at.shell.start();
    const said = new Set<unknown>();
    await expect
      .poll(
        () => {
          said.add(shown(at) ?? null);
          return asked;
        },
        { timeout: 8_000 },
      )
      .toBeGreaterThan(2);
    expect([...said]).toEqual([null]);
    // A start that ended while an installer works is an update again, with nothing offered.
    at.command.records = {
      ...records,
      lastStop: {
        ...JOINED,
        stoppedAt: new Date(Date.now() + 1_000).toISOString(),
        reason: "signal",
        exitCode: 143,
        lines: [],
      },
    };
    await expect.poll(() => shown(at), { timeout: 5_000 }).toEqual(INSTALLING);
    expect(at.shell.startHere()).toBe(false);
  });

  // The goal's words: "a successful open clears the saved count of failed starts".
  it("tells its app once the first mate welcomed it, and not before", async () => {
    const welcomed = vi.fn();
    const command = commandRun();
    const at = besideShell(command.doorDir, {
      records: { running: true, run: { ...JOINED, recovers: true }, lastStop: null },
      readyMs: 50,
      welcomed,
    });
    await at.shell.start();
    expect(welcomed).not.toHaveBeenCalled();
    await command.open().settled();
    await expect.poll(() => welcomed.mock.calls.length, { timeout: 10_000 }).toBe(1);
  });
});
