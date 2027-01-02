import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { cardLeave } from "../e2e/stack";
import { keyboard, openHere, openStep, pane, screen, seed, thread } from "../e2e/terminalStepCard";
import { pressKey, typeInto } from "../e2e/windowKeys";
import { scratchDir } from "../helpers/scratchDirs";
import { type InstalledApp, launchInstalled } from "./installedApp";

/**
 * Writes each run's shell and answer beside the step, and off Windows the app's process that
 * holds the shell; then fails, or waits for the app's quit.
 */
const COMMAND =
  process.platform === "win32"
    ? `$name = Read-Host 'Name'; Add-Content receipt "$PID $name"; if ($name -eq 'stay') { Start-Sleep 600 }; exit 3`
    : `printf 'Name: '; read -r name; echo "$$ $name $PPID" >> receipt; [ "$name" = stay ] && sleep 600; exit 3`;

/** The person's own shell says which it is, and that its keys reach it. */
const OWN =
  process.platform === "win32"
    ? { line: "'own-' + $PSVersionTable.PSVersion.Major", says: "own-5" }
    : { line: "echo own-$((40+2))-$0", says: /own-42-\S/ };

/**
 * A terminal of the person's own (docs/terminals.md, "Your own terminals"), opened from this
 * computer's row in Devices: a window key never reaches the app through the debugging port.
 */
async function openOwnTerminal(page: Page): Promise<void> {
  await pressKey(page.getByRole("button", { name: "Settings", exact: true }), "Enter");
  await pressKey(page.getByRole("tab", { name: "Devices", exact: true }), "Enter");
  const opens = page.locator('[data-device-terminal="this"] [data-device-terminal-open]');
  await pressKey(opens, "Enter");
  const shown = page.locator('[data-terminal-shown][data-terminal-state="open"]');
  await expect(shown).toBeVisible({ timeout: 30_000 });
  await typeInto(shown.getByRole("textbox"), OWN.line);
  await page.keyboard.press("Enter");
  await expect(shown.locator("[data-terminal-rows]")).toContainText(OWN.says, { timeout: 30_000 });
  await typeInto(shown.getByRole("textbox"), "exit");
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-terminal-shown]")).toHaveCount(0);
  // The places come back in its stead, and a card folds the task list away in a window under
  // 1,192 px, as on a small screen.
  await expect(page.locator("[data-terminal-places]")).toBeVisible();
  await pressKey(cardLeave(page), "Enter");
  await expect(page.locator("[data-terminals]")).toHaveCount(0);
}

/**
 * A part of the check under a limit of its own, as a key sent to an app that stopped answering
 * waits for ever. One that fails leaves a picture and the window's size.
 */
async function part(page: Page, name: string, body: () => Promise<unknown>): Promise<void> {
  try {
    await test.step(name, body, { timeout: 60_000 });
  } catch (error) {
    await keepWindow(page).catch((reason: Error) =>
      console.warn(`No picture of the window: ${reason.message}`),
    );
    throw error;
  }
}

async function keepWindow(page: Page): Promise<void> {
  const evidence = process.env.INFINITARY_INSTALLED_EVIDENCE;
  if (!evidence) return;
  await page.screenshot({ path: join(evidence, "stopped-at.png"), timeout: 10_000 });
  const size = await page.evaluate(() => `${window.innerWidth} x ${window.innerHeight}`);
  console.warn(`The window was ${size} when the check stopped.`);
}

/**
 * Opens a terminal of the person's own, then runs a step's command inside its card in an installed app, whose archive,
 * file list and fuses a source checkout does not have (docs/terminals.md,
 * "The installed app"): a run that ends gives its exit status to the step,
 * and `quit` ends the app during a second, whose shell then ends too. The
 * app's own process, `holder`, is not always the one launched: an AppImage
 * that unpacks itself runs the app as its child.
 */
export async function runStepInInstalledApp(
  quit: (app: InstalledApp, holder: number) => Promise<void>,
): Promise<void> {
  const folder = realpathSync(scratchDir("infinitary-terminal-folder-"));
  const receipt = join(folder, "receipt");
  let row: ReturnType<typeof seed> | undefined;
  const launched = await launchInstalled({
    seed: (userDataDir) => {
      row = seed(userDataDir, COMMAND, ["this-mac"], folder);
    },
  });
  if (!row) throw new Error("The step filed no row");
  try {
    const { page } = launched;
    const filed = row;
    await part(page, "a terminal of one's own opens, runs a line and ends", () =>
      openOwnTerminal(page),
    );
    await part(page, "the step's card opens", () => openStep(page, filed));
    const answer = async (name: string) => {
      await openHere(page);
      await page.keyboard.press("Enter");
      await expect(screen(page)).toContainText("Name:", { timeout: 30_000 });
      await typeInto(keyboard(page), name);
      await page.keyboard.press("Enter");
    };
    await part(page, "a command that fails gives the step its exit status", async () => {
      await answer("go");
      await expect(pane(page)).toHaveAttribute("data-step-terminal-state", "ended");
      await expect
        .poll(async () => (await thread(page, filed.id)).join("\n"))
        .toContain("exited with status 3");
    });

    await part(page, "a second command starts", () => answer("stay"));
    const ran = () => (existsSync(receipt) ? readFileSync(receipt, "utf8").trim() : "");
    await expect.poll(ran, { timeout: 30_000 }).toMatch(/^\d+ go.*\r?\n\d+ stay( \d+)?$/);
    const [, shell, holder] = (/(\d+) stay ?(\d*)$/.exec(ran()) ?? []).map(Number) as [
      number,
      number,
      number,
    ];
    expect(alive(shell)).toBe(true);
    await quit(launched, holder);
    await expect.poll(() => alive(shell), { timeout: 30_000 }).toBe(false);
  } finally {
    await launched.close();
  }
}

/** A container's first process never reads an orphan's status, so an ended shell stays a zombie there. */
function alive(pid: number): boolean {
  try {
    if (process.platform === "linux")
      return !/^State:\s*Z/m.test(readFileSync(`/proc/${pid}/status`, "utf8"));
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}
