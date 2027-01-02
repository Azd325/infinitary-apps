import * as m from "@shared/i18n/messages.generated";
import { TERMINAL_HOME_ID } from "@shared/terminalStep";
import { useState } from "react";
import { Button, Switch } from "../design";
import { openTerminalOn } from "../terminals/personTerminals";

/**
 * A computer's terminal on its row (docs/terminals.md, "Who may use one"):
 * the button that opens one there, and whether the person's other devices may.
 */
export function DeviceTerminal({
  computerId,
  label,
  on,
  inFront,
  reached,
  onTurn,
}: {
  /** The computer's device id, or null for the first mate's own computer. */
  computerId: string | null;
  /** The computer's own name, never "This computer": each language's sentences take a name in place. */
  label: string;
  /** Absent where the home keeps no switch for it, such as an older home. */
  on?: boolean | undefined;
  /** This window runs on that computer, which its switch never closes. */
  inFront: boolean;
  /** A terminal could open there now. */
  reached: boolean;
  onTurn: (on: boolean) => Promise<void>;
}) {
  const [problem, setProblem] = useState<string | null>(null);
  if (on === undefined) return null;
  return (
    <fieldset className="fm-device-abilities" data-device-terminal={computerId ?? "this"}>
      <legend className="fm-device-abilities-label">{m.settingsDevicesTerminal()}</legend>
      <div
        className="fm-device-ability fm-device-terminal"
        data-device-terminal-switch={on ? "on" : "off"}
      >
        <span className="fm-device-ability-text">
          <span className="fm-device-ability-title">{m.settingsDevicesTerminalSwitch()}</span>
        </span>
        {reached && (on || inFront) && (
          <Button
            variant="secondary"
            size="sm"
            aria-label={m.settingsDevicesTerminalOpenNamed({ device: label })}
            data-device-terminal-open={computerId ?? "this"}
            onClick={() => void openTerminalOn(computerId ?? TERMINAL_HOME_ID)}
          >
            {m.settingsDevicesTerminalOpen()}
          </Button>
        )}
        <Switch
          checked={on}
          aria-label={m.settingsDevicesTerminalSwitchNamed({ device: label })}
          onChange={(next) => {
            setProblem(null);
            onTurn(next).catch((caught: unknown) =>
              setProblem(caught instanceof Error ? caught.message : m.settingsSaveFailed()),
            );
          }}
        />
      </div>
      {problem && (
        <span className="fm-device-ability-problem" role="alert">
          {problem}
        </span>
      )}
    </fieldset>
  );
}
