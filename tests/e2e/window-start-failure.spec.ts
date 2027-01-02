import { spawn } from "node:child_process";
import { cpSync, mkdirSync, readdirSync, readFileSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import electronPath from "electron";
import { RUN_WORDS } from "../../src/main/runCommand";
import { claimedPort } from "../helpers/claimedPort";
import { scratchDir } from "../helpers/scratchDirs";
import { trackChildTree } from "../helpers/stopChildTree";
import { builtAppDir, hermeticEnv } from "./launch";

const started: (() => Promise<void>)[] = [];

test.afterEach(async () => {
  await Promise.all(started.splice(0).map((stop) => stop()));
});

/**
 * The built app with one file of its main code missing, named from `out/main`, as an install a disk
 * or an antivirus cut short leaves it. The main code is a copy, since a link would load the rest from
 * beside the file it links to; everything else links to the built app.
 */
function appWithout(missing: string): { dir: string; missing: string } {
  const built = builtAppDir();
  const dir = scratchDir("infinitary-window-start-app-");
  const linkAllBut = (from: string, to: string, kept: string) => {
    for (const name of readdirSync(from))
      if (name !== kept) symlinkSync(join(from, name), join(to, name));
  };
  linkAllBut(built, dir, "out");
  mkdirSync(join(dir, "out"));
  linkAllBut(join(built, "out"), join(dir, "out"), "main");
  const from = join(built, "out", "main");
  const main = join(dir, "out", "main");
  const gone = join(from, missing);
  // e2e-fixture: mutation -- the one file left out.
  cpSync(from, main, { recursive: true, filter: (file) => file !== gone });
  return { dir, missing: join(main, missing) };
}

/** Starts that app's window on `dataDir` as a person's click does, and answers how it ended. */
async function startAndEnd(app: { dir: string }, dataDir: string) {
  const cwd = scratchDir("infinitary-window-start-cwd-");
  const env = hermeticEnv({
    userDataDir: dataDir,
    homeDir: scratchDir("infinitary-window-start-home-"),
    loopbackPort: String(await claimedPort()),
  });
  const child = spawn(electronPath as unknown as string, [app.dir], { env, cwd });
  started.push(trackChildTree(child, cwd));
  let error = "";
  child.stderr.on("data", (chunk) => {
    error += String(chunk);
  });
  const code = await new Promise<number | null>((resolve) => child.once("exit", resolve));
  const lead = RUN_WORDS.couldNotStart("").join("\n");
  return { code, error, said: error.split("\n").filter((line) => line.startsWith(lead)) };
}

/**
 * INF-15924: a window start that throws before the app is ready says why and ends with exit code
 * 1, rather than staying up with no window, which past the folder's lock would take every later
 * launch. Data: the built app started as its window on an isolated folder, as a person's click
 * starts it, with the app's own code missing (`appWithout`); on Linux the journeys' own X
 * screen is its desktop. An isolated folder keeps the window hidden, so it says why on its error
 * output alone, with no box to close. Completion: the process exits.
 */
test("a window start whose app code cannot load says why and ends with exit code 1", async () => {
  const app = appWithout("app.js");
  const { code, error, said } = await startAndEnd(app, scratchDir("infinitary-window-start-data-"));
  expect(code, error).toBe(1);
  expect(said, error).toEqual([expect.stringContaining(app.missing)]);
});

/**
 * Outside issue #3936: a window start that throws once the app is ready, holding the data folder's
 * lock, ends the same way and lets the folder go. Data: the built app with its first mate's code
 * missing, which a window loads only then (src/main/coreCode.ts), started twice on one isolated
 * folder. Completion: each process exits; the second says the same, so nothing held the folder
 * against it, and each start stays counted (docs/reset.md, "Infinitary could not start").
 */
test("a window start that fails once the app is ready says why, ends and lets the folder go", async () => {
  const code = readdirSync(join(builtAppDir(), "out", "main", "chunks")).find((name) =>
    /^coreCode-[-\w]*\.js$/.test(name),
  );
  if (!code) throw new Error("The built app holds no chunk for its first mate's code.");
  const app = appWithout(join("chunks", code));
  const dataDir = join(scratchDir("infinitary-window-start-data-"), "data");
  for (const count of ["1", "2"]) {
    const start = await startAndEnd(app, dataDir);
    expect(start.code, start.error).toBe(1);
    expect(start.said, start.error).toEqual([expect.stringContaining(app.missing)]);
    expect(readFileSync(`${dataDir}.start-attempts`, "utf8").trim()).toBe(count);
  }
});
