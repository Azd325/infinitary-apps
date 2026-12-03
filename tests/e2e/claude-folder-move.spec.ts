import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { CLAUDE_FOLDER_FILE } from "../../src/core/claude/claudeAuth";
import { FIRSTMATE_FAILURE_TITLE } from "../../src/core/orchestrator/hostCards";
import * as m from "../../src/shared/i18n/messages.generated";
import { CLAUDE_PROVIDER_ID } from "../../src/shared/providers";
import { scratchDir } from "../helpers/scratchDirs";
import {
  CLAUDE_SEAT_ACCOUNT,
  CLAUDE_SEAT_LABEL,
  claudeSeatRequests,
  launchClaudeSeat,
  say,
} from "./claudeSeat";
import { waitForFirstmateIdle } from "./crew";
import { leaveSettings } from "./handoverCards";
import type { LaunchedApp } from "./launch";
import {
  claudeAccountFolder,
  writeMockClaudeClient,
  writeSignInAsClaudeClient,
} from "./mockClaudeClient";
import { ANSWER_PROMPT_MARKER, MOCK_ANSWER_TITLE, startMockProvider } from "./mockProvider";
import { showCard, shownCard, stageAtRest } from "./stack";

/**
 * Intent (INF-8535): the captain's words, "claude as first mate no longer
 * works ... retry doesn't work either". A person whose Claude account was
 * connected before each account kept its own Claude Code folder runs it on
 * the Terminal's `~/.claude` login, with the first mate on it. The app asks
 * them once to sign in again (docs/claude-client.md, "Accounts connected
 * before the update"), and that sign-in moves the account into a folder of
 * its own while the first mate's conversation stays open. The first mate's
 * next turn runs in the new folder; it must go on with the same
 * conversation there, carrying what the captain said before the move, not
 * fail on a session the new folder has never seen.
 *
 * Real: the app, its account vault, the own-folder card and its Sign in,
 * the first mate seat and its rolling Claude session, and the SDK's own
 * Claude client running each turn over the real stream-json protocol.
 * Stand-ins: the client's `auth` commands (tests/e2e/mockClaudeClient.ts),
 * and the Anthropic API the client talks to (the mock provider), which
 * answers each of the captain's messages with an answer card.
 */

const REMEMBER = "Remember the word cobalt";
const RECALL = "Which word did I ask you to remember?";

/** How many times `needle` appears in `haystack`. */
function occurrences(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

/** Where the account's record names the Claude Code folder it runs in, or nothing. */
function recordedFolder(userDataDir: string): string | undefined {
  try {
    const record = JSON.parse(
      readFileSync(
        join(userDataDir, "accounts", CLAUDE_PROVIDER_ID, CLAUDE_SEAT_ACCOUNT, CLAUDE_FOLDER_FILE),
        "utf8",
      ),
    ) as { configDir?: string };
    return record.configDir;
  } catch {
    return undefined;
  }
}

async function cardTitles(app: LaunchedApp): Promise<string[]> {
  return app.page.evaluate(async () =>
    (await window.infinitary.cards.list()).map((card) => card.title),
  );
}

/**
 * How many answer cards the first mate has shown the captain, and the words
 * of its failure card when one is up (`FIRSTMATE_FAILURE_TITLE`).
 */
async function firstmateAnswers(
  app: LaunchedApp,
): Promise<{ answers: number; problem: string | null }> {
  const cards = await app.page.evaluate(() => window.infinitary.cards.list());
  return {
    answers: cards.filter((card) => card.title === MOCK_ANSWER_TITLE).length,
    problem: cards.find((card) => card.title === FIRSTMATE_FAILURE_TITLE)?.body ?? null,
  };
}

/** The captain says `words`, and the first mate answers them with one more card. */
async function ask(app: LaunchedApp, words: string): Promise<void> {
  await waitForFirstmateIdle(app.page);
  const { answers } = await firstmateAnswers(app);
  await say(app.page, `${words} ${ANSWER_PROMPT_MARKER}`);
  await expect
    .poll(() => firstmateAnswers(app), { timeout: 60_000 })
    .toEqual({ answers: answers + 1, problem: null });
}

test("the first mate on Claude keeps its conversation through the account's move into its own folder", async () => {
  test.setTimeout(240_000);
  const mockProvider = await startMockProvider();
  let app: LaunchedApp | undefined;
  try {
    // The person signs in once more as the same Claude login, which the
    // client records inside the new folder (`writeSignInAsClaudeClient`);
    // every turn still runs on the SDK's own client against the mock.
    const homeDir = scratchDir("infinitary-home-");
    const turns = writeMockClaudeClient(homeDir, {
      turns: {
        baseUrl: `http://127.0.0.1:${mockProvider.port}`,
        credential: "subscription",
        maxRetries: 0,
      },
    });
    const client = writeSignInAsClaudeClient(scratchDir("infinitary-claude-cli-"), turns, {
      email: CLAUDE_SEAT_LABEL,
      accountUuid: CLAUDE_SEAT_ACCOUNT,
    });
    const seat = await launchClaudeSeat({
      mockProvider,
      // Connected before own folders: the account runs on the Terminal's login.
      claudeLogin: "terminal",
      homeDir,
      env: { INFINITARY_CLAUDE_CLI: client },
    });
    app = seat;
    const { page, userDataDir } = seat;
    expect(recordedFolder(userDataDir)).toBeUndefined();

    // The first mate takes in the captain's first words on the Terminal's login.
    await ask(seat, REMEMBER);

    // The app asks for the one sign-in that moves the account; the captain
    // signs in from the card, with no restart.
    const moveTitle = m.cardClaudeOwnFolderTitle({ account: CLAUDE_SEAT_LABEL });
    await expect.poll(() => cardTitles(seat), { timeout: 30_000 }).toContain(moveTitle);
    await showCard(page, moveTitle);
    await shownCard(page, moveTitle)
      .getByRole("button", { name: m.cardClaudeOwnFolderSignIn(), exact: true })
      .click();
    const ownFolder = claudeAccountFolder(homeDir, CLAUDE_SEAT_ACCOUNT);
    await expect.poll(() => recordedFolder(userDataDir), { timeout: 60_000 }).toBe(ownFolder);
    await expect.poll(() => cardTitles(seat), { timeout: 30_000 }).not.toContain(moveTitle);
    await leaveSettings(page);

    // The captain's next words, on the same seat and model: the first mate
    // answers in the same conversation, now run in the account's own folder.
    const before = claudeSeatRequests(mockProvider).length;
    await ask(seat, RECALL);
    expect((await firstmateAnswers(seat)).problem).toBeNull();
    const after = claudeSeatRequests(mockProvider);
    expect(after.length).toBeGreaterThan(before);
    const last = after.at(-1) ?? "";
    expect(occurrences(last, REMEMBER)).toBe(1);
    expect(occurrences(last, RECALL)).toBe(1);

    // The answer to the second message, the card that names what it answers.
    await showCard(page, MOCK_ANSWER_TITLE);
    const recalled = shownCard(page, MOCK_ANSWER_TITLE).filter({ hasText: RECALL });
    const next = page.getByRole("button", { name: "Next card", exact: true });
    await expect(async () => {
      if (!(await recalled.isVisible())) await next.click();
      await expect(recalled).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 20_000 });
    await stageAtRest(page);
    await page.screenshot({ path: test.info().outputPath("claude-folder-move-answer.png") });
  } finally {
    try {
      await app?.close();
    } finally {
      await mockProvider.close();
    }
  }
});
