import type { CaptainAction, RequiredAction } from "@shared/requiredActions";
import {
  TERMINAL_HOME_ID,
  type TerminalStepResult,
  type TerminalStepRun,
  terminalHerePressSchema,
} from "@shared/terminalStep";
import { describe, expect, it } from "vitest";
import { freeSpentMemory } from "../../../tests/helpers/spentMemory";
import {
  REQUIRED_ACTION_HERE,
  REQUIRED_ACTION_TERMINAL,
  requiredActionCard,
} from "../orchestrator/requiredActionCard";
import { openInMemoryDatabase } from "../storage/db";
import { seedTask } from "../tasks/seedTask";
import { TaskService } from "../tasks/taskService";
import { TerminalSteps } from "./terminalSteps";

// INF-19812's rules for a step's command (docs/required-actions.md, "Correcting the command"):
//
// 1. Every filing of one step names one command, whatever order filings and corrections come in.
// 2. A command runs only when the card pressed is the newest one and showed that command.
// 3. A command that is running never changes until its run ends.
//
// This bounded check plays every order of up to four events on the real task record, card and
// starts: the step's first filing, then up to three of its author filing it again, another task
// filing it, a correction, a press of the newest or the first card, and a run's end.

const HOME = { id: TERMINAL_HOME_ID, name: "Studio" };
const X = "rebuild --flake .#studio";
const Y = "rebuild --flake .#laptop";

const EVENTS = [
  "its author files it again with Y",
  "another task files it with X",
  "another task's merge files it with Y",
  "a correction to X",
  "a correction to Y",
  "a press of the newest card",
  "a press of the first card",
  "the run exits 0",
  "the run exits 3",
] as const;
type Event = (typeof EVENTS)[number];
type Way = "here" | "terminal" | "ssh";
/** `before` is the command the card says this one took the place of. */
type Shown = {
  generation: number;
  command: string;
  before?: string;
  here?: string;
  terminal?: string;
};

const step = (command: string): RequiredAction => ({
  id: "rebuild",
  sharedId: "rebuild-studio",
  target: "this Mac",
  title: "Rebuild this Mac's system",
  consequence: "Until then this Mac keeps its old system.",
  instructions: ["Run the command."],
  criterion: "It exits with status 0.",
  prerequisites: [],
  completion: { kind: "terminal" },
  terminal: { command, on: [HOME.id], anywhere: true },
});

function played(way: Way, counts: Record<"starts" | "stale" | "held" | "refused", number>) {
  const db = openInMemoryDatabase();
  const tasks = new TaskService({ db, strict: true, now: () => 1_000 });
  tasks.delivery.terminalComputers.set(() => [HOME]);
  let filings = 0;

  /**
   * One order of events on a step of its own, checked after each event. False for an order that
   * ends a run with none out: that event does nothing, so a shorter order already stands for it.
   */
  const play = async (events: readonly Event[]) => {
    const prefix = `case-${filings}`;
    const sources = [`${prefix}-a`, `${prefix}-b`];
    for (const id of sources) seedTask(tasks, { id, title: `Source ${id}`, status: "completed" });
    const sharedId = `${prefix}-step`;
    const ran: TerminalStepRun[] = [];
    let end: ((result: TerminalStepResult) => void) | undefined;
    let running: string | undefined;
    const steps = new TerminalSteps({
      task: (id) => {
        const record = tasks.get(id);
        return record
          ? { key: record.key, status: record.status, action: record.delivery?.captainAction }
          : undefined;
      },
      ready: (id) => tasks.delivery.captainActionReady(id),
      complete: (id, generation, run) =>
        tasks.delivery.completeCaptainAction(id, generation, "ran", run),
      opened: (id, run, last) =>
        run
          ? tasks.delivery.deferCaptainAction(id, { state: "ready", opened: run })
          : tasks.delivery.dropTerminalRun(id, last),
      offerAgain: () => {},
      say: () => {},
      computers: () => [{ ...HOME, opens: true, terminals: "here" }],
      inFrontOf: () => true,
      open: (_computer, run) => {
        ran.push(run);
        return new Promise((resolve) => {
          end = resolve;
        });
      },
      startHere: async (_computer, run) => {
        ran.push(run);
        return { status: "started" };
      },
      endedHere: () =>
        new Promise((resolve) => {
          end = resolve;
        }),
      endedThere: async () => ({ status: "unknown" }),
      tell: () => {},
    });
    const file = (source: string, command: string, atMerge = false) => {
      const offer = `offer-${filings++}`;
      const filed = {
        cardId: `card-${offer}`,
        offerId: offer,
        actions: [{ ...step(command), sharedId }],
      };
      // A merge files what was checked when its card went up, and asks nobody again.
      if (atMerge) tasks.delivery.activateRequiredActions(source, filed);
      else tasks.delivery.declareRequiredActions(source, filed, true);
    };
    const row = () =>
      tasks
        .listWithRequirementFrom(sources[0] ?? "", [sharedId])
        .find((record) => record.status === "open");
    const shown: Shown[] = [];
    /** The card as the step's person sees it now. */
    const show = (id: string, action: CaptainAction) => {
      const card = requiredActionCard(id, action, 1_000);
      const arg = (button: string) => {
        const effect = card.actions.find((entry) => entry.id === button)?.effect;
        return effect?.kind === "host" ? effect.arg : undefined;
      };
      const here = arg(REQUIRED_ACTION_HERE);
      const command = here ? terminalHerePressSchema.parse(JSON.parse(here)).command : "";
      shown.push({
        generation: action.generation,
        command,
        before: /data-inf-command-change>.*?<pre[^>]*>([^<]*)</s.exec(card.body)?.[1],
        here,
        terminal: arg(REQUIRED_ACTION_TERMINAL),
      });
    };
    const press = async (id: string, card: Shown | undefined) => {
      if (!card) return;
      const before = ran.length;
      const newest = shown.at(-1);
      if (way === "here")
        await steps.here({
          task: id,
          generation: card.generation,
          command: card.command,
          computer: HOME.id,
          cols: 80,
          rows: 24,
        });
      else if (way === "terminal") {
        if (!steps.check(card.terminal, id)) void steps.start(card.terminal);
      } else {
        const action = tasks.get(id)?.delivery?.captainAction;
        const review = steps.remote({
          kind: "terminal",
          task: id,
          generation: card.generation,
          card: action?.cardId ?? "",
        });
        if (review) {
          ran.push({
            runId: `ssh-${filings}-${ran.length}`,
            task: id,
            generation: card.generation,
            title: "",
            command: review.terminal.command,
          });
          const ended = review.start(ran.at(-1)?.runId ?? "");
          end = (result) => ended(result.status === "ran" ? result.exit : null);
        }
      }
      if (ran.length === before) {
        if (card.generation !== newest?.generation) counts.stale++;
        return;
      }
      counts.starts++;
      // Rule 2.
      expect(card.generation).toBe(newest?.generation);
      expect(ran.at(-1)?.command).toBe(card.command);
      running = card.command;
    };

    file(sources[0] ?? "", X);
    /** The step's command after the event before this one, and the one it took the place of. */
    let was: { step: string; command: string | undefined; before?: string } | undefined;
    for (const event of ["it is filed", ...events]) {
      const open = row();
      if (event === "its author files it again with Y" || event === "another task files it with X")
        try {
          if (event === "another task files it with X") file(sources[1] ?? "", X);
          else file(sources[0] ?? "", Y);
        } catch (error) {
          counts.refused++;
          expect(String(error)).toContain("one step has one command. In force: command ");
        }
      else if (event === "another task's merge files it with Y") file(sources[1] ?? "", Y, true);
      else if (event.startsWith("a correction") && open) {
        const requirement = open.delivery?.captainAction?.requirements[0];
        const result = tasks.delivery.reviseRequiredAction(open.id, {
          source: requirement?.source ?? "",
          actionId: "rebuild",
          expectedGeneration: open.delivery?.captainAction?.generation ?? 0,
          patch: {
            terminal: {
              command: event.endsWith("X") ? X : Y,
              on: [HOME.id],
              anywhere: true,
            },
          },
          reason: "The other computer's system",
          operationId: `op-${filings++}`,
          sameAction: true,
          by: { actor: "firstmate", label: "your first mate" },
          presented: false,
        });
        expect(result.effect === "refused").toBe(running !== undefined);
      } else if (event === "a press of the newest card" && open) await press(open.id, shown.at(-1));
      else if (event === "a press of the first card" && open) await press(open.id, shown[0]);
      else if (event.startsWith("the run exits")) {
        if (!end) {
          if (open)
            tasks.close(open.id, { status: "dropped", reason: "discarded", actor: "captain" });
          return false;
        }
        const held = open?.delivery?.captainAction?.commandNext !== undefined;
        end({ status: "ran", exit: event.endsWith("0") ? 0 : 3, output: "" });
        end = undefined;
        running = undefined;
        for (let turn = 0; turn < 4; turn++) await Promise.resolve();
        // How the old command ended says nothing of the one that takes its place.
        if (held) expect(row()).toBeDefined();
      }

      const now = row();
      const action = now?.delivery?.captainAction;
      if (!now || !action) continue;
      const commands = action.requirements.map((entry) => entry.action.terminal?.command);
      // Rule 1.
      expect(new Set(commands).size).toBe(1);
      // Rule 3.
      if (running !== undefined) {
        expect(commands[0]).toBe(running);
        if (action.commandNext) counts.held++;
        continue;
      }
      const presented = tasks.delivery.presentCaptainAction(now.id);
      if (presented) show(now.id, presented);
      if (was?.step !== now.id) was = { step: now.id, command: commands[0] };
      else if (was.command !== commands[0])
        was = { step: now.id, command: commands[0], before: was.command };
      // The card names the command in force, and the one before it once it changed.
      expect(shown.at(-1)?.command).toBe(commands[0]);
      expect(shown.at(-1)?.before).toBe(was.before);
    }
    const left = row();
    if (left) tasks.close(left.id, { status: "dropped", reason: "discarded", actor: "captain" });
    return true;
  };
  return { play, close: () => db.close() };
}

const orders = (length: number): Event[][] =>
  length === 0
    ? [[]]
    : orders(length - 1).flatMap((order) => EVENTS.map((event) => [...order, event]));

describe("a step's command through filings, corrections and runs (bounded check)", () => {
  it.each(["here", "terminal", "ssh"] as const)(
    "started %s: every order of up to three events after its filing",
    async (way) => {
      const counts = { starts: 0, stale: 0, held: 0, refused: 0 };
      let record = played(way, counts);
      let tried = 0;
      let cases = 0;
      // Each order is checked after every event, so the longest ones hold every shorter one.
      for (const order of orders(3)) {
        // A new record costs more than some forty orders; one holding every earlier order slows each later one.
        if (++tried % 243 === 0) {
          record.close();
          record = played(way, counts);
        }
        try {
          if (await record.play(order)) cases++;
        } catch (error) {
          throw new Error(`In the order ${JSON.stringify(order)}: ${String(error)}`, {
            cause: error,
          });
        }
        await freeSpentMemory();
      }
      record.close();
      // Every order of the seven events that need no run, and those that end one.
      expect(cases).toBeGreaterThan(7 ** 3);
      // The orders reach each thing the rules are about.
      for (const reached of Object.values(counts)) expect(reached).toBeGreaterThan(0);
    },
    60_000,
  );
});
