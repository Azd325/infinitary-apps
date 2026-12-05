import { existsSync, lstatSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ANTIGRAVITY_PROVIDER_ID } from "@shared/antigravity";
import type { CutOff } from "@shared/authFailure";
import { describe, expect, it } from "vitest";
import type { AgyScenario } from "../../../tests/helpers/agyStandIn";
import { codingSpec } from "../../../tests/helpers/codingSession";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { seatSessionSpec } from "../orchestrator/seat";
import { appPathsFor } from "../paths";
import { AntigravityAuthBackend } from "./antigravityAuth";
import {
  antigravityAccountHome,
  antigravityAppDataDir,
  antigravityTokenFile,
  applyAntigravityLink,
  writeAntigravityFolder,
} from "./antigravityFolder";
import { AntigravitySession } from "./antigravitySession";
import { AntigravityAllowance } from "./antigravityUsage";

/**
 * Intent: INF-9071 part 2 (approved plan, first_account=own-folder):
 * - Crewmates on a folder account pass --gemini-dir <account>/home/.gemini and
 *   AGY_CLI_FORCE_FILE_TOKEN_STORAGE=1.
 * - The first mate seat keeps its own seatHome for agent.md and mcp_config.json
 *   and reaches the folder account's sign-in via an antigravity-cli folder link.
 * - Missing token file at run start fails closed with signed_out without spawning agy.
 * - Offer check runs on the folder with the file switch and keeps the folder intact.
 */

const ACP_STAND_IN = join(import.meta.dirname, "../../../tests/helpers/agyStandIn.ts");
const CMD_STAND_IN = join(import.meta.dirname, "../../../tests/helpers/agyCommandStandIn.ts");

function acpStandIn(scenario: AgyScenario) {
  const dir = scratchDir("infinitary-agy-folder-acp-");
  const scenarioPath = join(dir, "scenario.json");
  const logPath = join(dir, "log.jsonl");
  writeFileSync(scenarioPath, JSON.stringify(scenario));
  writeFileSync(logPath, "");
  const launch = () => ({
    command: process.execPath,
    args: [ACP_STAND_IN, scenarioPath, logPath],
  });
  const log = () =>
    readFileSync(logPath, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line) as Record<string, unknown>);
  return { launch, log };
}

function seedAccountFolder() {
  const accountDir = scratchDir("infinitary-agy-acct-folder-");
  const geminiDir = writeAntigravityFolder(accountDir);
  const appData = antigravityAppDataDir(geminiDir);
  mkdirSync(appData, { recursive: true, mode: 0o700 });
  const tokenFile = antigravityTokenFile(geminiDir);
  writeFileSync(tokenFile, "{}", { mode: 0o600 });
  return { accountDir, geminiDir, appData, tokenFile };
}

describe("Antigravity per-account folder isolation", () => {
  it("keeps the task's crew folder, links antigravity-cli to the account folder, and fails closed when the token is gone", async () => {
    const { geminiDir, appData, tokenFile } = seedAccountFolder();
    const agy = acpStandIn({
      version: "1.5.25",
      models: [{ id: "gemini-4-neon", name: "Gemini 4 Neon" }],
      currentModel: "gemini-4-neon",
      turns: [],
    });
    const cwd = scratchDir("infinitary-agy-cwd-");
    const recordDir = scratchDir("infinitary-agy-rec-");
    const crewHome = join(recordDir, "antigravity");
    const cutOffs: [string, CutOff][] = [];

    const spec = codingSpec({
      binding: { backend: "antigravity", accountId: "acct_folder" },
      cwd,
      instructions: "Test crewmate.",
      tools: [],
      recordDir,
      model: { provider: ANTIGRAVITY_PROVIDER_ID, id: "gemini-4-neon" },
    });

    const session = await AntigravitySession.open(spec, {
      clientVersion: "0.0.0",
      launch: agy.launch,
      accountFolder: () => geminiDir,
      onCutOff: (id, cutOff) => cutOffs.push([id, cutOff]),
    });
    session.dispose();
    await session.closed();

    const started = agy.log().find((entry) => entry.started !== undefined);
    expect(started).toMatchObject({
      started: { geminiDir: crewHome },
      fileTokenStorage: "1",
      autoUpdate: "true",
      appDataLink: appData,
    });
    expect(lstatSync(join(crewHome, "antigravity-cli")).isSymbolicLink()).toBe(true);

    // Removing the token file refuses the next run with signed_out without spawning agy.
    const countBefore = agy.log().length;
    rmSync(tokenFile, { force: true });
    await expect(
      AntigravitySession.open(spec, {
        clientVersion: "0.0.0",
        launch: agy.launch,
        accountFolder: () => geminiDir,
        onCutOff: (id, cutOff) => cutOffs.push([id, cutOff]),
      }),
    ).rejects.toThrow(/signed out|sign in/i);
    expect(cutOffs).toEqual([["acct_folder", { class: "signed_out" }]]);
    expect(agy.log()).toHaveLength(countBefore);
  });

  it("links the seat's antigravity-cli to the active folder account and unlinks for a legacy account", async () => {
    const { geminiDir, appData } = seedAccountFolder();
    const home = scratchDir("infinitary-agy-seat-");
    const paths = appPathsFor(home);
    mkdirSync(paths.firstmateHomeDir, { recursive: true });
    const seatHome = paths.firstmateAntigravityDir;
    const agy = acpStandIn({
      version: "1.5.25",
      commands: ["plan", "grill-me", "learn"],
      models: [{ id: "gemini-4-neon", name: "Gemini 4 Neon" }],
      currentModel: "gemini-4-neon",
      turns: [],
    });
    const spec = seatSessionSpec({
      paths,
      binding: { backend: "antigravity", accountId: "acct_folder" },
      model: { provider: ANTIGRAVITY_PROVIDER_ID, id: "gemini-4-neon" },
      tools: [],
    });

    const folderSeat = await AntigravitySession.open(spec, {
      clientVersion: "0.0.0",
      launch: agy.launch,
      seatHome,
      accountFolder: () => geminiDir,
    });
    folderSeat.dispose();
    await folderSeat.closed();

    const started = agy.log().find((entry) => entry.started !== undefined);
    expect(started).toMatchObject({
      started: { geminiDir: seatHome, agent: "infinitary-firstmate" },
      fileTokenStorage: "1",
      autoUpdate: "true",
      appDataLink: appData,
    });
    expect(lstatSync(join(seatHome, "antigravity-cli")).isSymbolicLink()).toBe(true);

    // Switching the seat to a legacy terminal account removes the folder link.
    const legacySeat = await AntigravitySession.open(spec, {
      clientVersion: "0.0.0",
      launch: agy.launch,
      seatHome,
      accountFolder: () => undefined,
    });
    legacySeat.dispose();
    await legacySeat.closed();
    expect(existsSync(join(seatHome, "antigravity-cli"))).toBe(false);
  });

  it("moves pre-folder antigravity-cli contents into the account folder on first link without overwriting the token", () => {
    const { geminiDir, appData, tokenFile } = seedAccountFolder();
    writeFileSync(tokenFile, '{"token":"keep-me"}', { mode: 0o600 });
    const hostDir = scratchDir("infinitary-agy-prefolder-host-");
    const oldAppData = join(hostDir, "antigravity-cli");
    mkdirSync(join(oldAppData, "conversations"), { recursive: true, mode: 0o700 });
    mkdirSync(join(oldAppData, "brain", "conv-1"), { recursive: true, mode: 0o700 });
    writeFileSync(join(oldAppData, "conversations", "conv-1.pb"), "saved-conv");
    writeFileSync(join(oldAppData, "brain", "conv-1", "note.md"), "saved-note");
    writeFileSync(join(oldAppData, "antigravity-oauth-token"), '{"token":"stale"}');

    applyAntigravityLink({ from: oldAppData, to: appData });

    expect(lstatSync(oldAppData).isSymbolicLink()).toBe(true);
    expect(readFileSync(join(appData, "conversations", "conv-1.pb"), "utf8")).toBe("saved-conv");
    expect(readFileSync(join(appData, "brain", "conv-1", "note.md"), "utf8")).toBe("saved-note");
    expect(readFileSync(tokenFile, "utf8")).toBe('{"token":"keep-me"}');
    expect(
      readFileSync(join(geminiDir, "antigravity-cli", "conversations", "conv-1.pb"), "utf8"),
    ).toBe("saved-conv");
  });

  it("skips usage read and records signed_out when a folder account's token file is missing", async () => {
    const { geminiDir, tokenFile } = seedAccountFolder();
    rmSync(tokenFile, { force: true });
    const signedOutIds: string[] = [];
    let readCalls = 0;
    const allowance = new AntigravityAllowance({
      accounts: () => [{ id: "acct_folder", enabled: true, signedOut: false, geminiDir }],
      record: () => {},
      onSignedOut: (id) => signedOutIds.push(id),
      read: async () => {
        readCalls += 1;
        return { status: "missing" };
      },
    });

    expect(await allowance.onPress()).toBe(false);
    expect(signedOutIds).toEqual(["acct_folder"]);
    expect(readCalls).toBe(0);
  });

  it("runs the default allowance read with HOME and file-token storage for a folder account", async () => {
    const { accountDir, geminiDir } = seedAccountFolder();
    const dir = scratchDir("infinitary-agy-usage-default-");
    const scenarioPath = join(dir, "scenario.json");
    const logPath = join(dir, "log.jsonl");
    const report = readFileSync("tests/fixtures/antigravity/usage-report.json", "utf8");
    writeFileSync(scenarioPath, JSON.stringify({ print: { stdout: report, exit: 0 } }));
    writeFileSync(logPath, "");
    const recorded: unknown[] = [];
    const allowance = new AntigravityAllowance({
      accounts: () => [{ id: "acct_folder", enabled: true, signedOut: false, geminiDir }],
      record: (accountId, window) => recorded.push([accountId, window.windowId]),
      launch: () => ({
        command: process.execPath,
        args: [CMD_STAND_IN, scenarioPath, logPath, "-p", "/usage", "--output-format", "json"],
      }),
    });

    expect(await allowance.onPress()).toBe(true);
    expect(recorded).toEqual([["acct_folder", "seven_day"]]);
    const log = readFileSync(logPath, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(log[0]).toMatchObject({
      env: expect.objectContaining({
        AGY_CLI_FORCE_FILE_TOKEN_STORAGE: "1",
        AGY_CLI_DISABLE_AUTO_UPDATE: "true",
        AGY_CLI_HIDE_ACCOUNT_INFO: "true",
        HOME: antigravityAccountHome(accountDir),
      }),
    });
  });

  it("checks offers on a folder account with file-token storage and keeps the folder intact", async () => {
    const { accountDir, geminiDir, tokenFile } = seedAccountFolder();
    const dir = scratchDir("infinitary-agy-offer-cmd-");
    const scenarioPath = join(dir, "scenario.json");
    const logPath = join(dir, "log.jsonl");
    writeFileSync(
      scenarioPath,
      JSON.stringify({
        acp: {
          tier: "Google AI Pro",
          models: [{ id: "gemini-4-neon", name: "Gemini 4 Neon" }],
          turns: [],
        },
      }),
    );
    writeFileSync(logPath, "");
    const backend = new AntigravityAuthBackend({
      program: () => ({
        command: process.execPath,
        args: [CMD_STAND_IN, scenarioPath, logPath],
      }),
    });
    const ref = {
      providerId: ANTIGRAVITY_PROVIDER_ID,
      accountId: "acct_folder",
      dir: accountDir,
    };

    const result = await backend.checkOffers(ref);
    expect(result).toMatchObject({ outcome: "opened", tierChanged: true });
    expect(existsSync(tokenFile)).toBe(true);
    const log = readFileSync(logPath, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(log[0]).toEqual({
      args: ["acp", "--gemini-dir", geminiDir],
      env: expect.objectContaining({
        AGY_CLI_FORCE_FILE_TOKEN_STORAGE: "1",
        AGY_CLI_DISABLE_AUTO_UPDATE: "true",
        AGY_CLI_HIDE_ACCOUNT_INFO: "true",
      }),
    });

    // Removing the token file fails closed without spawning agy.
    const beforeMissing = log.length;
    rmSync(tokenFile, { force: true });
    expect(await backend.checkOffers(ref)).toEqual({ outcome: "failed", why: "signed-out" });
    const afterLog = readFileSync(logPath, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(afterLog).toHaveLength(beforeMissing);
  });
});
