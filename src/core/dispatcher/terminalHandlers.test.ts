import { ACTIONS } from "@shared/actions";
import { expect, it } from "vitest";
import { commandReaches } from "../axi/commandDoor";
import type { CoreServices } from "../coreServices";
import { type CoreActor, createCoreDispatcher } from "../dispatcher";
import { TERMINAL_CHANNELS } from "./terminalHandlers";

// docs/terminals.md, "Who may use one": only the person's window opens, reads
// or types in a terminal. The first mate, a crewmate, a command and another
// computer's service are refused before anything is asked of a shell.

const SIZE = { cols: 80, rows: 16 };
const ASKS: Record<(typeof TERMINAL_CHANNELS)[number], unknown[]> = {
  "inf:terminal:start-step": [
    { task: "t1", generation: 1, computer: "this-mac", command: "true", ...SIZE },
  ],
  "inf:terminal:read": [{ run: "run-1", after: 0, waitMs: 0, ...SIZE }],
  "inf:terminal:type": [{ run: "run-1", data: "ls\r" }],
  "inf:terminal:resize": [{ run: "run-1", ...SIZE }],
  "inf:terminal:places": [],
  "inf:terminal:list": [],
  "inf:terminal:open": [{ run: "run-1", computer: "this-mac", ...SIZE }],
  "inf:terminal:end": [{ run: "run-1", sure: true }],
};

it("refuses every terminal request that is not a window's, and reaches no shell", async () => {
  const reached: string[] = [];
  const shells = new Proxy({}, { get: (_, asked) => () => reached.push(String(asked)) });
  const dispatch = createCoreDispatcher({
    services: { terminals: shells, terminalSteps: shells } as unknown as CoreServices,
    host: { app: { version: "1.0.0", platform: "darwin" } } as never,
    emit: () => {},
  });
  const askers: (CoreActor | undefined)[] = [
    undefined,
    { kind: "captain" },
    { kind: "firstmate" } as CoreActor,
    { kind: "device", deviceId: "box" },
  ];
  for (const channel of TERMINAL_CHANNELS)
    for (const asker of askers)
      await expect(
        (async () => dispatch(channel, ASKS[channel], asker))(),
        `${channel} from ${asker?.kind ?? "a command"}`,
      ).rejects.toThrow(/Only a window|outside its action catalog|not a request a computer/);
  expect(reached).toEqual([]);
});

it("gives the command and the first mate no way to open, read or type in one", () => {
  expect(TERMINAL_CHANNELS.filter((channel) => commandReaches(channel))).toEqual([]);
  const changes = Object.values(ACTIONS).map(({ change }): string | null => change);
  expect(TERMINAL_CHANNELS.filter((channel) => changes.includes(channel))).toEqual([]);
});
