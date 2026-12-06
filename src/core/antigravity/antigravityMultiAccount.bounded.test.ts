import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ANTIGRAVITY_PROVIDER_ID } from "@shared/antigravity";
import { describe, expect, it } from "vitest";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { createAccountStore } from "../models/accountStore";
import type { PushedWindow } from "../quota/pushedQuota";
import { AntigravityHome } from "./antigravityHome";
import { AntigravityAllowance, antigravityAccounts } from "./antigravityUsage";

/**
 * Formal verification (bounded check, INF-9071 part 3):
 * Rule: "For every combination of up to three Antigravity accounts (each
 * enabled or paused, signed in or signed out) and every choice of active
 * account (including none), background working reads and background offer
 * checks never touch an inactive account, and an active account's run-out
 * reads each other enabled signed-in account at most once per run-out episode."
 */

const WEEKLY: PushedWindow = {
  windowId: "seven_day",
  status: "allowed",
  utilization: 0.2,
  resetsAt: 1_800_000_000_000,
  at: 1_799_000_000_000,
};

type AccountState = { id: string; enabled: boolean; signedOut: boolean };

function allAccountStates(ids: readonly string[]): AccountState[][] {
  const results: AccountState[][] = [];
  const total = 1 << (ids.length * 2);
  for (let mask = 0; mask < total; mask++) {
    const combo: AccountState[] = [];
    for (let i = 0; i < ids.length; i++) {
      const bits = (mask >> (i * 2)) & 0b11;
      const id = ids[i];
      if (!id) continue;
      combo.push({
        id,
        enabled: (bits & 1) === 1,
        signedOut: (bits & 2) === 2,
      });
    }
    results.push(combo);
  }
  return results;
}

describe("bounded formal verification: Antigravity multi-account read isolation", () => {
  it("never reads an inactive account during working turns, and reads others at most once per run-out episode (exhaustive over all 304 2- and 3-account states)", async () => {
    let cases = 0;
    for (const ids of [
      ["acct_1", "acct_2"],
      ["acct_1", "acct_2", "acct_3"],
    ]) {
      const states = allAccountStates(ids);
      const pins: (string | undefined)[] = [undefined, ...ids];
      for (const accounts of states) {
        for (const activePin of pins) {
          cases += 1;
          const readLog: string[] = [];
          let inFlight = 0;
          let maxConcurrent = 0;
          let workingCallbackCount = 0;
          const signedOutSet = new Set(accounts.filter((a) => a.signedOut).map((a) => a.id));
          const allowance = new AntigravityAllowance({
            accounts: antigravityAccounts(
              () =>
                accounts.map((a) => ({
                  id: a.id,
                  providerId: ANTIGRAVITY_PROVIDER_ID,
                  enabled: a.enabled,
                })),
              (id) => signedOutSet.has(id),
            ),
            activeAccountId: () => activePin,
            record: () => {},
            onWorkingRead: () => {
              workingCallbackCount += 1;
            },
            read: async (account) => {
              inFlight += 1;
              maxConcurrent = Math.max(maxConcurrent, inFlight);
              if (account) readLog.push(account.id);
              await Promise.resolve();
              inFlight -= 1;
              return { status: "ok", windows: [WEEKLY] };
            },
            every: () => () => {},
          });

          // 1. Working turn read: must touch ONLY activePin (when enabled and signed-in), never an inactive account.
          const activeRow = accounts.find((a) => a.id === activePin);
          const expectedWorking = activeRow?.enabled && !activeRow.signedOut ? [activeRow.id] : [];
          allowance.onTurn(true);
          // Let the queued working read and its onWorkingRead callback settle.
          await new Promise<void>((resolve) => setImmediate(resolve));
          allowance.onTurn(false);
          expect(readLog).toEqual(expectedWorking);
          expect(workingCallbackCount).toBe(expectedWorking.length);

          // 2. Active run-out: reads each other enabled signed-in account at most once per episode.
          if (activePin !== undefined) {
            readLog.length = 0;
            const expectedOthers = accounts
              .filter((a) => a.id !== activePin && a.enabled && !a.signedOut)
              .map((a) => a.id);
            await allowance.onActiveRunOut(activePin);
            expect(readLog).toEqual(expectedOthers);

            // Second run-out call in the same episode must read nothing.
            readLog.length = 0;
            await allowance.onActiveRunOut(activePin);
            expect(readLog).toEqual([]);

            // After clearing the episode, a new run-out reads each other eligible account once.
            allowance.clearRunOut(activePin);
            await allowance.onActiveRunOut(activePin);
            expect(readLog).toEqual(expectedOthers);
          }

          // 3. Person's press: reads every enabled signed-in account once, active first, never concurrently.
          readLog.length = 0;
          const eligible = accounts.filter((a) => a.enabled && !a.signedOut).map((a) => a.id);
          const expectedPress =
            activePin && eligible.includes(activePin)
              ? [activePin, ...eligible.filter((id) => id !== activePin)]
              : eligible;
          await allowance.onPress();
          expect(readLog).toEqual(expectedPress);
          expect(maxConcurrent).toBeLessThanOrEqual(1);
        }
      }
    }
    expect(cases).toBe(304);
  });

  it("background offer checks touch only the active account across all 48 2-account states", async () => {
    const ids = ["acct_1", "acct_2"];
    const states = allAccountStates(ids);
    const pins: (string | undefined)[] = [undefined, ...ids];
    let cases = 0;

    for (const accounts of states) {
      for (const activePin of pins) {
        cases += 1;
        const accountsDir = join(scratchDir("infinitary-fv-offers-"), "accounts");
        mkdirSync(accountsDir, { recursive: true });
        writeFileSync(
          join(accountsDir, "registry.json"),
          JSON.stringify({
            version: 1,
            accounts: accounts.map((a, idx) => ({
              id: a.id,
              providerId: ANTIGRAVITY_PROVIDER_ID,
              kind: "subscription_oauth",
              label: `Account ${idx + 1}`,
              enabled: a.enabled,
              createdAt: idx + 1,
            })),
            pins: activePin ? { [ANTIGRAVITY_PROVIDER_ID]: activePin } : {},
            oneActiveMigrated: [ANTIGRAVITY_PROVIDER_ID],
          }),
        );
        const checked: string[] = [];
        const home = new AntigravityHome({
          readUsage: async () => ({ status: "missing" }),
        });
        // Intercept backend.checkOffers directly so all 48 cases run deterministically in milliseconds.
        home.backend.checkOffers = async (ref) => {
          checked.push(ref.accountId);
          return { outcome: "opened", offered: [], tierChanged: false };
        };
        const { vault, served } = createAccountStore(
          { accountsDir },
          {
            backends: [home.backend],
            antigravityOffers: home.offers,
            packaged: false,
            claudeConfigDir: () => join(accountsDir, "no-claude"),
            rail: { protectedIds: () => [] },
          },
        );
        for (const a of accounts) {
          if (a.signedOut) vault.noteCutOff(a.id, { class: "signed_out" });
        }
        home.connect(
          vault,
          { record: () => {} },
          { latest: () => undefined, refresh: async () => undefined },
          (accountId, cutOff) => vault.noteCutOff(accountId, cutOff),
          { served, accountsDir },
        );

        await home.checkOffers();
        const activeRow = accounts.find((a) => a.id === activePin);
        const expected = activeRow?.enabled && !activeRow.signedOut ? [activeRow.id] : [];
        expect(checked).toEqual(expected);
      }
    }
    expect(cases).toBe(48);
  });
});
