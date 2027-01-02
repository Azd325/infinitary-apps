import { z } from "zod";
import {
  personTerminalEndAskSchema,
  personTerminalEndedSchema,
  personTerminalStartedSchema,
  personTerminalStartSchema,
  personTerminalsSchema,
  terminalPlacesSchema,
  terminalShowSchema,
} from "../personTerminals";
import {
  terminalAnswerSchema,
  terminalKeysSchema,
  terminalReadSchema,
  terminalResizeSchema,
  terminalStepStartedSchema,
  terminalStepStartSchema,
  terminalTypeSchema,
} from "../terminals";
import { type ChannelDeclaration, okSchema } from "./common";

/**
 * A terminal inside Infinitary (docs/terminals.md), from any window: only a
 * window asks these (`VIEWER_CHANNELS`), and nothing records what they carry.
 */
export const terminalChannels = {
  // The person's Return at the prompt in a step's card; what it refuses, it says.
  "inf:terminal:start-step": {
    effect: "change",
    surface: "core",
    reach: "views",
    request: z.tuple([terminalStepStartSchema]),
    response: terminalStepStartedSchema,
  },
  // What the shell wrote after what this window drew, waiting a moment for something new.
  "inf:terminal:read": {
    effect: "read",
    surface: "core",
    reach: "views",
    request: z.tuple([terminalReadSchema]),
    response: terminalAnswerSchema,
  },
  "inf:terminal:type": {
    effect: "change",
    surface: "core",
    reach: "views",
    request: z.tuple([terminalTypeSchema]),
    response: terminalKeysSchema,
  },
  "inf:terminal:resize": {
    effect: "change",
    surface: "core",
    reach: "views",
    request: z.tuple([terminalResizeSchema]),
    response: terminalKeysSchema,
  },
  // Where the person may open a terminal of their own, this window's own computer first.
  "inf:terminal:places": {
    effect: "read",
    surface: "core",
    reach: "views",
    request: z.tuple([]),
    response: terminalPlacesSchema,
  },
  "inf:terminal:list": {
    effect: "read",
    surface: "core",
    reach: "views",
    request: z.tuple([]),
    response: personTerminalsSchema,
  },
  // Opens one shell for its `run`, however often a window asks.
  "inf:terminal:open": {
    effect: "change",
    surface: "core",
    reach: "views",
    request: z.tuple([personTerminalStartSchema]),
    response: personTerminalStartedSchema,
  },
  // A command still running keeps it open until the person is sure.
  "inf:terminal:end": {
    effect: "change",
    surface: "core",
    reach: "views",
    request: z.tuple([personTerminalEndAskSchema]),
    response: personTerminalEndedSchema,
  },
  // The first mate's show-terminal (primitives/app-actions.md): the
  // captain's windows open their terminals, on a computer's place when it
  // names one. It starts no shell.
  "inf:terminal:show": {
    effect: "change",
    surface: "core",
    reach: "home",
    request: z.tuple([terminalShowSchema]),
    response: okSchema,
  },
} as const satisfies Record<string, ChannelDeclaration>;
