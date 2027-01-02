import * as m from "@shared/i18n/messages.generated";
import type { PersonTerminal, TerminalPlace } from "@shared/personTerminals";
import { TERMINAL_HOME_ID } from "@shared/terminalStep";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { type FakeBridge, fakeBridge } from "./bridge";
import { ADDRESSES, LISTED_AT, openDevices, selectDevice, shown } from "./devicesTab";
import { freshHome } from "./freshHome";
import { openSize, openWindow } from "./window";

/**
 * The person's own terminals in the window (docs/terminals.md, "Your own
 * terminals"): a dropped ask is the same ask again, a computer the switch
 * closes says so, and Devices turns the switch and opens one there.
 */

const BOX = "box";
const PLACES: TerminalPlace[] = [
  { computer: TERMINAL_HOME_ID, name: "Studio", here: true, projects: [] },
  { computer: BOX, name: "Build box", here: false, closed: "switch", projects: [] },
];

function terminals(bridge: FakeBridge) {
  const held: PersonTerminal[] = [];
  bridge.answer("inf:terminal:places", { places: PLACES });
  bridge.answer("inf:terminal:list", () => ({ terminals: held }));
  bridge.answer("inf:terminal:resize", { ok: true });
  // The shell writes nothing yet, so each read waits.
  bridge.answer("inf:terminal:read", () => new Promise<never>(() => {}));
  return (computer: string, run: string) => {
    const terminal = {
      run,
      computer,
      name: "Studio",
      folder: "/home/me",
      home: true,
      shell: "zsh",
      startedAt: LISTED_AT,
    };
    held.push(terminal);
    return { opened: true as const, terminal };
  };
}

const lit = () =>
  document.querySelector<HTMLElement>('[data-terminal-places] [aria-selected="true"]');

test("a computer's row in Devices turns its switch and opens one shell there, and New terminal says which computer is closed", async () => {
  const bridge = fakeBridge(freshHome());
  const start = terminals(bridge);
  let on = true;
  let drops = 1;
  bridge.answer("inf:terminal:open", ({ computer, run }) => {
    if (drops-- > 0) throw new Error("The link dropped");
    return start(computer, run);
  });
  bridge.answer("inf:devices:list", () => [
    {
      id: BOX,
      kind: "work",
      name: "Build box",
      pairedAt: LISTED_AT,
      inReach: true,
      runs: [],
      abilities: { control: { on: false, fixed: "joined-before" }, work: { on: true } },
      opensTerminal: on,
    },
  ]);
  bridge.answer("inf:devices:addresses", ADDRESSES);
  bridge.answer("inf:devices:sign-ins", []);
  bridge.answer("inf:devices:nearby", { state: "off", user: null, macs: [] });
  bridge.answer("inf:standby:list", { standbys: [] });
  bridge.answer("inf:devices:set-terminal", (_id, next) => {
    on = next;
    return { ok: true };
  });
  await openSize();
  await openWindow(bridge);
  await openDevices();
  await selectDevice(BOX);
  const row = await shown(`[data-device-terminal="${BOX}"]`);
  const toggle = () => row.querySelector<HTMLElement>('[role="switch"]');
  expect(toggle()?.getAttribute("aria-checked")).toBe("true");
  toggle()?.focus();
  await userEvent.keyboard(" ");
  await expect.poll(() => toggle()?.getAttribute("aria-checked")).toBe("false");
  expect(bridge.requests("inf:devices:set-terminal")).toEqual([[BOX, false]]);
  await userEvent.keyboard(" ");
  await expect.poll(() => toggle()?.getAttribute("aria-checked")).toBe("true");

  row.querySelector<HTMLElement>("[data-device-terminal-open]")?.focus();
  await userEvent.keyboard("{Enter}");
  await shown("[data-terminal-shown]");
  // The ask the link dropped went again as the same ask, which opens one shell.
  const asks = bridge.requests("inf:terminal:open").map(([ask]) => ask);
  expect(asks).toMatchObject([{ computer: BOX }, { computer: BOX }]);
  expect(asks[1]?.run).toBe(asks[0]?.run);

  (await shown("[data-terminal-new]")).focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => lit()?.dataset.terminalPlace).toBe(TERMINAL_HOME_ID);
  expect(document.querySelector("[data-terminal-closed]")?.textContent).toBe(
    m.terminalClosedSwitch({ computer: "Build box" }),
  );
  // The closed row is no stop for the arrows.
  await userEvent.keyboard("{ArrowDown}");
  expect(lit()?.dataset.terminalPlace).toBe(TERMINAL_HOME_ID);
});
