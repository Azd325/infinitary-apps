/**
 * A crewmate's conversation is measured against its model's context window
 * before each prompt is sent (issue #703: a crewmate's conversation grew to
 * 154 MB and each turn built a request of about 145 million characters,
 * which ran the app out of memory). The expected behavior is the approved
 * fix's (docs/inbox.md, "The honest retry"): a prompt that fits is sent as
 * before; one that cannot fit even after Pi's own compactor shortens the
 * conversation ends the turn as the context-limit failure with no request
 * sent; and a conversation that alone already passes the window is not
 * compacted either, since that summary request would carry all of it. Real
 * Pi coding sessions, as a crewmate opens them, against a loopback provider
 * that keeps every request it receives.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, it } from "vitest";
import { type StubApi, startStubApi } from "../../../tests/helpers/anthropicDialect";
import { codingSpec } from "../../../tests/helpers/codingSession";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import type { ModelSession, SessionEvent } from "../session/session";
import { catalogRefreshesSettled, createModelRuntime } from "./modelRuntime";
import { createPiSessionFactory } from "./session";
import type { ModelRuntime } from "./types";

const PROVIDER = "fm-window";
/** A model with a small window, and one with room enough to grow a conversation past it. */
const SMALL = { provider: PROVIDER, id: "small", window: 40_000 };
const LARGE = { provider: PROVIDER, id: "large", window: 1_000_000 };

let api: StubApi | undefined;
const sessions: ModelSession[] = [];
afterEach(async () => {
  for (const session of sessions.splice(0)) {
    session.dispose();
    await session.closed();
  }
  await catalogRefreshesSettled();
  await api?.close();
  api = undefined;
});

async function world(): Promise<{ runtime: ModelRuntime; root: string; stub: StubApi }> {
  // Every request counts, a summary request as much as a turn's.
  const stub = await startStubApi(() => true);
  api = stub;
  const root = scratchDir("infinitary-pi-window-");
  const store = join(root, "store");
  mkdirSync(store, { recursive: true, mode: 0o700 });
  const modelsPath = join(store, "models.json");
  writeFileSync(
    modelsPath,
    JSON.stringify({
      providers: {
        [PROVIDER]: {
          name: "Window stub",
          baseUrl: stub.url,
          api: "anthropic-messages",
          apiKey: "stub-key",
          models: [SMALL, LARGE].map((model) => ({
            id: model.id,
            name: model.id,
            input: ["text"],
            maxTokens: 8_000,
            contextWindow: model.window,
          })),
        },
      },
    }),
  );
  const runtime = await createModelRuntime({
    authPath: join(store, "auth.json"),
    modelsPath,
    catalogBaseUrl: stub.url,
  });
  mkdirSync(join(root, "work"));
  return { runtime, root, stub };
}

async function open(
  w: { runtime: ModelRuntime; root: string },
  model: { provider: string; id: string },
  sessionFile?: string,
): Promise<{ session: ModelSession; events: SessionEvent[] }> {
  const session = await createPiSessionFactory({ agentDir: join(w.root, "pi") }).open(
    codingSpec({
      binding: { backend: "pi", runtime: w.runtime },
      cwd: join(w.root, "work"),
      model: { provider: model.provider, id: model.id },
      recordDir: join(w.root, "record"),
      ...(sessionFile ? { resume: { backend: "pi" as const, sessionFile } } : {}),
    }),
  );
  sessions.push(session);
  const events: SessionEvent[] = [];
  session.subscribe((event) => events.push(event));
  return { session, events };
}

/** About `tokens` of Pi's estimate (four characters a token) in readable words, marked to find in a request. */
function words(marker: string, tokens: number): string {
  const line = `${marker}: the crew read the deploy log and kept every line it found. `;
  return line.repeat(Math.ceil((tokens * 4) / line.length));
}

const failures = (events: readonly SessionEvent[]) =>
  events.filter((event) => event.type === "turn_failed");

it("sends a prompt that fits its model's window, as before", async () => {
  const w = await world();
  const { session, events } = await open(w, SMALL);
  await session.prompt("Summarize the deploy log.");
  expect(w.stub.requests).toHaveLength(1);
  expect(failures(events)).toEqual([]);
});

it("never sends a prompt that cannot fit its model's window, even after shortening", async () => {
  const w = await world();
  const { session, events } = await open(w, SMALL);
  const handoff = words("HANDOFF", SMALL.window);
  await session.prompt(handoff);
  expect(w.stub.requests.filter((request) => request.raw.includes("HANDOFF"))).toEqual([]);
  expect(failures(events)).toEqual([
    expect.objectContaining({ type: "turn_failed", taskId: "task-1", contextOverflow: true }),
  ]);
});

it("ends the turn with no request at all when the conversation alone is past the window", async () => {
  const w = await world();
  const first = await open(w, LARGE);
  // Grown on a model with room, as a conversation that kept every retry's words did.
  for (let turn = 0; turn < 3; turn++) await first.session.prompt(words(`TURN${turn}`, 16_000));
  expect(failures(first.events)).toEqual([]);
  const record = first.session.recordPath();
  expect(record).toBeTruthy();
  first.session.dispose();
  await first.session.closed();
  const sent = w.stub.requests.length;

  const { session, events } = await open(w, SMALL, record);
  await session.prompt("Carry on with the deploy log.");
  expect(w.stub.requests).toHaveLength(sent);
  expect(failures(events)).toEqual([
    expect.objectContaining({ type: "turn_failed", contextOverflow: true }),
  ]);
});
