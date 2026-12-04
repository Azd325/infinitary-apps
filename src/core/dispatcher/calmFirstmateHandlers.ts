import type { CoreInvokeChannel, InvokeRequest, InvokeResponse } from "@shared/ipc";
import type { Appearance } from "@shared/preferences";
import { calmFirstmateValue } from "@shared/settingValues";
import type { CoreServices } from "../coreServices";

type CalmFirstmateHandlers = {
  [C in Extract<
    CoreInvokeChannel,
    "inf:settings:calm-firstmate:get" | "inf:settings:calm-firstmate:set"
  >]: (...args: InvokeRequest<C>) => Promise<InvokeResponse<C>> | InvokeResponse<C>;
};

/**
 * The look's calm first mate alone (docs/renderer.md, "The calm first
 * mate"), which the phone's Appearance reads and sets. A set goes through
 * `setLook`, the look's own dispatched write, so every window hears the new
 * look and the trail says the change once, as a window's own switch does.
 */
export function calmFirstmateHandlers(
  services: CoreServices,
  setLook: (look: Appearance) => Promise<Appearance>,
): CalmFirstmateHandlers {
  return {
    "inf:settings:calm-firstmate:get": () => calmFirstmateValue(services.settings.getAppearance()),
    "inf:settings:calm-firstmate:set": async ({ on }) =>
      calmFirstmateValue(
        await setLook({ ...services.settings.getAppearance(), calmFirstmate: on }),
      ),
  };
}
