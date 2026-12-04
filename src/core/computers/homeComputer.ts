import { isCustomApiProvider } from "@shared/customApi";
import type { ForgesView } from "@shared/forges";
import type { RoutingSettings } from "@shared/quota";
import type { ComputerForges } from "@shared/signIns";
import type { AccountVault } from "../pi/accountVault";
import type { AccountChange, Computer } from "./computers";
import { type SignInsSource, signInsReport } from "./signInsReport";

/**
 * What the home keeps in step with its own accounts, beside the store: the
 * conversations bound to one, its served models, the model slots, routing's
 * pins, the first mate's account and the first-run gate. A computer that
 * runs work keeps none of these for its own accounts; the home reads its
 * rows back instead.
 */
export type HomeUpkeep = {
  served: { forget: (accountId: string) => void; refresh: (accountId: string) => unknown };
  /** Ends the conversations bound to a custom connection before its account goes. */
  disconnect: (accountId: string) => Promise<void>;
  forgetProvider: (providerId: string) => void;
  settings: {
    getRoutingSettings: () => RoutingSettings;
    setRoutingSettings: (settings: RoutingSettings) => void;
    getFirstmateAccount: () => string | null;
    setFirstmateAccount: (accountId: string | null) => void;
  };
  reconcile: () => void;
  /** Tells the window and the pickers that the models on offer changed. */
  modelsChanged: () => void;
};

export type HomeComputerOptions = {
  /** The home's own sign-ins, read in place. */
  report: Omit<SignInsSource, "vault" | "rows">;
  vault: AccountVault;
  /** Keep going on credits for the home's own account (`HomeQuota.setKeepGoingOnCredits`). */
  keepGoing: (accountId: string, on: boolean) => void;
  upkeep: HomeUpkeep;
  now: () => number;
};

/** The home through the computer port (`./computers.ts`): its own store, called directly. */
export function homeComputer(options: HomeComputerOptions): Computer {
  const said = async () => ({
    signIns: await signInsReport({ ...options.report, vault: options.vault }),
    asOf: options.now(),
  });
  return {
    id: null,
    place: null,
    reach: () => "here",
    supports: () => true,
    signIns: {
      said,
      // Its own sign-ins are read in place, so asking now is reading them.
      fresh: said,
      set: (change) => setHere(options, change),
    },
  };
}

async function setHere(options: HomeComputerOptions, change: AccountChange): Promise<void> {
  const { vault, upkeep } = options;
  switch (change.kind) {
    case "rename":
      vault.rename(change.accountId, change.label);
      upkeep.modelsChanged();
      return;
    case "set-enabled": {
      const { accountId, enabled } = change;
      vault.setEnabled(accountId, enabled);
      if (enabled && isCustomApiProvider(vault.get(accountId)?.providerId ?? ""))
        await vault.runtimeFor(accountId);
      if (enabled) void upkeep.served.refresh(accountId);
      upkeep.reconcile();
      upkeep.modelsChanged();
      return;
    }
    case "pin":
      vault.setPin(change.providerId, change.accountId);
      return;
    case "keep-going":
      options.keepGoing(change.accountId, change.on);
      return;
    case "remove":
      return removeHere(options, change.accountId);
  }
}

async function removeHere(options: HomeComputerOptions, accountId: string): Promise<void> {
  const { vault, upkeep } = options;
  const removed = vault.get(accountId);
  const custom = isCustomApiProvider(removed?.providerId ?? "");
  if (custom) {
    vault.customClose(accountId);
    await upkeep.disconnect(accountId);
  }
  await vault.remove(accountId);
  upkeep.served.forget(accountId);
  if (custom && removed) {
    upkeep.forgetProvider(removed.providerId);
    const routing = upkeep.settings.getRoutingSettings();
    upkeep.settings.setRoutingSettings({
      ...routing,
      pins: routing.pins.filter((pin) => pin.provider !== removed.providerId),
    });
  }
  upkeep.modelsChanged();
  // A removed flagship un-pins; the agent re-derives at the next idle
  // boundary and announces the move.
  if (!custom && upkeep.settings.getFirstmateAccount() === accountId)
    upkeep.settings.setFirstmateAccount(null);
  upkeep.reconcile();
}

/**
 * The home's sign-ins where projects live in the shape a computer reports
 * them: no project counts or flow, which only the home's own window draws.
 */
export function computerForgesOf(view: ForgesView): ComputerForges {
  return {
    signIns: view.signIns.map(({ projects: _here, ...row }) => row),
    hosts: view.hosts,
    ...(view.servers?.length ? { servers: view.servers } : {}),
    ...(view.githubCli ? { githubCli: true } : {}),
  };
}
