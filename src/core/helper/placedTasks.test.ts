import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { PlacedTasks } from "./placedTasks";

// The resource sample reads the open tasks from memory, not from every
// task folder's state on each sample (INF-9323's plan, part
// open-tasks-in-memory).
describe("PlacedTasks open tasks", () => {
  const state = { turn: 3, seq: 41, kept: 41 };

  it("leaves out a task once its conversation is saved closed", () => {
    const tasks = new PlacedTasks(scratchDir("placed-open-close-"));
    tasks.writeState("a1b2c3d4", { ...state, closed: false });
    tasks.writeState("e5f6a7b8", { ...state, closed: false });
    expect(tasks.open()).toEqual(["a1b2c3d4", "e5f6a7b8"]);

    tasks.writeState("a1b2c3d4", { ...state, closed: true });

    expect(tasks.open()).toEqual(["e5f6a7b8"]);
  });

  it("adds a task whose folder it makes after the first read, and drops a removed one", () => {
    const tasks = new PlacedTasks(scratchDir("placed-open-new-"));
    tasks.writeState("a1b2c3d4", { ...state, closed: false });
    expect(tasks.open()).toEqual(["a1b2c3d4"]);

    tasks.ensure("c9d0e1f2");
    expect(tasks.open()).toEqual(["a1b2c3d4", "c9d0e1f2"]);

    tasks.writeState("a1b2c3d4", { ...state, closed: true });
    tasks.remove("a1b2c3d4");
    tasks.ensure("a1b2c3d4");
    expect(tasks.open()).toEqual(["a1b2c3d4", "c9d0e1f2"]);
  });

  it("keeps a closed task out when its folder is written again", () => {
    const tasks = new PlacedTasks(scratchDir("placed-open-closed-"));
    tasks.writeState("a1b2c3d4", { ...state, closed: true });
    expect(tasks.open()).toEqual([]);

    tasks.ensure("a1b2c3d4");
    tasks.applied("a1b2c3d4", "order-1", { ok: true });

    expect(tasks.open()).toEqual([]);
  });

  it("rebuilds the open tasks from the folders at a restart", () => {
    const dataDir = scratchDir("placed-open-restart-");
    const before = new PlacedTasks(dataDir);
    before.writeState("a1b2c3d4", { ...state, closed: true });
    before.writeState("e5f6a7b8", { ...state, closed: false });
    before.ensure("c9d0e1f2");
    expect(before.open()).toEqual(["c9d0e1f2", "e5f6a7b8"]);
    // Another run's writes after this one first read: only a restart sees them.
    writeFileSync(
      join(before.folders("e5f6a7b8").root, "state.json"),
      `${JSON.stringify({ ...state, closed: true })}\n`,
    );

    const after = new PlacedTasks(dataDir);

    expect(after.open()).toEqual(["c9d0e1f2"]);
  });
});
