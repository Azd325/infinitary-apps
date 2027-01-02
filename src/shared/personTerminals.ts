import { z } from "zod";
import { terminalSizeSchema } from "./terminals.ts";

/**
 * A terminal the person opens for themselves (docs/terminals.md, "Your own
 * terminals"): where one can open, which are open and how one ended. What a
 * shell writes and what is typed in it go through the exchange every terminal
 * uses (./terminals.ts).
 */

/** How many of the person's terminals one computer runs at once. */
export const TERMINALS_PER_COMPUTER = 8;

/** A computer that only controls, as its own window names the terminals it runs itself. */
export const TERMINAL_OWN_ID = "own";

const runId = z.string().min(1).max(64);
const computerId = z.string().min(1).max(128);
const folder = z.string().min(1).max(4096);
const sizeFields = terminalSizeSchema.shape;

/** How a terminal ended: by itself, by the person, by a policy, or `lost` with the service holding it. */
export const personTerminalEndSchema = z.discriminatedUnion("how", [
  z.object({ how: z.literal("exited"), exit: z.number().int() }),
  z.object({ how: z.literal("closed") }),
  z.object({ how: z.literal("policy") }),
  z.object({ how: z.literal("lost") }),
]);
export type PersonTerminalEnd = z.infer<typeof personTerminalEndSchema>;

/** The orders the home sends the computer whose service runs the shell. */
export const PERSON_TERMINAL_OPEN_ORDER = "inf:computer-terminal:open";
export const PERSON_TERMINAL_LIST_ORDER = "inf:computer-terminal:list";
export const PERSON_TERMINAL_END_ORDER = "inf:computer-terminal:end";
export const PERSON_TERMINAL_CLOSED_ORDER = "inf:computer-terminal:closed";
export const PERSON_TERMINAL_PLACES_ORDER = "inf:computer-terminal:places";

/** One open, named by the window that asks, so asking again after a dropped link opens nothing twice. */
export const personTerminalOpenSchema = z.object({
  run: runId,
  /** Absent for the account's home folder. */
  folder: folder.optional(),
  ...sizeFields,
});
export type PersonTerminalOpen = z.infer<typeof personTerminalOpenSchema>;

export const heldPersonTerminalSchema = z.object({
  run: runId,
  folder,
  /** The folder is the account's home folder. */
  home: z.boolean(),
  /** The shell's name, such as zsh. */
  shell: z.string().min(1),
  startedAt: z.number(),
});
export type HeldPersonTerminal = z.infer<typeof heldPersonTerminalSchema>;

/** Why a computer opened nothing: its policy, its limit, no such folder, or no shell that starts. */
export const personTerminalRefusalSchema = z.enum(["off", "full", "folder-missing", "no-terminal"]);
export type PersonTerminalRefusal = z.infer<typeof personTerminalRefusalSchema>;

export const personTerminalOpenedSchema = z.discriminatedUnion("opened", [
  z.object({ opened: z.literal(true), terminal: heldPersonTerminalSchema }),
  z.object({ opened: z.literal(false), why: personTerminalRefusalSchema }),
]);
export type PersonTerminalOpened = z.infer<typeof personTerminalOpenedSchema>;

/** Whether End ended it. `running` names the command in front of the shell, null where nothing can say. */
export const personTerminalEndedSchema = z.discriminatedUnion("ended", [
  z.object({ ended: z.literal(true) }),
  z.object({ ended: z.literal(false), running: z.string().nullable() }),
]);
export type PersonTerminalEnded = z.infer<typeof personTerminalEndedSchema>;

export const personTerminalEndAskSchema = z.object({
  run: runId,
  /** The person was told a command still runs and ends it anyway. */
  sure: z.boolean(),
});

/** A project as the home knows it, for a computer to say whether its own copy is at the same place. */
export const terminalProjectAskSchema = z.object({
  id: z.string().min(1).max(128),
  folder,
  /** The same folder from the account's home folder, when it is under it. */
  underHome: folder.optional(),
  origin: z.string().min(1).max(4096).optional(),
});
export type TerminalProjectAsk = z.infer<typeof terminalProjectAskSchema>;

export const terminalPlaceFactsSchema = z.object({
  home: folder,
  projects: z.array(z.object({ id: z.string(), folder })),
  /** That computer's administrator policy turns the terminal off. */
  off: z.literal(true).optional(),
});
export type TerminalPlaceFacts = z.infer<typeof terminalPlaceFactsSchema>;

export const personTerminalOrders = {
  [PERSON_TERMINAL_OPEN_ORDER]: {
    effect: "change",
    request: z.tuple([personTerminalOpenSchema]),
    response: personTerminalOpenedSchema,
  },
  [PERSON_TERMINAL_LIST_ORDER]: {
    effect: "read",
    request: z.tuple([]),
    response: z.array(heldPersonTerminalSchema),
  },
  [PERSON_TERMINAL_END_ORDER]: {
    effect: "change",
    request: z.tuple([personTerminalEndAskSchema]),
    response: personTerminalEndedSchema,
  },
  // Answered once the shell ends, with how and never with what it showed.
  [PERSON_TERMINAL_CLOSED_ORDER]: {
    effect: "read",
    request: z.tuple([runId]),
    response: personTerminalEndSchema,
  },
  [PERSON_TERMINAL_PLACES_ORDER]: {
    effect: "read",
    request: z.tuple([z.array(terminalProjectAskSchema).max(1000)]),
    response: terminalPlaceFactsSchema,
  },
} as const;
export type PersonTerminalOrderChannel = keyof typeof personTerminalOrders;

export function isPersonTerminalOrderChannel(
  channel: string,
): channel is PersonTerminalOrderChannel {
  return Object.hasOwn(personTerminalOrders, channel);
}

/** Why a computer in reach opens no terminal for this window: its version, its switch or a policy. */
export const terminalPlaceClosedSchema = z.enum(["older", "switch", "policy"]);

/** A computer a window may open a terminal on, and the folders it may start in. */
export const terminalPlaceSchema = z.object({
  computer: computerId,
  name: z.string().min(1),
  /** The computer this window is on. */
  here: z.boolean(),
  closed: terminalPlaceClosedSchema.optional(),
  /** Each project's folder there, by the project's name. */
  projects: z.array(z.object({ name: z.string().min(1), folder })),
});
export type TerminalPlace = z.infer<typeof terminalPlaceSchema>;
export const terminalPlacesSchema = z.object({ places: z.array(terminalPlaceSchema) });

/** One open terminal as every paired window lists it. */
export const personTerminalSchema = heldPersonTerminalSchema.extend({
  computer: computerId,
  name: z.string().min(1),
  /** The project whose folder it started in. */
  project: z.string().min(1).optional(),
  /** Why this window may not show it. */
  closed: terminalPlaceClosedSchema.exclude(["older"]).optional(),
});
export type PersonTerminal = z.infer<typeof personTerminalSchema>;
export const personTerminalsSchema = z.object({ terminals: z.array(personTerminalSchema) });

export const personTerminalStartSchema = personTerminalOpenSchema.extend({ computer: computerId });
export type PersonTerminalStart = z.infer<typeof personTerminalStartSchema>;
export const personTerminalStartedSchema = z.discriminatedUnion("opened", [
  z.object({ opened: z.literal(true), terminal: personTerminalSchema }),
  /** Why nothing opened, in the person's words. */
  z.object({ opened: z.literal(false), words: z.string() }),
]);
export type PersonTerminalStarted = z.infer<typeof personTerminalStartedSchema>;

/** What the first mate's `show-terminal` names: a computer's place, or nothing for the last terminal. */
export const terminalShowSchema = z.strictObject({
  computer: z.string().trim().min(1).max(128).optional(),
});

/** Whether a computer's Terminal from your other devices was turned; false for one it does not fit. */
export const terminalSwitchAnswerSchema = z.object({ ok: z.boolean() });
