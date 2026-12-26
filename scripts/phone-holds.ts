/**
 * The iPhone app's timed run on request (docs/ios.md, "What may run on the main thread"): how long one build holds its
 * main thread as a card, an activity line, a thread message and a task update arrive, a thrown choice is sent and the app
 * comes back from another app, on a list of 46 open cards. It reads times, so no check runs it: take one build and the
 * next back to back on the same quiet simulator, and compare only those.
 *
 *   node scripts/phone-holds.ts <Infinitary.app> <booted simulator's id> <output folder outside the project>
 *
 * The build is a Release one for the simulator. The app is installed afresh, so use a simulator made for the run.
 */
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { REPO_ROOT } from "./moduleRunner.ts";

type Hold = { at: number; held: number; drawn: Record<string, number> };
type Reading = { act: string; longest: number; held: number; drawn: Record<string, number> };

const APP = "com.getinfinitary.app";
const [app, simulator, folder] = process.argv.slice(2);
if (!app || !simulator || !folder) throw new Error("Pass the app, the booted simulator's id and an output folder");
const out = resolve(folder);
if (out === REPO_ROOT || out.startsWith(`${REPO_ROOT}/`)) throw new Error("Keep the readings outside the working copy");
mkdirSync(out, { recursive: true });

const simctl = (args: string[], env: Record<string, string> = {}) =>
  execFileSync("xcrun", ["simctl", ...args], { encoding: "utf8", env: { ...process.env, ...env } });
const until = async (what: string, seconds: number, done: () => boolean) => {
  const end = Date.now() + seconds * 1000;
  while (!done()) {
    if (Date.now() > end) throw new Error(`Never saw ${what}`);
    await wait(200);
  }
};

const control = join(out, "home.json");
const home = spawn(process.execPath, [join(REPO_ROOT, "scripts/phone-test-home.ts"), control], {
  cwd: REPO_ROOT,
  stdio: ["ignore", "ignore", "inherit"],
});
const holdsFile = join(out, "holds.jsonl");
const holds = (): Hold[] =>
  existsSync(holdsFile)
    ? readFileSync(holdsFile, "utf8").split("\n").slice(0, -1).map((line) => JSON.parse(line))
    : [];
const readings: Reading[] = [];

/** Runs `act` and reads what held the main thread from `from` to `to` seconds after it began. */
async function read(name: string, act: () => unknown, windows: Record<string, [number, number]> = { "": [0, 2.5] }) {
  const began = Date.now() / 1000;
  await act();
  const last = Math.max(...Object.values(windows).map(([, to]) => to));
  await wait(Math.max(0, (began + last) * 1000 - Date.now()) + 300);
  for (const [part, [from, to]] of Object.entries(windows)) {
    const during = holds().filter(({ at }) => at >= began + from && at < began + to);
    const drawn: Record<string, number> = {};
    for (const hold of during)
      for (const [view, times] of Object.entries(hold.drawn)) drawn[view] = (drawn[view] ?? 0) + times;
    readings.push({
      act: part ? `${name}, ${part}` : name,
      longest: Math.max(0, ...during.map(({ held }) => held)),
      held: during.reduce((sum, { held }) => sum + held, 0),
      drawn,
    });
  }
}

try {
  await until("the test home", 120, () => existsSync(control));
  const { url } = JSON.parse(readFileSync(control, "utf8")) as { url: string };
  const post = async (command: string) => {
    const answer = await fetch(`${url}/${command}`, { method: "POST" });
    if (!answer.ok) throw new Error(`${command} answered ${answer.status}`);
    return (await answer.json()) as Record<string, unknown>;
  };
  const list = await post("full-list");
  const { link } = (await post("link")) as { link: string };
  try { simctl(["uninstall", simulator, APP]); } catch { /* not installed */ }
  simctl(["install", simulator, resolve(app)]);
  simctl(["launch", simulator, APP, "-phone-swipe-to-decide", "YES"], {
    SIMCTL_CHILD_INFINITARY_ISOLATED_PHONE_TEST: "1",
    SIMCTL_CHILD_INFINITARY_TEST_HOLDS: holdsFile,
    SIMCTL_CHILD_INFINITARY_TEST_HOLDS_JOIN: link,
  });
  await until("a card on the joined phone", 90, () => holds().some(({ drawn }) => (drawn.card ?? 0) > 0));
  // The first list's cards, their neighbours' bodies and the crew's scene settle before anything is read.
  await wait(12_000);
  simctl(["io", simulator, "screenshot", join(out, "joined.png")]);
  for (let round = 0; round < 5; round++) {
    await read("A new card", () => post("full-list-card"));
    await read("An activity line", () => post("full-list-line"));
    await read("A message on another card", () => post("full-list-thread"));
    await read("A task update", () => post("board-task"));
  }
  for (let round = 0; round < 5; round++)
    await read("A thrown choice", () => simctl(["spawn", simulator, "notifyutil", "-p", "com.getinfinitary.test.throw-card"]), {
      landing: [0, 3.2],
      sent: [3.2, 7],
    });
  for (let round = 0; round < 3; round++) {
    simctl(["launch", simulator, "com.apple.Preferences"]);
    await wait(4_000);
    await read("Back from another app", () => simctl(["launch", simulator, APP]), { "": [0, 3] });
  }
  simctl(["io", simulator, "screenshot", join(out, "end.png")]);
  const choices = await post("full-list-choices");
  writeFileSync(join(out, "readings.json"), `${JSON.stringify({ app: resolve(app), list, choices, readings }, null, 1)}\n`);
  const median = (values: number[]) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;
  for (const act of new Set(readings.map((reading) => reading.act))) {
    const longest = readings.filter((reading) => reading.act === act).map((reading) => reading.longest);
    const drew = readings.filter((reading) => reading.act === act).map(({ drawn }) => drawn.card ?? 0);
    console.log(`${act}: longest hold ${median(longest).toFixed(1)} ms at the median, ${Math.max(...longest).toFixed(1)} at most; the shown card drew ${drew.join(", ")} times`);
  }
} finally {
  home.kill("SIGTERM");
}
