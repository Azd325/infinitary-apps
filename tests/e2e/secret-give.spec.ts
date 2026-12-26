import { execFile } from "node:child_process";
import { generateKeyPairSync, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";
import { expect, type Page, test } from "@playwright/test";
import { decode } from "@toon-format/toon";
import { hostEnv } from "../../src/core/hostEnv";
import { hostPlatform } from "../../src/core/platform";
import { SECRET_GIVE_COMMAND_WORDS } from "../../src/core/secrets/commandWords";
import { SECRETS_COMMAND } from "../../src/core/secrets/requests";
import { openDatabase } from "../../src/core/storage/db";
import { seedTask } from "../../src/core/tasks/seedTask";
import { TaskService } from "../../src/core/tasks/taskService";
import { SECRET_GIVE_WORDS } from "../../src/shared/secretGive";
import {
  SECRET_DEVICE_WORDS,
  SECRET_QUESTION_WORDS,
  SECRETS_WORDS,
} from "../../src/shared/secrets";
import {
  addedNote,
  NOTES_ADD_TOOL,
  NOTES_KEY_VARIABLE,
  publishNotes,
  SAMPLE_NOTES,
} from "../helpers/mcpStandIn";
import { scratchDir } from "../helpers/scratchDirs";
import { cardBody } from "./frames";
import type { LaunchedApp } from "./launch";
import { readSavedData } from "./savedData";
import { savedText } from "./savedText";
import { GIVE_GOAL, GIVE_REPORT, giveElsewhere } from "./scenarios/giveElsewhere";
import { launchSecrets, type SecretsJourneyGlobal } from "./secretsHarness";
import { settingsSection } from "./settings";
import { showCard, shownCard } from "./stack";
import { MAC_ONLY_TAG } from "./tags";
import { pressKey, runFromSearch } from "./windowKeys";
import {
  ask,
  homeAndComputer,
  projectWithOrigin,
  stopHomesAndComputers,
} from "./workComputerSecrets";

// Intent: INF-17632, from the captain's words "the app should NEVER rely on
// the user to do manual steps like this ... the user should only need to grant
// permissions, never doing manual mechanical steps themselves": a crewmate asks
// by command, one Allow by keys hands a kept secret to a connection's program,
// and a failure changes nothing. Its goal adds "works from every window" and
// "every crewmate": an approving window on another computer, and a crewmate on
// a computer that runs work.
// Data: the notes stand-in (`tests/helpers/mcpStandIn.ts`), a real MCP program
// started by the app, which stops when its book names a key and the variable
// holds another; the real app, renderer, IPC, task command, connections and
// sealed files over the disposable custody and confirmation of
// `launchSecrets`. Completion: the program answers with the key, the card goes
// and the command's status reads how it ended. Prerequisites: Electron, the
// built renderer and Node; no account, native store or network. Shared
// resources: none beyond its own scratch folders.
const TASK = { id: "secret-give-proof-task", title: "Connect the notes" };
const SECRET = { label: "Notes key", value: "invented_give_17632_first_value" };
const RENEWED = "invented_give_17632_renewed_value";
const NAME = "Notes";
const REASON = "The notes service needs its key";
const TITLE = SECRET_GIVE_WORDS.title(SECRET.label, NAME);

const launched: LaunchedApp[] = [];
test.afterEach(async () => {
  for (const app of launched.splice(0).reverse()) await app.close();
  await stopHomesAndComputers();
});

/** An app over disposable custody, closed after its test. */
async function launch(options: Parameters<typeof launchSecrets>[0] = {}) {
  const app = await launchSecrets(options);
  launched.push(app);
  return app;
}

/**
 * An app whose asking crewmate rests with a conversation to hear in: the app
 * drops its own notice to a task that has none, as no real asker does.
 */
async function launchWithAsker() {
  const userDataDir = scratchDir("infinitary-secret-give-home-");
  const worktreeDir = join(userDataDir, "worktrees", TASK.id);
  mkdirSync(worktreeDir, { recursive: true });
  const db = openDatabase(userDataDir);
  try {
    seedTask(new TaskService({ db }), {
      ...TASK,
      status: "idle",
      worktreeDir,
      sessionFile: `${TASK.id}.jsonl`,
    });
  } finally {
    db.close();
  }
  return launch({ userDataDir });
}

async function home({ connected, at }: { connected: boolean; at?: LaunchedApp }) {
  const { app, page, userDataDir } = at ?? (await launchWithAsker());
  const book = join(scratchDir("secret-give-notes-"), "notes.json");
  const serveNotes = (key?: string) =>
    publishNotes(book, { notes: [...SAMPLE_NOTES], ...(key ? { key } : {}) });
  serveNotes();
  const standIn = join(process.cwd(), "tests", "helpers", "mcpStandIn.ts");
  const program = `'${process.execPath}' '${standIn}' stdio modern '${book}'`;
  const { shell, ref } = await app.evaluate(
    async (_electron, { task, secret, add }) => {
      const { services } = (globalThis as SecretsJourneyGlobal).secretsJourney.core;
      if (!services.taskCommands) throw new Error("No task channel in the isolated app.");
      const { entries } = await services.secrets.put({
        label: secret.label,
        environment: "",
        value: secret.value,
        expectedVersion: 0,
        expectedRevision: null,
      });
      const ref = entries[0]?.ref;
      if (!ref) throw new Error("The secret was not kept.");
      if (add) {
        const { id } = await services.integrations.add("mcp", { name: add.name, runs: add.runs });
        const row = services.integrations.view().integrations.find((one) => one.id === id);
        services.integrations.setRule(id, add.allowed, true, row?.runsRevision);
      }
      if (!services.tasks.get(task.id))
        services.tasks.create({ ...task, prompt: task.title, repoId: null });
      const shell = services.taskCommands.grant("secret-give-proof", {
        secrets: services.secrets.commandFor({ task: task.id }),
      });
      return { shell, ref };
    },
    {
      task: TASK,
      secret: SECRET,
      add: connected ? { name: NAME, runs: program, allowed: NOTES_ADD_TOOL } : null,
    },
  );
  const [bin] = shell.path;
  if (!bin) throw new Error("The task channel supplied no command folder.");
  const said: string[] = [];
  const run = async (...args: string[]) => {
    const { stdout } = await promisify(execFile)(join(bin, SECRETS_COMMAND), args, {
      env: { ...hostEnv(), ...shell.env, PATH: [...shell.path, hostEnv().PATH].join(":") },
      encoding: "utf8",
    });
    said.push(stdout);
    return decode(stdout);
  };
  const give = async (id: string, runs?: string) => {
    const to = { connection: NAME, variable: NOTES_KEY_VARIABLE, ...(runs ? { runs } : {}) };
    expect(
      await run("give", ref, "--to", JSON.stringify(to), "--reason", REASON, "--id", id),
    ).toEqual({ give: { give: id, state: "waiting" }, help: SECRET_GIVE_COMMAND_WORDS.waiting });
    await expect(shownCard(page, TITLE)).toBeVisible();
  };
  return {
    app,
    page,
    userDataDir,
    ref,
    program,
    serveNotes,
    run,
    give,
    ended: (id: string, state: string) =>
      expect
        .poll(async () => ((await run("status", id)) as { give?: { state: string } }).give?.state)
        .toBe(state),
    /** The connection's own row, as the integrations page reads it. */
    row: async () =>
      (await page.evaluate(() => window.infinitary.integrations.list())).integrations.find(
        (one) => one.name === NAME,
      ),
    /** What the program answers a crewmate's call of the action set to Always allow. */
    addNote: () =>
      app.evaluate(
        async (_electron, { taskId, name, action }) => {
          const { services } = (globalThis as SecretsJourneyGlobal).secretsJourney.core;
          const answer = await services.integrations.call(
            { kind: "task", taskId },
            name,
            action,
            { text: "Book the van" },
            "Add the note.",
          );
          return answer.text;
        },
        { taskId: TASK.id, name: NAME, action: NOTES_ADD_TOOL },
      ),
    /** How many sealed values Secrets holds, a connection's hidden copy among them. */
    copies: () => savedText(join(userDataDir, "secrets", "values")).length,
    heard: (id: string) =>
      readSavedData(
        userDataDir,
        (db) =>
          db
            .prepare("SELECT payload FROM inbox WHERE recipient = ? AND payload LIKE ?")
            .all(TASK.id, `%secrets-give-ended%"give":"${id}"%`).length,
      ),
    /** No command answer and no saved file holds a value, sealed ones aside. */
    leaksNothing: () => {
      const kept = [
        ...savedText(userDataDir),
        { file: "the command's answers", text: said.join("\n") },
      ];
      for (const { file, text } of kept)
        for (const value of [SECRET.value, RENEWED]) {
          expect(text, file).not.toContain(value);
          expect(text, file).not.toContain(Buffer.from(value).toString("base64"));
        }
    },
  };
}

const press = (page: Page, label: string) =>
  pressKey(shownCard(page, TITLE).getByRole("button", { name: label, exact: true }), "Enter");

test("one Allow by keys gives a connection its key and keeps what was allowed there", async () => {
  const h = await home({ connected: true });
  // The service begins to need its key: only a start with it answers from now on.
  h.serveNotes(SECRET.value);
  await h.give("notes");
  const body = cardBody(h.page, TITLE).locator("body");
  for (const fact of [
    SECRET.label,
    NAME,
    NOTES_KEY_VARIABLE,
    REASON,
    SECRET_GIVE_WORDS.usedValue,
    ...SECRET_GIVE_WORDS.staysLines({ actions: [NOTES_ADD_TOOL], groups: [], events: [] }),
  ])
    await expect(body).toContainText(fact);
  await expect(body).toContainText("mcpStandIn.ts");
  await expect(body).not.toContainText(SECRET.value);

  await press(h.page, SECRET_GIVE_WORDS.allow);
  await expect(shownCard(h.page, TITLE)).toHaveCount(0);
  await h.ended("notes", "given");
  await expect.poll(() => h.heard("notes")).toBe(1);
  // Its action still runs with no question.
  expect(await h.addNote()).toContain(addedNote(SAMPLE_NOTES.length + 1));
  expect((await h.row())?.health).toBe("ok");
  h.leaksNothing();
});

test("an Allow whose program does not answer with the key changes nothing", async () => {
  const h = await home({ connected: true });
  h.serveNotes("another-services-key");
  const before = await h.row();
  expect(h.copies()).toBe(1);
  await h.give("notes");
  await press(h.page, SECRET_GIVE_WORDS.allow);
  await h.ended("notes", "failed");
  await expect.poll(() => h.heard("notes")).toBe(1);
  const after = await h.row();
  expect(after?.runsRevision).toBe(before?.runsRevision);
  expect(after?.actions).toEqual(before?.actions);
  await expect.poll(h.copies).toBe(1);
  // The program from before still answers, under the same Always allow.
  expect(await h.addNote()).toContain(addedNote(SAMPLE_NOTES.length + 1));
  h.leaksNothing();
});

test("a connection that cannot start without its key is added by the same Allow", async () => {
  const h = await home({ connected: false });
  h.serveNotes(SECRET.value);
  await h.give("refused", h.program);
  await expect(cardBody(h.page, TITLE).locator("body")).toContainText(SECRET_GIVE_WORDS.added);
  await press(h.page, SECRETS_WORDS.deny);
  await expect(shownCard(h.page, TITLE)).toHaveCount(0);
  await h.ended("refused", "not-given");
  expect(await h.row()).toBeUndefined();

  await h.give("notes", h.program);
  await press(h.page, SECRET_GIVE_WORDS.allow);
  await h.ended("notes", "given");
  const row = await h.row();
  expect(row?.health).toBe("ok");
  expect(row?.actions.map((action) => action.name)).toContain(NOTES_ADD_TOOL);
  h.leaksNothing();
});

test("Replace updates the connection and names it, and Forget names where a copy stays", async () => {
  const h = await home({ connected: true });
  h.serveNotes(SECRET.value);
  await h.give("notes");
  await press(h.page, SECRET_GIVE_WORDS.allow);
  await h.ended("notes", "given");

  // Only a start with the renewed value answers from here on.
  h.serveNotes(RENEWED);
  await runFromSearch(h.app, h.page, "settings.secrets");
  const section = settingsSection(h.page, "secrets");
  const row = section.getByRole("listitem").filter({ hasText: SECRET.label });
  await pressKey(row.locator("summary"), "Enter");
  await pressKey(row.getByRole("button", { name: SECRETS_WORDS.replace, exact: true }), "Enter");
  await section.getByLabel(SECRETS_WORDS.value, { exact: true }).fill(RENEWED);
  await pressKey(section.getByRole("button", { name: SECRETS_WORDS.save, exact: true }), "Enter");
  await expect(section.getByRole("status")).toHaveText(
    SECRET_GIVE_WORDS.saved([NAME], [], SECRETS_WORDS.saved),
  );
  await expect.poll(h.addNote).toContain(addedNote(SAMPLE_NOTES.length + 1));

  await expect(row.locator("summary")).toBeVisible();
  const forget = row.getByRole("button", { name: SECRETS_WORDS.forget, exact: true });
  if (!(await forget.isVisible())) await pressKey(row.locator("summary"), "Enter");
  await pressKey(forget, "Enter");
  await expect(row).toContainText(SECRET_GIVE_WORDS.forgetHolds([NAME]));
  await pressKey(
    row.getByRole("button", { name: SECRET_QUESTION_WORDS.forget, exact: true }),
    "Enter",
  );
  await expect(section.getByRole("status")).toHaveText(SECRET_QUESTION_WORDS.forgotten);
  // The connection keeps its own copy, as the question said.
  expect((await h.row())?.health).toBe("ok");
  h.leaksNothing();
});

// The home names only a window that reports macOS as one that approves here.
test("an approving window on another computer gives it with its own one confirmation", {
  tag: MAC_ONLY_TAG,
}, async () => {
  test.skip(hostPlatform() !== "darwin", "the home lists a window that reports macOS");
  test.setTimeout(180_000);
  const h = await home({ connected: true });
  const pair = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const own = {
    device: randomUUID(),
    privateKey: pair.privateKey.export({ format: "der", type: "pkcs8" }).toString("base64"),
    publicKey: pair.publicKey.export({ format: "der", type: "spki" }).toString("base64"),
  };
  const computer = "MacBook Air";
  const invite = await h.page.evaluate(() => window.infinitary.devices.invite({ kind: "mac" }));
  const there = await launch({
    approver: Buffer.from(JSON.stringify(own)),
    env: { INFINITARY_DEVICE_NAME: computer },
  });
  // Joining starts the window over as the home's, so the call is not awaited in it.
  await there.page.evaluate((link) => {
    void window.infinitary.devices.join(link);
  }, invite.link);
  await expect(there.page.locator("[data-remote-control]")).toHaveAttribute(
    "data-remote-control",
    "in-reach",
    { timeout: 30_000 },
  );
  await h.page.evaluate(async (name) => {
    const paired = (await window.infinitary.devices.list()).find((one) => one.name === name);
    if (!paired) throw new Error("The home did not list the linked window.");
    await window.infinitary.secrets.action({ kind: "ask-phone", paired: paired.id });
  }, computer);
  await pressKey(
    shownCard(h.page, SECRET_DEVICE_WORDS.enrollTitle(computer)).getByRole("button", {
      name: SECRET_DEVICE_WORDS.confirm,
      exact: true,
    }),
    "Enter",
  );
  await expect
    .poll(async () =>
      (await h.page.evaluate(() => window.infinitary.secrets.view())).devices.map(
        ({ device }) => device,
      ),
    )
    .toEqual([own.device]);
  const confirmations = (app: LaunchedApp["app"]) =>
    app.evaluate(() => (globalThis as SecretsJourneyGlobal).secretsJourney.confirmations);
  const atHome = await confirmations(h.app);
  const inWindow = await confirmations(there.app);

  h.serveNotes(SECRET.value);
  await h.give("notes");
  await showCard(there.page, TITLE);
  const body = cardBody(there.page, TITLE).locator("body");
  for (const fact of [SECRET.label, NAME, NOTES_KEY_VARIABLE, SECRET_GIVE_WORDS.usedValue])
    await expect(body).toContainText(fact);
  await expect(body.getByText(SECRET_GIVE_WORDS.noAllow(true))).toBeHidden();
  await press(there.page, SECRET_GIVE_WORDS.allow);
  await expect(shownCard(there.page, TITLE)).toHaveCount(0);
  await h.ended("notes", "given");
  await expect.poll(() => h.heard("notes")).toBe(1);
  expect(await confirmations(there.app)).toBe(inWindow + 1);
  expect(await confirmations(h.app)).toBe(atHome);
  expect(await h.addNote()).toContain(addedNote(SAMPLE_NOTES.length + 1));
  h.leaksNothing();
  for (const { file, text } of savedText(there.userDataDir))
    expect(text, file).not.toContain(SECRET.value);
});

test("a crewmate on a computer that runs work hands the home's connection its key", async () => {
  test.setTimeout(240_000);
  let secret = "";
  const { app, deviceId, dataDir } = await homeAndComputer([
    giveElsewhere(() => ({
      id: "notes-there",
      reason: REASON,
      secret,
      to: { connection: NAME, variable: NOTES_KEY_VARIABLE },
    })),
  ]);
  const h = await home({ connected: true, at: app });
  secret = h.ref;
  h.serveNotes(SECRET.value);
  const repo = await h.page.evaluate(
    async ({ path, device }) => {
      const result = await window.infinitary.repos.setup({ kind: "adopt", path, name: "website" });
      await window.infinitary.devices.runsOn(result.repo.id, device);
      return result.repo.id;
    },
    { path: projectWithOrigin(), device: deviceId },
  );
  const title = "Connect the notes from there";
  // e2e-typed-words: the captain asks for a task in the project that runs on the Mac mini
  await ask(app, "Connect the notes for website.", [
    {
      name: "spawn_crewmate",
      args: {
        title,
        goal: GIVE_GOAL,
        user_words: "Connect the notes for website.",
        repo_id: repo,
        shape: { skipped_plan_because: "One give of a kept key" },
      },
    },
  ]);
  // The computer's own setup card may be shown first; the give waits beside it.
  await expect
    .poll(
      async () =>
        (await h.page.evaluate(() => window.infinitary.cards.list())).map((card) => card.title),
      { timeout: 90_000 },
    )
    .toContain(TITLE);
  await showCard(h.page, TITLE);
  await expect(cardBody(h.page, TITLE).locator("body")).toContainText(REASON);
  await press(h.page, SECRET_GIVE_WORDS.allow);
  await expect
    .poll(
      () =>
        readSavedData(
          h.userDataDir,
          (db) =>
            (
              db.prepare("SELECT outcome FROM tasks WHERE title = ?").get(title) as
                | { outcome: string | null }
                | undefined
            )?.outcome,
        ),
      { timeout: 90_000 },
    )
    .toBe(GIVE_REPORT);
  expect((await h.row())?.health).toBe("ok");
  expect(await h.addNote()).toContain(addedNote(SAMPLE_NOTES.length + 1));
  h.leaksNothing();
  expect((app.mockProvider?.requestBodies() ?? []).join("\n")).not.toContain(SECRET.value);
  for (const { file, text } of savedText(dataDir)) expect(text, file).not.toContain(SECRET.value);
});
