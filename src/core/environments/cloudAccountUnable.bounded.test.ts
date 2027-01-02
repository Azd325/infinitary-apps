import { afterAll, afterEach, beforeEach, expect, it, vi } from "vitest";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import type { AccountWord } from "../../../worker-environments/drivers/cloud/provider.ts";
import { PROVIDERS } from "../../../worker-environments/drivers/cloud/providers.ts";
import { type AppDatabase, openInMemoryDatabase } from "../storage/db";
import type { CloudHosts } from "./cloudDriver";
import { type CloudSandboxes, cloudSandboxes } from "./cloudSandboxes";

// Formal verification (bounded check), intent: INF-25993's goal.
// Rules: 1. "A refusal for the account marks it, and a passing fault, such as a rate limit or an
// outage, never does." 2. "New tasks skip a marked account for the next one in the order." 3. "The
// mark goes once the provider makes a sandbox, or with another key, and with nothing else."
// Bound: 1. every status from 200 to 599 with every code below, at every provider's start, restart
// and list. 2 and 3. every order of up to 3 of the events below, at a boat.dev account before an
// E2B one. The choice, the stores, the broker's caller, the driver and each provider's client are
// real; `fetch` and Secrets are not. Not reached: what a provider says that its documents do not,
// and two events at one moment.

type Answer = { status: number; code?: string };
type Provider = keyof typeof PROVIDERS;

/** What each provider's own documents name, beside codes that refuse one request and not the account. */
const CODES = [
  undefined,
  "billing_required",
  "insufficient_balance",
  "instance_suspended",
  "org_suspended",
  "trial_compute_limit_reached",
  "rate_limited",
  "concurrency_limit_reached",
  "plan_required",
  "machine_class_plan_required",
];

/** Whether an answer refuses the account, as the providers' documents have it. */
const refuses = (provider: Provider, { status, code }: Answer) =>
  status === 402 ||
  (provider === "e2b" && status === 403) ||
  (provider === "boat" && (code === "org_suspended" || code === "trial_compute_limit_reached"));

/** Every call that changes something, how the provider answers a start and a list now, and its machines. */
let calls: string[];
let starts: Answer;
let lists: Answer | undefined;
let state: string;
const machines = new Map<string, { labels: object; state: string }>();
const SAID = "Settle this first.";
/** An answer with one of these has no body, so it holds no code. */
const BARE = new Set([204, 205, 304]);

const answered = ({ status, code }: Answer, body: object = {}) => {
  const good = status < 300;
  const said = good ? body : { message: SAID, ...(code ? { code } : {}) };
  return new Response(BARE.has(status) ? null : JSON.stringify(said), {
    status,
    // A limit that fills this late is not waited for, so no case here takes longer for it.
    headers: { "content-type": "application/json", "retry-after": "60" },
  });
};

const fetched = async (url: string, { method = "GET", body }: RequestInit = {}) => {
  const { pathname } = new URL(url);
  const id = /(?:sandboxes|instances)\/([^/]+)/.exec(pathname)?.[1];
  const shown = (name: string) => {
    const one = machines.get(name) ?? { labels: {}, state };
    const facts = { id: name, sandboxID: name, status: one.state, ...one };
    return { ...facts, sandbox: facts, defaultBuild: {} };
  };
  if (method === "GET") {
    if (id || !/(sandboxes|instances)$/.test(pathname))
      return answered({ status: 200 }, shown(id ?? "x"));
    // E2B alone lists without a name around its rows.
    return answered(
      lists ?? { status: 200 },
      pathname.startsWith("/v2/") ? [] : { sandboxes: [], data: [] },
    );
  }
  calls.push(`${method} ${pathname}`);
  if (method === "DELETE") machines.delete(id ?? "");
  if (method === "DELETE" || pathname.endsWith("/ssh-keys")) return answered({ status: 200 });
  // No machine here takes a command, so what follows a start fails on its own account.
  if (pathname.endsWith("/sshkey")) return answered({ status: 400 });
  if (starts.status >= 300) return answered(starts);
  const name = id ?? `m${calls.length}-${machines.size}`;
  const { labels = {} } = JSON.parse(String(body ?? "{}"));
  machines.set(name, { labels: machines.get(name)?.labels ?? labels, state: "ready" });
  return answered(starts, shown(name));
};

let db: AppDatabase;
beforeEach(() => {
  db = openInMemoryDatabase();
  calls = [];
  starts = { status: 201 };
  lists = undefined;
  state = "ready";
  machines.clear();
  vi.stubGlobal("fetch", fetched);
});
afterEach(() => db.close());
afterAll(() => vi.unstubAllGlobals());

it("reads a refusal of the account apart from every other answer, at every provider", {
  timeout: 120_000,
}, async () => {
  const wrong: string[] = [];
  let tried = 0;
  // A provider asked again waits between its tries, and here for no time.
  const at = vi
    .spyOn(globalThis, "setTimeout")
    .mockImplementation((run) => setImmediate(run as () => void) as never);
  for (const provider of ["e2b", "boat", "agent37"] as const) {
    let word: AccountWord | undefined;
    const client = PROVIDERS[provider]({
      withKey: async (use, _refused, account) => {
        const answer = await use("key");
        word = account?.(answer) ?? word;
        return answer;
      },
      folder: scratchDir("cloud-words-"),
      env: () => process.env,
      address: "http://provider.test",
    });
    const size = client.size({});
    const does = {
      start: () =>
        client.create({ key: "k", template: client.template, size, leaseSeconds: 60, tags: {} }),
      restart: () => client.start("one", 60),
      list: () => client.all(),
    };
    for (const [name, run] of Object.entries(does))
      for (let status = 200; status < 600; status++)
        for (const code of CODES) {
          if (code && BARE.has(status)) continue;
          // Agent37 asks again for two minutes while a machine still falls asleep.
          if (provider === "agent37" && name === "restart" && status === 409 && code) continue;
          const answer = { status, ...(code ? { code } : {}) };
          [word, state] = [undefined, "ready"];
          machines.clear();
          if (name === "list") lists = answer;
          else starts = answer;
          await run().catch(() => {});
          const good = status < 300;
          const refused = refuses(provider, answer) && !good;
          // Only E2B says of a blocked account by its list, and no list makes a machine.
          const marks = refused && (name !== "list" || provider === "e2b");
          const want = marks
            ? { unable: SAID }
            : good && name !== "list"
              ? { makes: true }
              : undefined;
          tried++;
          if (JSON.stringify(word) !== JSON.stringify(want))
            wrong.push(`${provider} ${name} ${status} ${code}: ${JSON.stringify(word)}`);
        }
  }
  at.mockRestore();
  expect(wrong.slice(0, 10)).toEqual([]);
  expect(tried).toBeGreaterThan(35_000);
});

const ANSWERS: Record<string, Answer> = {
  "makes one": { status: 201 },
  "asks for its plan": { status: 402, code: "billing_required" },
  "ends its trial": { status: 429, code: "trial_compute_limit_reached" },
  "is asked too often": { status: 429, code: "rate_limited" },
  "is out": { status: 503 },
  "refuses the key": { status: 401 },
};
const EVENTS = [
  ...Object.keys(ANSWERS).map((answer) => ["a new task starts", answer] as const),
  ["an old task's sandbox starts again", "makes one"],
  ["an old task's sandbox starts again", "asks for its plan"],
  ["the person presses Try again", "makes one"],
  ["the person presses Try again", "asks for its plan"],
  ["the person presses Try again", "is out"],
  ["the person gives another key", "makes one"],
] as const;
const LENGTH = 3;
/** The machine of a task that began before any of these. */
const OLD = "task-00000001";

class World {
  readonly cloud: CloudSandboxes;
  readonly hosts = new Map<string, CloudHosts>();
  tasks = 0;
  refs = 0;

  constructor() {
    db.exec("DELETE FROM cloud_spending; DELETE FROM cloud_connections; DELETE FROM cloud_yes");
    const waiting = new Map<string, { run(given: { key: Buffer }): Promise<unknown> }>();
    let broker: { prepare(input: unknown): Promise<unknown> };
    this.cloud = cloudSandboxes({
      db,
      dataDir: scratchDir("cloud-unable-"),
      resourcesDir: ".",
      address: "http://provider.test",
      secrets: {
        shown: () => true,
        registerBroker: (given: typeof broker) => {
          broker = given;
        },
        forgetHidden: async () => true,
        use: async ({ id, input }: { id: string; input: unknown }) => {
          waiting.set(id, (await broker.prepare(input)) as never);
          return waiting.get(id)?.run({ key: Buffer.from("key") });
        },
      } as never,
      taskOf: (task) => ({ repoId: "r", projectId: "p", key: task, title: task, open: true }),
      standing: (id) => ({ name: id, paused: false, served: true }),
      environments: () => ({}) as never,
      changed: () => {},
      log: () => {},
    });
  }

  /** Two accounts, boat.dev first, and a task whose sandbox is there. */
  async connect() {
    [starts, lists] = [{ status: 201 }, undefined];
    for (const provider of ["boat", "e2b"] as const)
      await this.cloud.add({ provider, key: "key" }, undefined, async () => provider);
    this.cloud.allow(["boat", "e2b"], ["r"]);
    for (const id of ["boat", "e2b"]) this.cloud.setLimits(id, { limitUsd: 1000 });
    await this.start("boat").catch(() => {});
  }

  at(id: string): CloudHosts {
    const none = async () => {};
    const hosts =
      this.hosts.get(id) ?? this.cloud.clouds.hosts(id, { woke: none, rest: none, works: none });
    if (!hosts) throw new Error(`No account ${id}`);
    this.hosts.set(id, hosts);
    return hosts;
  }

  start(at: string) {
    const workspace = { mode: "inside" as const, path: "/work" };
    const spec = { network: { egress: "open" as const }, ...this.at(at).spec(), workspace };
    return this.at(at).work.create(`task-${String(++this.tasks).padStart(8, "0")}`, spec);
  }

  marked() {
    const one = this.cloud.connections().find(({ id }) => id === "boat");
    return { unable: one?.unable, refused: one?.refused };
  }
}

it("marks, skips and clears in every order of what a provider and the person do", {
  timeout: 300_000,
}, async () => {
  const seen = { orders: 0, marked: 0, cleared: 0, skipped: 0 };
  const queue: number[][] = EVENTS.map((_, one) => [one]);
  for (let order = queue.pop(); order; order = queue.pop()) {
    const world = new World();
    await world.connect();
    const words = order.map((one) => EVENTS[one]?.join(" and it ")).join(", then ");
    let unable = false;
    let refused = false;
    let still = false;
    for (const one of order) {
      const [what, how] = EVENTS[one] as (typeof EVENTS)[number];
      const before = { unable, refused };
      const open = !unable && !refused;
      const answer = ANSWERS[how] as Answer;
      [starts, lists, calls] = [answer, undefined, []];
      const there = machines.size;
      let asked = true;
      if (what === "a new task starts") {
        const at = world.cloud.clouds.choose("task");
        expect(at, words).toBe(open ? "boat" : "e2b");
        asked = open;
        if (!open) starts = { status: 201 };
        // A key that is refused is refused for its first reading too.
        lists = starts.status === 401 ? starts : undefined;
        await world.start(at).catch(() => {});
      } else if (what === "an old task's sandbox starts again") {
        for (const one of machines.values()) one.state = "archived";
        asked = !refused;
        const at = { connection: "boat", id: OLD };
        expect(world.cloud.clouds.refusal("task", at) === undefined, words).toBe(asked);
        if (asked)
          await world
            .at("boat")
            .work.start(OLD)
            .catch(() => {});
      } else if (what === "the person presses Try again") {
        // An account with no mark is asked nothing, so no machine is paid for.
        asked = unable && !refused;
        const tried = await world.cloud.tryAgain("boat").then(
          () => true,
          () => false,
        );
        expect(tried, words).toBe(!unable || (asked && how === "makes one"));
        expect(machines.size, words).toBe(there);
      } else {
        await world.cloud.setKey("boat", "another", async () => `boat-${++world.refs}`);
        [unable, refused, asked] = [false, false, false];
      }
      const posts = calls.filter((call) => /^POST .*(sandboxes|resume)$/.test(call));
      expect(posts.filter((call) => call.includes("/api/v1/")).length, words).toBe(
        Number(asked && answer.status !== 401),
      );
      if (asked) {
        refused = answer.status === 401;
        if (answer.status < 300) unable = false;
        else if (refuses("boat", answer)) unable = true;
      }
      expect(world.marked(), words).toEqual({ unable: unable ? SAID : undefined, refused });
      seen.marked += Number(unable && !before.unable);
      seen.cleared += Number(!unable && before.unable);
      seen.skipped += Number(what === "a new task starts" && before.unable);
      still = !asked && before.unable === unable && before.refused === refused;
    }
    // What follows an event that changed nothing was then checked without it.
    if (!still && order.length < LENGTH)
      for (const one of EVENTS.keys()) queue.push([...order, one]);
    seen.orders++;
    world.cloud.dispose();
    for (const hosts of world.hosts.values()) await hosts.close();
  }
  expect(seen.orders).toBeGreaterThan(500);
  expect(Math.min(seen.marked, seen.cleared, seen.skipped)).toBeGreaterThan(50);
});
