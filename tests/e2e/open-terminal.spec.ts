import { mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import * as m from "@shared/i18n/messages.generated";
import { TERMINAL_OWN_ID, TERMINALS_PER_COMPUTER } from "@shared/personTerminals";
import { TERMINAL_HOME_ID } from "@shared/terminalStep";
import { computerName } from "../../src/core/devices/computerName";
import { LIST_FILE } from "../../src/core/devices/pairingRecords";
import { joinHome } from "../../src/core/helper/join";
import { readLocalYes } from "../../src/core/policy/localYes";
import { askDoor } from "../../src/core/policy/localYesDoor";
import { createManagedPolicy } from "../../src/core/policy/managedPolicy";
import { MAXIMIZE_LABEL, RESTORE_LABEL } from "../../src/renderer/src/design/cards/cardSizeWords";
import { scratchDir } from "../helpers/scratchDirs";
import { ask, BUILDER, openDevices, selectDevice } from "./deviceFixtures";
import { FIRST_CONTACT_TIMEOUT_MS } from "./helperContact";
import { startHelper } from "./helperRun";
import { type LaunchedApp, launchApp } from "./launch";
import { promptInput } from "./prompt";
import { feedLine } from "./rails";
import { shownEntry } from "./stack";
import { HOME_NAME, inReach, twoComputers } from "./twoComputers";
import {
  commandSearch,
  pressKey,
  pressWindowKey,
  runFromSearch,
  SEARCH_IN_TERMINAL,
  typeInto,
  untilFocused,
} from "./windowKeys";

/**
 * The person's own terminals (docs/terminals.md, "Your own terminals"): a real
 * shell opened by key on any paired computer, in one view with a tab each,
 * which runs on without its window and leaves nothing typed or shown behind.
 */

const TERMINAL_KEY = "`";
/** The screen once the shell's loop heard two lines, with nothing lost, repeated or added. */
const EACH_LINE_ONCE = /^\s*ready\s*one\s*got-1-one\s*two\s*got-2-two\s*$/;
const view = (page: Page) => page.locator("[data-terminals]");
const places = (page: Page) => page.locator("[data-terminal-places]");
const placeKeys = (page: Page) => page.locator("[data-terminal-places-keys]");
const litPlace = (page: Page) => places(page).locator('[role="option"][aria-selected="true"]');
const placeOn = (page: Page, computer: string) =>
  places(page).locator(`[data-terminal-place="${computer}"]`).first();
const shown = (page: Page) => page.locator("[data-terminal-shown]");
const screen = (page: Page) => shown(page).locator("[data-terminal-rows]");
const keyboard = (page: Page) => shown(page).getByRole("textbox");
const tabs = (page: Page) => shownEntry(page).getByRole("tab");
const open = (at: LaunchedApp) => pressWindowKey(at.app, TERMINAL_KEY, ["control"]);
const fresh = (at: LaunchedApp) => pressWindowKey(at.app, "~", ["control", "shift"]);

/** Runs a line in the terminal shown, once its shell takes keys. */
async function run(page: Page, line: string) {
  await typeInto(keyboard(page), line);
  await page.keyboard.press("Enter");
}

/** Waits for the places and opens the lit one. */
async function openLit(page: Page) {
  await expect(litPlace(page)).toBeVisible();
  await untilFocused(placeKeys(page));
  await page.keyboard.press("Enter");
  await expect(shown(page)).toHaveAttribute("data-terminal-state", "open");
  await untilFocused(keyboard(page));
}

/** Moves the lit row to the computer's home folder. */
async function light(page: Page, computer: string) {
  await expect(placeOn(page, computer)).toBeVisible();
  await untilFocused(placeKeys(page));
  for (let row = 0; row < 12; row++) {
    if ((await litPlace(page).getAttribute("data-terminal-place")) === computer) return;
    await page.keyboard.press("ArrowDown");
  }
  throw new Error(`No place on ${computer} lights`);
}

const listed = (page: Page) =>
  page.evaluate(async () => (await window.infinitary.terminal.list()).terminals);
const openAt = (page: Page, computer: string, name: string) =>
  page.evaluate(
    (start) =>
      window.infinitary.terminal
        .open({ ...start, cols: 80, rows: 16 })
        .then((answer) => (answer.opened ? "opened" : answer.words)),
    { run: name, computer },
  );

/** Every file under `dir` that holds `words`. */
function holding(dir: string, words: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .filter((path) => readFileSync(path).includes(words));
}

/** Both apps run on one computer here: the first mate's list says the window's device is another. */
function asAnotherComputer(userDataDir: string) {
  const file = join(userDataDir, "devices", LIST_FILE);
  const list = readFileSync(file, "utf8");
  expect(list).toMatch(/"onThisMac":\s*true/);
  // e2e-fixture: input -- one Mac plays two computers, which only this journey needs told apart
  writeFileSync(file, list.replaceAll(/"onThisMac":\s*true/g, '"onThisMac":false'));
}

/** Joins a second computer that runs work, whose service this test's own process holds. */
async function joinComputer(page: Page, dataDir: string): Promise<string> {
  const invite = await page.evaluate(() => window.infinitary.devices.invite({ kind: "work" }));
  const joined = await joinHome({
    text: invite.link,
    dataDir,
    io: { say: () => {}, ask: async () => "yes" },
    device: { name: HOME_NAME, user: BUILDER },
    timeoutMs: 5_000,
  });
  if (!joined.ok) throw new Error(joined.reason);
  return joined.grant.deviceId;
}

/** Starts that computer's service, and answers how to stop it. */
async function startComputer(
  options: Pick<Parameters<typeof startHelper>[0], "dataDir" | "managedPolicy">,
): Promise<() => Promise<void>> {
  const started = startHelper({ ...options, say: () => {}, retryMs: [50], log: () => {} });
  if (!started.ok) throw new Error(started.reason);
  await expect
    .poll(() => started.run.state().contact, { timeout: FIRST_CONTACT_TIMEOUT_MS })
    .toBe("in-reach");
  return async () => started.run.stop();
}

/** That service runs in this process, so its shells would start in the account's real home. */
function scratchHome() {
  const home = realpathSync(scratchDir("infinitary-open-terminal-home-"));
  const scratch = { HOME: home, ZDOTDIR: home };
  const real = Object.keys(scratch).map((name) => [name, process.env[name]] as const);
  Object.assign(process.env, scratch);
  const giveBack = () => {
    for (const [name, was] of real)
      if (was === undefined) delete process.env[name];
      else process.env[name] = was;
  };
  return { home, giveBack };
}

/** The line of the screen holding `words`, selected as a person's three clicks do. */
async function selectLine(page: Page, words: string) {
  const line: Locator = screen(page).locator("> div", { hasText: words }).first();
  // The terminal's own layer above its rows takes the pointer.
  await line.click({ clickCount: 3, position: { x: 20, y: 6 }, force: true });
}

test("a terminal opens by key, keeps its tab while hidden, and sends chosen lines with a key left out", async () => {
  test.setTimeout(120_000);
  const userDataDir = scratchDir("infinitary-open-terminal-");
  const launched = await launchApp({ userDataDir, withMockProvider: true });
  const { page } = launched;
  // Words no file may keep: one typed, one only shown, one chosen and never sent.
  const [typed, seen, chosen] = ["typed-81cf", "seen-c27a", "chosen-5d90"];
  try {
    await test.step("the key lists this computer first, and one Return opens one shell", async () => {
      await open(launched);
      await expect(litPlace(page)).toHaveAttribute("data-terminal-place", TERMINAL_HOME_ID);
      await expect(promptInput(page)).toBeVisible();
      await untilFocused(placeKeys(page));
      await page.keyboard.down("Enter");
      for (let held = 0; held < 3; held++) await page.keyboard.down("Enter");
      await page.keyboard.up("Enter");
      await expect(shown(page)).toHaveAttribute("data-terminal-state", "open");
      await run(page, `: ${typed}; echo "$PPID $(pwd)"; echo ${seen.slice(0, 4)}-${seen.slice(5)}`);
      const service = await launched.app.evaluate(() => process.pid);
      await expect(screen(page)).toContainText(`${service} `);
      await expect(screen(page)).toContainText(seen);
      expect(await listed(page)).toMatchObject([{ computer: TERMINAL_HOME_ID, home: true }]);
    });

    await test.step("a folder that is gone opens nothing", async () => {
      const words = await page.evaluate(
        async (start) => {
          const answer = await window.infinitary.terminal.open(start);
          return answer.opened ? "" : answer.words;
        },
        {
          run: "gone",
          computer: TERMINAL_HOME_ID,
          folder: join(userDataDir, "no-such-folder"),
          cols: 80,
          rows: 16,
        },
      );
      expect(words).toContain(
        m.terminalFolderMissing({ computer: "" }).split("  ")[0]?.slice(0, 15),
      );
    });

    await test.step("Escape reaches the shell, and the key puts the view away and back", async () => {
      await run(page, "read -r keys; printf '%s' \"$keys\" | od -An -tx1; sleep 300");
      await page.keyboard.press("Escape");
      await page.keyboard.press("Enter");
      await expect(screen(page)).toContainText("1b");
      await expect(shown(page).locator("[data-terminal-running]")).toContainText("sleep");
      await pressKey(
        shownEntry(page).getByRole("button", { name: MAXIMIZE_LABEL, exact: true }),
        "Enter",
      );
      await expect(page.locator(":root")).toHaveAttribute("data-card-maximized", "");
      await pressKey(
        shownEntry(page).getByRole("button", { name: RESTORE_LABEL, exact: true }),
        "Enter",
      );
      await open(launched);
      await untilFocused(keyboard(page));
      await open(launched);
      await expect(view(page)).toHaveCount(0);
      expect(await listed(page)).toHaveLength(1);
      await open(launched);
      await untilFocused(keyboard(page));
    });

    await test.step("a second terminal is a second tab, and exit ends it alone", async () => {
      await fresh(launched);
      await openLit(page);
      await expect(tabs(page)).toHaveCount(2);
      await run(page, "exit");
      await expect(tabs(page)).toHaveCount(1);
      await expect(shown(page).locator("[data-terminal-running]")).toContainText("sleep");
    });

    await test.step("End names the running command before it ends it", async () => {
      await runFromSearch(launched.app, page, "terminal.end", { inTerminal: true });
      const question = shown(page).getByRole("alertdialog");
      await expect(question).toContainText("sleep");
      await untilFocused(question.getByRole("button", { name: m.terminalKeep() }));
      await page.keyboard.press("Escape");
      await expect(question).toHaveCount(0);
      await untilFocused(keyboard(page));
      await page.keyboard.press("Control+C");
      await expect(shown(page).locator("[data-terminal-running]")).toHaveCount(0);
    });

    await test.step("chosen lines go to the message, a key in them left out", async () => {
      await pressWindowKey(launched.app, "k", SEARCH_IN_TERMINAL);
      const search = commandSearch(page);
      await search.field.fill("selection");
      await expect(search.row("terminal.send-selection")).toContainText(
        m.refuseNothingIsSelectedInTheTerminal(),
      );
      await page.keyboard.press("Escape");
      await expect(search.dialog).toHaveCount(0);
      const secret = `ghp_${"a1B2".repeat(9)}`;
      await run(page, `clear; echo "deploy with ${secret} ${chosen}"`);
      await expect(screen(page).locator("> div").first()).toContainText(chosen);
      await selectLine(page, chosen);
      await expect(shown(page).locator("[data-terminal-send]")).toBeVisible();
      await runFromSearch(launched.app, page, "terminal.send-selection", { inTerminal: true });
      const chip = page.locator("[data-voice-input-paste]");
      await expect(chip).toContainText(m.terminalSelectionName({ name: "" }).trim());
      await pressKey(chip.locator("[data-waiting-text-open]"), "Enter");
      const reader = page.locator("[data-waiting-text]");
      await expect(reader).toContainText("deploy with");
      await expect(reader).toContainText(chosen);
      await expect(reader).not.toContainText(secret.slice(0, 12));
      await page.keyboard.press("Escape");
      await expect(reader).toHaveCount(0);
    });

    await test.step("a ninth is refused with words, and the eight go on", async () => {
      for (let more = 1; more < TERMINALS_PER_COMPUTER - 1; more++)
        expect(await openAt(page, TERMINAL_HOME_ID, `more-${more}`)).toBe("opened");
      // Two windows' asks for the last place: one gets it.
      const last = await Promise.all([
        openAt(page, TERMINAL_HOME_ID, "last-a"),
        openAt(page, TERMINAL_HOME_ID, "last-b"),
      ]);
      expect(last.filter((answer) => answer === "opened")).toHaveLength(1);
      await fresh(launched);
      await expect(litPlace(page)).toBeVisible();
      await untilFocused(placeKeys(page));
      await page.keyboard.press("Enter");
      await expect(places(page).locator("[data-terminal-refusal]")).toContainText("8");
      await page.keyboard.press("Escape");
      await expect(tabs(page)).toHaveCount(TERMINALS_PER_COMPUTER);
    });
  } finally {
    await launched.close();
  }

  // Nothing typed or shown reached a file, and what the quit ended is in Activity at the next start.
  for (const words of [typed, seen, chosen]) expect(holding(userDataDir, words)).toEqual([]);
  const again = await launchApp({ userDataDir });
  try {
    expect(await listed(again.page)).toEqual([]);
    const [, lost] = m.feedTerminalLost({ name: "", folder: "~", since: "|" }).split("|");
    await expect(feedLine(again.page, lost as string).first()).toBeAttached();
  } finally {
    await again.close();
  }
});

test("a paired window opens the first mate's computer's shell, which outlives the window and the link", async () => {
  test.setTimeout(180_000);
  const userDataDir = scratchDir("infinitary-open-terminal-");
  const two = await twoComputers(userDataDir);
  const { page } = two;
  let again: LaunchedApp | undefined;
  try {
    await two.without(async () => asAnotherComputer(userDataDir));
    await inReach(page);
    await test.step("its own computer is first, and its own shell ends with its app", async () => {
      await open(two.view);
      await expect(litPlace(page)).toHaveAttribute("data-terminal-place", TERMINAL_OWN_ID);
      await openLit(page);
      await run(page, 'echo "mine $PPID"');
      await expect(screen(page)).toContainText(
        `mine ${await two.view.app.evaluate(() => process.pid)}`,
      );
      expect(await listed(two.home.page)).toEqual([]);
      await fresh(two.view);
      await light(page, TERMINAL_HOME_ID);
      await openLit(page);
      await run(page, 'echo "there $PPID"');
      await expect(screen(page)).toContainText(
        `there ${await two.home.app.evaluate(() => process.pid)}`,
      );
      await expect(tabs(page)).toHaveCount(2);
    });

    await test.step("a lost link refuses keys and never sends them later", async () => {
      await run(
        page,
        'clear; echo ready; i=0; while read -r line; do i=$((i+1)); echo "got-$i-$line"; done',
      );
      // What is typed before the screen clears is echoed first and cleared with it.
      await expect(screen(page)).toHaveText(/^\s*ready\s*$/);
      await run(page, "one");
      await expect(screen(page)).toContainText("got-1-one");
      two.link.hold("to the home");
      two.link.hold("from the home");
      two.link.cut();
      await expect(shown(page)).toHaveAttribute("data-terminal-state", "lost");
      await typeInto(keyboard(page), "dropped");
      await page.keyboard.press("Enter");
      // Its own computer is still a place meanwhile.
      await fresh(two.view);
      await expect(placeOn(page, TERMINAL_OWN_ID)).toBeVisible();
      two.link.release();
      await expect(placeOn(page, TERMINAL_HOME_ID)).toBeVisible();
      await untilFocused(placeKeys(page));
      await page.keyboard.press("Escape");
      await expect(shown(page)).toHaveAttribute("data-terminal-state", "open");
      await run(page, "two");
      await expect(screen(page)).toContainText("got-2-two");
      await expect(screen(page)).not.toContainText("dropped");
      await expect(screen(page)).not.toContainText("got-3");
    });

    await test.step("the window closes, the shell runs on, and every window shows its lines once", async () => {
      await two.view.close();
      again = await launchApp({
        userDataDir: two.view.userDataDir,
        env: { INFINITARY_DEVICE_NAME: "MacBook Pro" },
      });
      await inReach(again.page);
      for (const at of [two.home, again]) {
        await open(at);
        await pressKey(shown(at.page).getByRole("button", { name: m.cardTerminalShow() }), "Enter");
        await untilFocused(keyboard(at.page));
        await expect(tabs(at.page)).toHaveCount(1);
        await expect(screen(at.page)).toHaveText(EACH_LINE_ONCE);
      }
    });

    await test.step("the switch closes it to the other device and not to its own window", async () => {
      const last = again as LaunchedApp;
      await openDevices(two.home.page);
      const toggle = two.home.page.locator('[data-device-terminal="this"] [role="switch"]');
      await expect(toggle).toHaveAttribute("aria-checked", "true");
      await pressKey(toggle, " ");
      await expect(toggle).toHaveAttribute("aria-checked", "false");
      await expect(shown(last.page)).toHaveAttribute("data-terminal-state", "closed");
      expect(await openAt(last.page, TERMINAL_HOME_ID, "closed")).toBe(
        m.terminalClosedSwitch({ computer: HOME_NAME }),
      );
      await fresh(last);
      await expect(places(last.page).locator("[data-terminal-closed]")).toHaveText(
        m.terminalClosedSwitch({ computer: HOME_NAME }),
      );
      await open(two.home);
      await run(two.home.page, "three");
      await expect(screen(two.home.page)).toContainText("got-3");
    });

    await test.step("Activity holds where, when and from which device", async () => {
      await runFromSearch(two.home.app, two.home.page, "terminal.end", { inTerminal: true });
      // The loop is the shell's own, with no command in front: nothing is asked.
      await expect(places(two.home.page)).toBeVisible();
      const from = m.feedTerminalFrom({ name: "MacBook Pro" });
      await expect(
        feedLine(
          two.home.page,
          m.feedTerminalOpened({ name: HOME_NAME, folder: "~", where: from }),
        ),
      ).toHaveCount(1);
      const [ended] = m.feedTerminalClosed({ name: HOME_NAME, folder: "~", since: "|" }).split("|");
      await expect(feedLine(two.home.page, ended as string)).toHaveCount(1);
    });
  } finally {
    await again?.close();
    await two.close();
  }
  for (const dir of [userDataDir, two.view.userDataDir]) expect(holding(dir, "got-1")).toEqual([]);
});

test("a computer that runs work opens one from its row and from the first mate, until a policy turns it off", async () => {
  test.setTimeout(120_000);
  const userDataDir = scratchDir("infinitary-open-terminal-");
  const dataDir = realpathSync(scratchDir("infinitary-open-terminal-computer-"));
  const policyDir = scratchDir("infinitary-open-terminal-policy-");
  mkdirSync(policyDir, { recursive: true });
  const launched = await launchApp({
    userDataDir,
    withMockProvider: true,
    env: { INFINITARY_MANAGED_POLICY_DIR: policyDir },
  });
  const { page } = launched;
  const { home, giveBack } = scratchHome();
  let stop = async () => {};
  try {
    const box = await joinComputer(page, dataDir);

    await test.step("out of reach, it is no place", async () => {
      await open(launched);
      await expect(litPlace(page)).toBeVisible();
      await expect(places(page).locator(`[data-terminal-place="${box}"]`)).toHaveCount(0);
      await open(launched);
    });
    stop = await startComputer({ dataDir });

    await test.step("the first mate shows its place and starts nothing", async () => {
      await ask(page, "show-terminal", { computer: box });
      await expect(litPlace(page)).toHaveAttribute("data-terminal-place", box);
      expect(await listed(page)).toEqual([]);
    });

    await test.step("its row in Devices opens a shell there", async () => {
      await openDevices(page);
      await selectDevice(page, box);
      await pressKey(page.locator("[data-device-terminal-open]").last(), "Enter");
      await expect(shown(page)).toHaveAttribute("data-terminal-state", "open");
      // That computer's service runs in this test's own process.
      await run(page, 'echo "there $PPID $PWD"');
      await expect(screen(page)).toContainText(`there ${process.pid} `);
      expect(await listed(page)).toMatchObject([{ computer: box, folder: home, home: true }]);
    });

    await test.step("a policy ends it and opens no other", async () => {
      writeFileSync(
        join(policyDir, "managed-policy.json"),
        JSON.stringify({ disableTerminal: true }),
      );
      await expect.poll(() => listed(page), { timeout: 40_000 }).toEqual([]);
      for (const computer of [TERMINAL_HOME_ID, box])
        expect(await openAt(page, computer, `off-${computer}`)).toBe(
          m.terminalClosedPolicy({
            computer: computer === box ? HOME_NAME : await ownName(page),
          }),
        );
    });
  } finally {
    await stop();
    giveBack();
    await launched.close();
  }
});

test("a computer whose policy asks for a yes opens none without it, and shows no more once it ends", async () => {
  test.setTimeout(120_000);
  const dataDir = realpathSync(scratchDir("infinitary-open-terminal-computer-"));
  const policyDir = scratchDir("infinitary-open-terminal-policy-");
  // e2e-fixture: input -- the administrator's own policy on the other computer
  writeFileSync(join(policyDir, "managed-policy.json"), '{"requireLocalApproval":true}');
  const managedPolicy = await createManagedPolicy({ standIns: { policyDir } });
  const launched = await launchApp({ withMockProvider: true });
  const { page } = launched;
  const { giveBack } = scratchHome();
  let stop = async () => {};
  try {
    const box = await joinComputer(page, dataDir);
    stop = await startComputer({ dataDir, managedPolicy });
    await test.step("the place says whose yes it waits for, and nothing opens", async () => {
      await open(launched);
      await light(page, box);
      await page.keyboard.press("Enter");
      await expect(places(page).locator("[data-terminal-refusal]")).toHaveText(
        // That computer says the yes is its own, by the name it has itself.
        m.localYesWaitingOn({ computer: await computerName() }),
      );
      expect(await listed(page)).toEqual([]);
    });

    await test.step("the person there says yes, and it opens", async () => {
      const ask = readLocalYes(dataDir)?.asks.find(({ kind }) => kind === "terminal");
      await askDoor(dataDir, { verb: "answer", ask: ask?.id, answer: "allow" });
      await page.keyboard.press("Enter");
      await expect(shown(page)).toHaveAttribute("data-terminal-state", "open");
      await untilFocused(keyboard(page));
      await run(page, "echo with-a-$((1))-yes");
      await expect(screen(page)).toContainText("with-a-1-yes");
    });

    await test.step("they end the yes, and the open terminal takes and shows nothing more", async () => {
      await askDoor(dataDir, { verb: "end" });
      // The first key that computer refuses tells the window.
      await typeInto(keyboard(page), "echo past-a-$((1))-yes");
      await page.keyboard.press("Enter");
      await expect(shown(page)).toHaveAttribute("data-terminal-state", "refused");
      await expect(shown(page).locator("[data-terminal-words]")).toHaveText(
        m.localYesWaitingOn({ computer: await computerName() }),
      );
      const [terminal] = await listed(page);
      const reads = await page.evaluate(
        (run) => window.infinitary.terminal.read({ run, after: 0, waitMs: 0, cols: 80, rows: 16 }),
        terminal?.run ?? "",
      );
      expect(reads).toEqual({
        state: "refused",
        words: m.localYesWaitingOn({ computer: await computerName() }),
      });
      await expect(screen(page)).not.toContainText("past-a");
    });

    await test.step("a further yes there brings it back", async () => {
      const ask = readLocalYes(dataDir)?.asks.find(({ kind }) => kind === "terminal");
      await askDoor(dataDir, { verb: "answer", ask: ask?.id, answer: "allow" });
      await expect(shown(page)).toHaveAttribute("data-terminal-state", "open");
      await run(page, "echo back-a-$((1))-yes");
      await expect(screen(page)).toContainText("back-a-1-yes");
      await expect(screen(page)).not.toContainText("past-a");
    });
  } finally {
    await stop();
    managedPolicy.stop();
    giveBack();
    await launched.close();
  }
});

const ownName = (page: Page) =>
  page.evaluate(
    async () =>
      (await window.infinitary.terminal.places()).places.find(({ here }) => here)?.name ?? "",
  );
