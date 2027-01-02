import type { CaptainAction, RequiredAction, StepCommandChange } from "@shared/requiredActions";
import { type RequiredActionTerminal, sameTerminal } from "@shared/terminalStep";

/**
 * One step has one command (docs/required-actions.md, "Correcting the command"): every filing of
 * it names the same one whatever order filings and corrections come in, and it never changes
 * while a run of it is out.
 */

type Runs = Pick<CaptainAction, "opened" | "lastRun" | "commandChange" | "commandNext">;

/** The command a step has now: every filing that names one names this one. */
export function commandOf(action: CaptainAction | undefined): RequiredActionTerminal | undefined {
  return commandIn(action?.requirements ?? []);
}

/** The command these filings of one step name, past any that name none. */
export function commandIn(
  filings: CaptainAction["requirements"],
): RequiredActionTerminal | undefined {
  return filings.find((entry) => entry.action.terminal)?.action.terminal;
}

/** Each filing that names a command, naming `terminal` instead; with none, no filing names one. */
export function withCommand(
  requirements: CaptainAction["requirements"],
  terminal: RequiredActionTerminal | undefined,
): CaptainAction["requirements"] {
  return requirements.map((entry) => {
    if (!entry.action.terminal) return entry;
    const { terminal: _was, ...action } = entry.action;
    return { ...entry, action: terminal ? { ...action, terminal } : action };
  });
}

/** What the card says of a command that took another's place; a step that had or has none says nothing. */
export function commandChanged(
  previous: RequiredActionTerminal | undefined,
  next: RequiredActionTerminal | undefined,
  change: Omit<StepCommandChange, "previous">,
): Pick<CaptainAction, "commandChange"> {
  return previous && next ? { commandChange: { ...change, previous } } : {};
}

/**
 * A step as `source` files it, perhaps again. Its command stays what another filing of the step
 * names, and what is running stays until it ends, when the step takes the newly filed one
 * (`afterRun`). `adopted` says the filing named another command than the one it joined.
 */
export function filedCommand(
  prior: CaptainAction | undefined,
  source: string,
  filed: RequiredAction,
  at: number,
): { action: RequiredAction; runs: Runs; adopted?: true } {
  if (!prior) return { action: filed, runs: {} };
  const { opened, lastRun, commandChange, commandNext } = prior;
  const kept: Runs = {
    ...(opened ? { opened } : {}),
    ...(lastRun ? { lastRun } : {}),
    ...(commandChange ? { commandChange } : {}),
  };
  const others = prior.requirements.filter(
    (entry) => entry.source !== source || entry.action.id !== filed.id,
  );
  const shared = commandIn(others);
  if (shared) {
    const adopted = filed.terminal !== undefined && !sameTerminal(filed.terminal, shared);
    return {
      action: adopted ? { ...filed, terminal: shared } : filed,
      runs: { ...kept, ...(commandNext ? { commandNext } : {}) },
      ...(adopted ? { adopted } : {}),
    };
  }
  const now = commandOf(prior);
  if (sameTerminal(now, filed.terminal)) return { action: filed, runs: kept };
  if (opened && now)
    return {
      action: { ...filed, terminal: now },
      runs: {
        ...kept,
        commandNext: { taskId: source, ...(filed.terminal ? { terminal: filed.terminal } : {}) },
      },
    };
  return {
    action: filed,
    runs: commandChanged(now, filed.terminal, {
      by: "refiled",
      taskId: source,
      at,
      generation: prior.generation + 1,
    }),
  };
}

/** The step once its run ended: it takes the command filed meanwhile, which no run has tried yet. */
export function afterRun(action: CaptainAction, at: number): CaptainAction {
  const { commandNext, ...kept } = action;
  if (!commandNext) return action;
  const { lastRun: _old, commandChange: _said, ...rest } = kept;
  const generation = action.generation + 1;
  return {
    ...rest,
    requirements: withCommand(action.requirements, commandNext.terminal),
    generation,
    state: "blocked",
    ...commandChanged(commandOf(action), commandNext.terminal, {
      by: "refiled",
      taskId: commandNext.taskId,
      at,
      generation,
    }),
  };
}

/** A command as a refusal spells it for a model that must file the same one. */
export function commandInForce(terminal: RequiredActionTerminal | undefined): string {
  // i18n-exempt: a refusal served to the model stays English
  if (!terminal) return "no command";
  // i18n-exempt: a refusal served to the model stays English
  return `command ${JSON.stringify(terminal.command)}, on ${terminal.on.join(", ")}, ${terminal.folder ? `folder ${terminal.folder}` : terminal.anywhere ? "anywhere: true" : "no folder named (file yours with anywhere: true)"}, ${terminal.version ? `version ${terminal.version}` : "no version named"}`;
}
