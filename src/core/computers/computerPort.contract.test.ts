import type { DeviceView } from "@shared/devices";
import { computerContract, ownStore } from "../../../tests/helpers/computerContract";
import { DeviceOutOfReachError } from "../connection/connection";
import { CONTRACT_CHANGES } from "../connection/contractChanges";
import { DeviceSignIns } from "../devices/deviceSignIns";
import type { HeldForges } from "../helper/forges";
import { SignInHost } from "../helper/signIns";
import { openInMemoryDatabase } from "../storage/db";
import { SettingsStore } from "../storage/settingsStore";
import { deviceComputer } from "./deviceComputer";
import { homeComputer } from "./homeComputer";

/** No sign-in where projects live, on either side: this suite is about accounts. */
const NO_FORGES = { signIns: [], hosts: [] };

computerContract("the home's own", async () => {
  const { vault, accounts } = await ownStore("infinitary-computer-port-home-");
  const db = openInMemoryDatabase();
  const settings = new SettingsStore(db);
  const computer = homeComputer({
    report: { providers: () => [], allowance: () => null, forges: () => NO_FORGES },
    vault,
    keepGoing: (accountId, on) => vault.setKeepGoingOnCredits(accountId, on),
    upkeep: {
      served: { forget: () => {}, refresh: () => undefined },
      disconnect: async () => {},
      forgetProvider: () => {},
      settings,
      reconcile: () => {},
      modelsChanged: () => {},
    },
    now: Date.now,
  });
  return {
    world: {
      computer,
      vault,
      close: async () => {
        await vault.swept();
        db.close();
      },
    },
    accounts,
  };
});

const MINI: DeviceView = { id: "mini", kind: "work", name: "Mac mini", pairedAt: 1 };

computerContract("a computer that runs work's", async () => {
  const { vault, accounts } = await ownStore("infinitary-computer-port-there-");
  let inReach = true;
  // The link between the two, called directly: the connection is not what this suite is about.
  let signIns: DeviceSignIns | undefined;
  const host = new SignInHost({
    accounts: {
      vault,
      providers: () => [],
      allowance: () => null,
      readAllowance: async () => null,
      close: () => {},
    },
    forges: { view: () => NO_FORGES, cancel: () => {} } as unknown as HeldForges,
    tell: async (channel, args) => {
      if (!inReach || !signIns) throw new DeviceOutOfReachError();
      const [said] = args as [never];
      return channel === "inf:work:sign-ins" ? signIns.changed(MINI.id, said) : { ok: true };
    },
    log: () => {},
    homeChanges: () => CONTRACT_CHANGES.names,
  });
  signIns = new DeviceSignIns({
    devices: () => [MINI],
    work: {
      ask: async (_deviceId, channel, args) => {
        if (!inReach) throw new DeviceOutOfReachError();
        return host.answer(channel, args);
      },
      onWorkDevice: () => () => {},
      inReach: () => inReach,
      version: () => ({
        contract: "16.0.0",
        takesWork: true,
        changes: [...CONTRACT_CHANGES.names],
      }),
    },
    emit: () => {},
    broadcastEvent: () => {},
  });
  const there = signIns;
  const computer = deviceComputer(
    {
      signIns: there,
      reachOf: () => (inReach ? "in-reach" : "out-of-reach"),
      changesOf: () => CONTRACT_CHANGES.names,
    },
    MINI.id,
  );
  return {
    world: {
      computer,
      vault,
      drop: () => {
        inReach = false;
      },
      close: async () => {
        there.dispose();
        await host.close();
      },
    },
    accounts,
  };
});
