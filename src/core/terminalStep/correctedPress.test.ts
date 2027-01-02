import type { DeviceView } from "@shared/devices";
import type { RequiredAction } from "@shared/requiredActions";
import { type RequiredActionTerminal, TERMINAL_HOME_ID } from "@shared/terminalStep";
import { expect, it } from "vitest";
import {
  fakeCrewmate,
  fakeCrewTimersEachTest,
  setup,
  tick,
} from "../../../tests/helpers/crewHarness";
import { asAView } from "../askedFromAView";
import { TERMINAL_STEP } from "../connection/terminalStepCompatibility";
import { CardChoiceUnavailableError } from "../orchestrator/cardActions";
import { REQUIRED_ACTION_TERMINAL } from "../orchestrator/requiredActionCard";
import { seedTask } from "../tasks/seedTask";
import { startTerminalSteps } from "./startTerminalSteps";

// docs/required-actions.md, "Correcting the command": a press names its button and the card it
// stood on, so one made on the card from before a correction must not run the corrected command.

fakeCrewTimersEachTest();

const BUILD_BOX = { id: "dev-1", name: "Build box", kind: "work", system: "macos" };
const LAPTOP = { ...BUILD_BOX, id: "dev-2", name: "Laptop" };
const COMMAND: RequiredActionTerminal = {
  command: "rebuild --flake .#studio",
  on: [BUILD_BOX.id, TERMINAL_HOME_ID, LAPTOP.id],
  anywhere: true,
};
const REBUILD: RequiredAction = {
  id: "rebuild",
  target: "the build box",
  title: "Rebuild the build box's system",
  consequence: "Until then the build box keeps its old system.",
  instructions: ["Press Run in Terminal and then Return."],
  criterion: "It exits with status 0.",
  prerequisites: [],
  completion: { kind: "terminal" },
  terminal: COMMAND,
};

it.each<{ corrected: string; terminal: RequiredActionTerminal }>([
  { corrected: "command", terminal: { ...COMMAND, command: "rebuild --flake .#build-box" } },
  { corrected: "computers", terminal: { ...COMMAND, on: [BUILD_BOX.id, TERMINAL_HOME_ID] } },
])(
  "Run in Terminal pressed on the card from before its $corrected changed runs nothing",
  async ({ terminal }) => {
    const h = setup(fakeCrewmate());
    const sent: unknown[] = [];
    const steps = startTerminalSteps({
      homeName: () => "Studio",
      tasks: h.tasks,
      supervisor: h.supervisor,
      devices: { list: () => [BUILD_BOX, LAPTOP] as unknown as DeviceView[] },
      workDevices: {
        ask: (_computer, _order, args) => {
          sent.push(args);
          return new Promise(() => {});
        },
        version: () => ({ contract: "1.0.0", takesWork: true, changes: [TERMINAL_STEP] }),
        inReach: () => true,
      },
      standIns: {},
      terminals: {
        start: async () => ({ status: "no-terminal" }),
        ended: async () => ({ status: "unknown" }),
      },
      tell: () => {},
    });
    seedTask(h.tasks, { id: "nix-source", title: "Add a flake input", status: "completed" });
    h.tasks.delivery.declareRequiredActions(
      "nix-source",
      { cardId: "card-nix-1", offerId: "offer-1", actions: [REBUILD] },
      true,
    );
    await h.supervisor.watch.sweepGates(Date.now());
    const shown = () => {
      const card = h.cardStore.listOpen().find((open) => open.title === REBUILD.title);
      if (!card) throw new Error("the step has no card up");
      return card;
    };
    const press = async (card: ReturnType<typeof shown>, id: string) => {
      const { offerId, lifecycleId } = card;
      asAView(
        () =>
          h.supervisor.cardActions.act(card.id, REQUIRED_ACTION_TERMINAL, "chrome", undefined, {
            id,
            ...(offerId ? { offerId } : {}),
            ...(lifecycleId ? { lifecycleId } : {}),
          }),
        { view: BUILD_BOX.id },
      );
      await tick();
    };

    const before = shown();
    const revised = h.supervisor.cards.reviseRequiredAction(
      { actor: "firstmate" },
      {
        action: before.id,
        source: "nix-source",
        actionId: "rebuild",
        expectedGeneration: 1,
        patch: { terminal },
        reason: "It named the other computer",
        operationId: "correct-1",
        sameAction: true,
      },
    );
    expect(revised.effect).toBe("revised");

    await expect(press(before, "press-before")).rejects.toThrow(
      new CardChoiceUnavailableError("action-changed"),
    );
    expect(sent).toEqual([]);
    expect(shown().status).toBe("ready");
    // The refused press sets no computer aside, so the corrected card still opens its SSH review.
    const review = () =>
      steps.remote({
        kind: "terminal",
        task: before.taskId ?? "",
        card: before.id,
        generation: 2,
      })?.terminal;
    const { anywhere: _said, ...reviewed } = terminal;
    expect(review()).toEqual(reviewed);

    await press(shown(), "press-after");
    expect(sent).toEqual([[expect.objectContaining({ command: terminal.command, generation: 2 })]]);
  },
);
