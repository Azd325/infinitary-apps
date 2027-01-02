import type { ScriptedArgs } from "../../helpers/scriptedCalls";
import type { Scenario } from "../mockProvider";
import { calledTool, isTaskRequest } from "../providerRequest";

/** The task whose crewmate finds another task's step with a wrong command. */
export const CORRECTING_TASK = "Check the rebuild commands";

/** That crewmate corrects the step through its own command, then ends its turn in words. */
export function correctStep(correction: () => ScriptedArgs<"revise_required_action">): Scenario {
  return () =>
    ({ isFirstmate, wantsStream, body }) => {
      if (isFirstmate || !wantsStream || !isTaskRequest(body, CORRECTING_TASK)) return undefined;
      return calledTool(body, "revise_required_action")
        ? { text: "The step names the right command now." }
        : { calls: [{ name: "revise_required_action", args: correction() }] };
    };
}
