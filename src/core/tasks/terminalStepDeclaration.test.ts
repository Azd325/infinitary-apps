import type { RequiredAction, RequiredActionPatch } from "@shared/requiredActions";
import { describe, expect, it } from "vitest";
import { openInMemoryDatabase } from "../storage/db";
import { seedTask } from "./seedTask";
import { TaskService } from "./taskService";

// The #399 plan (docs/required-actions.md, "A step that runs in your
// terminal"): a step names only computers the first mate's device list
// holds, a correction of its words alone leaves its command, and a run
// that exited 0 completes only a step whose completion is terminal.

const REBUILD = "sudo darwin-rebuild switch --flake .#my-mac";

const rebuild = (overrides: Partial<RequiredAction> = {}): RequiredAction => ({
  id: "rebuild",
  target: "this Mac",
  title: "Rebuild this Mac's system",
  consequence: "Until then this Mac keeps its old system.",
  instructions: ["Press Run in Terminal and then Return."],
  criterion: "darwin-rebuild exits with status 0.",
  prerequisites: [],
  completion: { kind: "terminal" },
  terminal: { command: REBUILD, on: ["this-mac"], folder: "/Users/sam/nix-config" },
  ...overrides,
});

function setup() {
  const db = openInMemoryDatabase();
  const tasks = new TaskService({ db, strict: true, now: () => 1_000 });
  tasks.delivery.terminalComputers.set(() => [
    { id: "this-mac", name: "Studio" },
    { id: "dev-1", name: "Build box" },
  ]);
  const file = (source: string, actions: RequiredAction[]) => {
    seedTask(tasks, { id: source, title: `Source ${source}`, status: "completed" });
    tasks.delivery.declareRequiredActions(
      source,
      { cardId: `card-${source}-1`, offerId: `offer-${source}`, actions },
      true,
    );
  };
  const row = () => {
    const found = tasks.listOpen().find((task) => task.delivery?.captainAction);
    if (!found) throw new Error("no required action");
    return found;
  };
  return { tasks, file, row };
}

describe("a terminal step's declaration and completion", () => {
  it("refuses a computer the device list does not hold, naming each one it does", () => {
    const f = setup();
    expect(() =>
      f.file("nix1", [rebuild({ terminal: { command: REBUILD, on: ["old-mini"] } })]),
    ).toThrow(
      'Required action rebuild: terminal.on names "old-mini", which is no computer of this first mate\'s. Name one or more of: this-mac (Studio), dev-1 (Build box).',
    );
  });

  it("refuses completion terminal without a command", () => {
    const { terminal: _terminal, ...bare } = rebuild();
    expect(() => setup().file("nix1", [bare])).toThrow(
      /completion terminal needs the step's terminal command/,
    );
  });

  // docs/required-actions.md, "Correcting the command": one step has one command.
  it("refuses two filings of one shared step with different commands, telling the one in force", () => {
    const f = setup();
    f.file("nix1", [rebuild({ sharedId: "rebuild-mac" })]);
    expect(() =>
      f.file("nix2", [
        rebuild({
          sharedId: "rebuild-mac",
          terminal: { command: `${REBUILD} --show-trace`, on: ["this-mac"] },
        }),
      ]),
    ).toThrow(
      `Required action rebuild is one step with ${f.row().key}, and one step has one command. In force: command "${REBUILD}", on this-mac, folder /Users/sam/nix-config, no version named.`,
    );
    expect(f.row().delivery?.captainAction?.requirements).toHaveLength(1);
  });

  it("tells the command in force, never the one a sibling on the same card names", () => {
    const f = setup();
    f.file("nix1", [rebuild({ sharedId: "rebuild-mac" })]);
    const same = rebuild({ sharedId: "rebuild-mac" });
    const other = rebuild({
      id: "rebuild-loud",
      sharedId: "rebuild-mac",
      terminal: { command: `${REBUILD} --show-trace`, on: ["this-mac"], anywhere: true },
    });
    const inForce = `one step with ${f.row().key}, and one step has one command. In force: command "${REBUILD}", on`;
    // The one that agrees with the filed step is refused for its sibling, by name.
    expect(() => f.file("nix2", [same, other])).toThrow(
      "Required actions rebuild and rebuild-loud declared here are one step, and one step has one command, but their terminals differ.",
    );
    expect(() => f.file("nix3", [other, same])).toThrow(
      `Required action rebuild-loud is ${inForce}`,
    );
    expect(f.row().delivery?.captainAction?.requirements).toHaveLength(1);
  });

  it("tells each open step's own command under its own key", () => {
    const f = setup();
    f.file("nix1", [rebuild()]);
    const own = f.row().key;
    f.file("nix2", [
      rebuild({
        sharedId: "rebuild-mac",
        terminal: { command: `${REBUILD} --fast`, on: ["this-mac"], anywhere: true },
      }),
    ]);
    const shared = f.tasks
      .listOpen()
      .find((task) => task.delivery?.captainAction && task.key !== own)?.key;
    const again = {
      cardId: "card-nix1-2",
      offerId: "offer-nix1-2",
      actions: [rebuild({ sharedId: "rebuild-mac" })],
    };
    expect(() => f.tasks.delivery.declareRequiredActions("nix1", again, true)).toThrow(
      `Required action rebuild is one step with ${shared}, and one step has one command. In force: command "${REBUILD} --fast"`,
    );
  });

  it("tells the command in force past a filing that names none", () => {
    const f = setup();
    const byHand = (terminal?: RequiredAction["terminal"]) =>
      rebuild({
        sharedId: "rebuild-mac",
        completion: { kind: "manual", label: "I rebuilt it" },
        terminal,
      });
    f.file("nix1", [byHand()]);
    seedTask(f.tasks, { id: "nix2", title: "Source nix2", status: "completed" });
    f.tasks.delivery.activateRequiredActions("nix2", {
      cardId: "card-nix2-1",
      offerId: "offer-nix2",
      actions: [byHand(rebuild().terminal)],
    });
    expect(() =>
      f.file("nix3", [byHand({ command: `${REBUILD} --fast`, on: ["this-mac"], anywhere: true })]),
    ).toThrow(`In force: command "${REBUILD}", on this-mac`);
  });

  it("lets a filing that must say anywhere join a step saved before its author had to say", () => {
    const f = setup();
    f.file("nix1", [
      rebuild({ sharedId: "rebuild-mac", terminal: { command: REBUILD, on: ["this-mac"] } }),
    ]);
    f.file("nix2", [
      rebuild({
        sharedId: "rebuild-mac",
        terminal: { command: REBUILD, on: ["this-mac"], anywhere: true },
      }),
    ]);
    expect(f.row().delivery?.captainAction?.requirements).toHaveLength(2);
    expect(f.row().delivery?.captainAction?.commandChange).toBeUndefined();
  });

  it("keeps the step's command when a merge files it with another, and says so on its timeline", () => {
    const f = setup();
    f.file("nix1", [rebuild({ sharedId: "rebuild-mac" })]);
    seedTask(f.tasks, { id: "nix2", title: "Source nix2", status: "completed" });
    f.tasks.delivery.activateRequiredActions("nix2", {
      cardId: "card-nix2-1",
      offerId: "offer-nix2",
      actions: [
        rebuild({
          sharedId: "rebuild-mac",
          terminal: { command: `${REBUILD} --fast`, on: ["this-mac"], anywhere: true },
        }),
      ],
    });
    const requirements = f.row().delivery?.captainAction?.requirements ?? [];
    expect(requirements.map((entry) => entry.action.terminal)).toEqual([
      rebuild().terminal,
      rebuild().terminal,
    ]);
    expect(f.tasks.timeline(f.row().id).at(-1)?.text).toContain(
      `${f.tasks.get("nix2")?.key} named another command`,
    );
  });

  const correct = (
    f: ReturnType<typeof setup>,
    patch: RequiredActionPatch,
    over: { operationId?: string; generation?: number } = {},
  ) =>
    f.tasks.delivery.reviseRequiredAction(f.row().id, {
      source: "nix1",
      actionId: "rebuild",
      expectedGeneration: over.generation ?? f.row().delivery?.captainAction?.generation ?? 0,
      patch,
      reason: "The flake names the laptop",
      operationId: over.operationId ?? "op-1",
      sameAction: true,
      by: { actor: "crewmate", taskId: "helper", label: "the crewmate on INF-9" },
      presented: false,
    });
  const FIXED = {
    command: "sudo darwin-rebuild switch --flake .#my-laptop",
    on: ["this-mac", "dev-1"],
    anywhere: true as const,
  };

  it("keeps the command through a correction of the step's words alone", () => {
    const f = setup();
    f.file("nix1", [rebuild()]);
    correct(f, { instructions: ["Press Run in Terminal, read the command, then press Return."] });
    const after = f.row().delivery?.captainAction;
    expect(after?.requirements[0]?.action.instructions).toEqual([
      "Press Run in Terminal, read the command, then press Return.",
    ]);
    expect(after?.requirements[0]?.action.terminal).toEqual(rebuild().terminal);
    expect(after?.commandChange).toBeUndefined();
  });

  it("gives every filing of the step a corrected command in one write, keeping who, why and the one before", () => {
    const f = setup();
    f.file("nix1", [rebuild({ sharedId: "rebuild-mac" })]);
    f.file("nix2", [rebuild({ id: "rebuild-too", sharedId: "rebuild-mac" })]);
    f.tasks.delivery.dropTerminalRun(f.row().id, {
      runId: "run-1",
      computer: "this-mac",
      at: 1_000,
      exit: 1,
    });
    const generation = f.row().delivery?.captainAction?.generation ?? 0;
    expect(correct(f, { terminal: FIXED })).toMatchObject({
      effect: "revised",
      generation: generation + 1,
      changed: ["terminal"],
    });
    const after = f.row().delivery?.captainAction;
    expect(after?.requirements.map((entry) => entry.action.terminal)).toEqual([FIXED, FIXED]);
    expect(after?.lastRun).toBeUndefined();
    expect(after?.commandChange).toEqual({
      by: "crewmate",
      taskId: "helper",
      reason: "The flake names the laptop",
      at: 1_000,
      generation: generation + 1,
      previous: rebuild().terminal,
    });
    expect(after?.requirements[0]?.corrections?.[0]?.previous).toEqual({
      terminal: rebuild().terminal,
    });
    expect(f.tasks.timeline(f.row().id).at(-1)?.text).toBe(
      "the crewmate on INF-9 corrected the required action's command: The flake names the laptop",
    );
    expect(correct(f, { terminal: FIXED }, { generation, operationId: "op-2" })).toMatchObject({
      effect: "refused",
    });
  });

  it.each<[string, RequiredActionPatch, RegExp, boolean?]>([
    [
      "a command that says nothing of where it runs",
      { terminal: { command: FIXED.command, on: FIXED.on } },
      /folder.*anywhere: true/,
    ],
    [
      "a computer the device list does not hold",
      { terminal: { ...FIXED, on: ["old-mini"] } },
      /this-mac \(Studio\), dev-1 \(Build box\)/,
    ],
    [
      "a command that is running",
      { terminal: FIXED },
      /running on Studio.*once that run ends/,
      true,
    ],
  ])("refuses a correction to %s, writing nothing", (_what, patch, says, running) => {
    const f = setup();
    f.file("nix1", [rebuild()]);
    if (running)
      f.tasks.delivery.deferCaptainAction(f.row().id, {
        state: "ready",
        opened: { runId: "run-1", computer: "this-mac" },
      });
    const before = f.row().delivery?.captainAction;
    const result = correct(f, patch);
    expect(result.effect).toBe("refused");
    expect(JSON.stringify(result)).toMatch(says);
    expect(f.row().delivery?.captainAction).toEqual(before);
  });

  it("refuses a command for a step that has none, naming what to do instead", () => {
    const f = setup();
    const { terminal: _terminal, ...bare } = rebuild({
      completion: { kind: "manual", label: "I did it" },
    });
    f.file("nix1", [bare]);
    expect(JSON.stringify(correct(f, { terminal: FIXED }))).toContain(
      "This step has no command to correct",
    );
  });

  it("completes a terminal step on a run that exited 0, reading Ran in your terminal", () => {
    const f = setup();
    f.file("nix1", [rebuild()]);
    const row = f.row();
    const generation = row.delivery?.captainAction?.generation ?? 0;
    expect(
      f.tasks.delivery.completeCaptainAction(row.id, generation, "ran", {
        runId: "run-1",
        computer: "this-mac",
      }),
    ).toBe(true);
    const done = f.tasks.get(row.id);
    expect(done?.status).toBe("done");
    expect(done?.delivery?.captainAction?.ran).toEqual({ runId: "run-1", computer: "this-mac" });
    expect(done?.delivery?.captainAction?.state).toBe("confirmed");
  });

  it("never completes a step the captain confirms by hand from a run", () => {
    const f = setup();
    f.file("nix1", [rebuild({ completion: { kind: "manual", label: "I ran it" } })]);
    const row = f.row();
    expect(
      f.tasks.delivery.completeCaptainAction(
        row.id,
        row.delivery?.captainAction?.generation ?? 0,
        "ran",
        {
          runId: "run-1",
          computer: "this-mac",
        },
      ),
    ).toBe(false);
    expect(f.tasks.get(row.id)?.status).toBe("open");
  });

  // Review finding F12: a step marked blocked while its run is out must stay blocked when the
  // run is heard, so the sweep shows it once its wait clears (docs/required-actions.md,
  // "A plan's steps"), and the block keeps the run so a restart can still report it.
  it("keeps the run through a block and the block through the run's result", () => {
    const f = setup();
    f.file("nix1", [rebuild()]);
    const id = f.row().id;
    const run = { runId: "run-1", computer: "this-mac" };
    f.tasks.delivery.deferCaptainAction(id, { state: "deferred", opened: run });
    f.tasks.delivery.deferCaptainAction(id, { state: "blocked" });
    expect(f.tasks.get(id)?.delivery?.captainAction).toMatchObject({
      state: "blocked",
      opened: run,
    });
    f.tasks.delivery.dropTerminalRun(id);
    const after = f.tasks.get(id)?.delivery?.captainAction;
    expect(after?.state).toBe("blocked");
    expect(after?.opened).toBeUndefined();
  });

  // Review finding F13: re-filing the same step while its run is out keeps the run, so a
  // restart can still offer it again with an unknown outcome (docs/required-actions.md).
  it("keeps the run out on a step through a re-filing of the same step", () => {
    const f = setup();
    f.file("nix1", [rebuild()]);
    const id = f.row().id;
    const run = { runId: "run-1", computer: "this-mac" };
    f.tasks.delivery.deferCaptainAction(id, { state: "deferred", opened: run });
    f.tasks.delivery.declareRequiredActions(
      "nix1",
      { cardId: "card-nix1-2", offerId: "offer-nix1-2", actions: [rebuild()] },
      true,
    );
    expect(f.row().id).toBe(id);
    expect(f.tasks.get(id)?.delivery?.captainAction?.opened).toEqual(run);
  });

  // docs/required-actions.md, "The last run": a run of another command says nothing of this one.
  describe("the step's last run", () => {
    const refile = (f: ReturnType<typeof setup>, command: string) =>
      f.tasks.delivery.declareRequiredActions(
        "nix1",
        {
          cardId: "card-nix1-2",
          offerId: `offer-nix1-${command}`,
          actions: [rebuild({ terminal: { command, on: ["this-mac"] } })],
        },
        true,
      );
    const filed = () => {
      const f = setup();
      f.file("nix1", [rebuild({ terminal: { command: REBUILD, on: ["this-mac"] } })]);
      const id = f.row().id;
      const end = (runId: string, exit: number) => {
        f.tasks.delivery.dropTerminalRun(id, { runId, computer: "this-mac", at: 1_000, exit });
        return f.tasks.get(id)?.delivery?.captainAction?.lastRun;
      };
      const open = (runId: string) =>
        f.tasks.delivery.deferCaptainAction(id, {
          state: "deferred",
          opened: { runId, computer: "this-mac" },
        });
      const last = () => f.tasks.get(id)?.delivery?.captainAction?.lastRun;
      return { f, open, end, last };
    };

    it("stays through a re-filing of the same command and goes with another", () => {
      const { f, open, end, last } = filed();
      open("run-1");
      expect(end("run-1", 3)).toMatchObject({ runId: "run-1", exit: 3 });
      refile(f, REBUILD);
      expect(last()).toMatchObject({ runId: "run-1", exit: 3 });
      refile(f, `${REBUILD} --fast`);
      expect(last()).toBeUndefined();
    });

    it("gives its place to the command its author filed again, which the step says changed", () => {
      const { f } = filed();
      const generation = f.row().delivery?.captainAction?.generation ?? 0;
      refile(f, `${REBUILD} --fast`);
      expect(f.row().delivery?.captainAction).toMatchObject({
        generation: generation + 1,
        requirements: [{ action: { terminal: { command: `${REBUILD} --fast` } } }],
        commandChange: { by: "refiled", taskId: "nix1", previous: { command: REBUILD } },
      });
    });

    it("is not kept from a run whose command changed while it was out", () => {
      const { f, open, end } = filed();
      open("run-1");
      refile(f, `${REBUILD} --fast`);
      const command = () =>
        f.row().delivery?.captainAction?.requirements[0]?.action.terminal?.command;
      const generation = f.row().delivery?.captainAction?.generation ?? 0;
      expect(command()).toBe(REBUILD);
      expect(end("run-1", 0)).toBeUndefined();
      expect(command()).toBe(`${REBUILD} --fast`);
      expect(f.row().delivery?.captainAction).toMatchObject({
        generation: generation + 1,
        commandChange: { by: "refiled", previous: { command: REBUILD } },
      });
      open("run-2");
      expect(end("run-2", 0)).toMatchObject({ runId: "run-2", exit: 0, succeeded: true });
    });

    it("still says the command succeeded once after a later run failed", () => {
      const { open, end } = filed();
      open("run-1");
      end("run-1", 0);
      open("run-2");
      expect(end("run-2", 1)).toMatchObject({ runId: "run-2", exit: 1, succeeded: true });
    });
  });
});
