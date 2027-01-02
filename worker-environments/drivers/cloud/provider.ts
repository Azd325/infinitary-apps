import type { Readable, Writable } from "node:stream";
import {
  EnvironmentError,
  type EnvironmentSpec,
  type Isolation,
  type Platform,
  providerFailed,
  refused,
} from "../../lib/protocol.ts";

export type Size = { cpus: number; memoryMiB: number };

export type NewMachine = {
  /** The same for every attempt at one environment, so that a repeated request makes no second machine. */
  key: string;
  template: string;
  size: Size;
  leaseSeconds: number;
  tags: Record<string, string>;
};

export type Found = {
  /** The provider's own name for the machine. */
  handle: string;
  tags: Record<string, string>;
  running: boolean;
  /** What the provider says it holds, where it says so. */
  size?: Size;
  /** When the provider itself stops it. */
  endsAt?: string;
};

/** One command inside, as its caller's own streams. `ended` rejects when the stream was lost before the command ended. */
export type Stream = {
  stdin: Writable;
  stdout: Readable;
  stderr: Readable;
  ended: Promise<number>;
  /** Lets the connection go. The command may go on. */
  drop(): void;
};

export type Price = {
  /** US dollars for one hour of a running machine, at the provider's published price. */
  hour: number;
  /** The most a machine costs from the end of its lease until the provider deletes it, in US dollars. */
  afterLease: number;
};

/** The few operations of a cloud provider the driver needs. */
export interface Provider {
  readonly name: ProviderName;
  /** As a person knows it. */
  readonly title: string;
  readonly template: string;
  readonly platform: Platform;
  readonly isolation: Isolation;
  /** Who ends a lease when nothing outside is alive: the provider, or a program inside and then the provider. */
  readonly lease: "provider" | "environment";
  readonly longestLeaseSeconds: number;
  /** The machine that holds what is asked, which can be larger; throws for one it does not have. */
  size(asked: EnvironmentSpec["resources"]): Size;
  price(size: Size): Price;
  create(machine: NewMachine): Promise<Found>;
  inspect(handle: string): Promise<Found | undefined>;
  /** Every machine of this account that carries the tag. */
  list(tag: string, value: string): Promise<Found[]>;
  /** Every machine of this account, whoever made it. */
  all(): Promise<Found[]>;
  /** Resolves once the provider has let the machine and its disk go; one already gone is no failure. */
  remove(handle: string): Promise<void>;
  start(handle: string, leaseSeconds: number): Promise<void>;
  renew(handle: string, leaseSeconds: number): Promise<void>;
  /** Ends a machine whose lease ran out, for a provider that would only end it later. */
  stop?(handle: string): Promise<void>;
  /** Starts `/bin/sh -c script` as root, with nothing of its caller in what the provider keeps. */
  open(handle: string, script: string): Promise<Stream>;
  /** Forgets what this computer keeps of the machine. */
  forget?(handle: string): Promise<void>;
  /** Reads whether the account could make a machine now, for a provider that tells without making one. */
  plan?(): Promise<void>;
}

export type ProviderName = "e2b" | "boat" | "agent37";

/**
 * What an answer says of the account itself: it makes machines, or it makes
 * none until the person settles something with the provider, in the provider's
 * own words where it gave any. A passing fault, such as a rate limit or an
 * outage, says neither.
 */
export type AccountWord = { makes: true } | { unable: string };

/**
 * Applies the person's key to one use of it. The key goes nowhere else, and no
 * error holds it. `refused` tells whether what came back is the provider
 * turning the key down, and `account` what it says of the account, for a
 * caller that keeps both beside the key.
 */
export type WithKey = <T>(
  use: (key: string) => Promise<T>,
  refused?: (answer: T) => boolean,
  account?: (answer: T) => AccountWord | undefined,
) => Promise<T>;

/** The time a stopped machine is kept with its files, after which its provider deletes it. */
export const KEPT_SECONDS = 14 * 24 * 60 * 60;

const TRIES = 5;
const ANSWER_MS = 90_000;

export type Reply = { status: number; body: unknown; headers: Headers };
export type Ask = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: object;
  headers?: Record<string, string>;
  /** Answers that are this call's own to read, beside every success. */
  allow?: readonly number[];
  /** What this call's answer says of the account; undefined when it says nothing. */
  account?: ReadAccount;
};

type ReadAccount = (status: number, body: unknown) => AccountWord | undefined;

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** A provider's control address. Every request there can be sent again, since each carries its own key or changes nothing twice. */
export class Api {
  readonly #base: string;
  readonly #header: (key: string) => Record<string, string>;
  readonly #withKey: WithKey;

  constructor(base: string, header: (key: string) => Record<string, string>, withKey: WithKey) {
    this.#base = base;
    this.#header = header;
    this.#withKey = withKey;
  }

  async ask(
    path: string,
    { method = "GET", body, headers, allow = [], account }: Ask = {},
  ): Promise<Reply> {
    for (let attempt = 1; ; attempt++) {
      let response: Response;
      let text: string;
      try {
        [response, text] = await this.#withKey(
          async (key) => {
            const answer = await fetch(`${this.#base}${path}`, {
              method,
              headers: {
                ...this.#header(key),
                ...(body && { "Content-Type": "application/json" }),
                ...headers,
              },
              ...(body && { body: JSON.stringify(body) }),
              redirect: "error",
              signal: AbortSignal.timeout(ANSWER_MS),
            });
            return [answer, await answer.text()] as const;
          },
          ([answer]) => answer.status === 401,
          account && (([{ status }, said]) => account(status, parsed(said))),
        );
      } catch (error) {
        if (error instanceof EnvironmentError) throw error;
        if (attempt < TRIES) {
          await pause(attempt * 500);
          continue;
        }
        throw providerFailed("the provider does not answer", true);
      }
      const answer = parsed(text);
      const { status } = response;
      if (response.ok || allow.includes(status)) {
        return { status, body: answer, headers: response.headers };
      }
      // Asked again, an account that makes none would only say so again.
      const word = account?.(status, answer);
      if (word && "unable" in word) throw failureFor(status, answer, false);
      const again = status === 429 || status === 502 || status === 503 || status === 504;
      if (again && attempt < TRIES) {
        const after = Number(response.headers.get("retry-after"));
        // A limit that fills for longer than this is the caller's to wait for.
        if (!(after > 20)) {
          await pause(after > 0 ? after * 1000 : attempt * 1000);
          continue;
        }
      }
      throw failureFor(status, answer, again);
    }
  }
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function failureFor(status: number, body: unknown, retry: boolean): EnvironmentError {
  const said = messageIn(body);
  if (status === 401) return providerFailed("the provider refused the key", false);
  if (status === 402) return providerFailed(`the provider asks for payment: ${said}`, false);
  if (status === 400 || status === 422) return refused("spec", `the provider refused it: ${said}`);
  return providerFailed(`the provider answered ${status}: ${said}`, retry || status >= 500);
}

export const messageIn = (body: unknown): string => saidIn(body) ?? "no reason given";

/** The provider's own words, on one line. */
function saidIn(body: unknown): string | undefined {
  const { message, error } = (body ?? {}) as { message?: unknown; error?: { message?: unknown } };
  const said = typeof message === "string" ? message : error?.message;
  if (typeof said !== "string") return undefined;
  return said.replace(/\s+/g, " ").trim().slice(0, 300) || undefined;
}

/** The provider's own code for a refusal, in whichever of these fields it writes one. */
function codeIn(body: unknown): string | undefined {
  const { code, error } = (body ?? {}) as { code?: unknown; error?: unknown };
  const nested = (error as { code?: unknown } | null | undefined)?.code;
  return [code, error, nested].find((one) => typeof one === "string");
}

type Refuses = (answer: { status: number; code: string | undefined }) => boolean;

/**
 * Reads a call that only an account in good standing gets through. HTTP's
 * own code for a payment that is due always refuses the account; `refuses`
 * adds what else this provider says it by, as a status or a code and never as
 * words.
 */
export const accountRefusal =
  (refuses: Refuses = () => false): ReadAccount =>
  (status, body) =>
    status === 402 || refuses({ status, code: codeIn(body) })
      ? { unable: saidIn(body) ?? "" }
      : undefined;

/** The same for a call that starts a machine, whose success says that the account makes them. */
export const machineAnswer = (refuses?: Refuses): ReadAccount => {
  const refusal = accountRefusal(refuses);
  return (status, body) =>
    status >= 200 && status < 300 ? { makes: true } : refusal(status, body);
};

/** The first of a provider's sizes that holds what is asked. */
export function smallest(
  sizes: readonly Size[],
  asked: EnvironmentSpec["resources"] = {},
  usual: Size,
): Size {
  const { cpus = asked.memoryMiB ? 0 : usual.cpus, memoryMiB = asked.cpus ? 0 : usual.memoryMiB } =
    asked;
  const most = {
    cpus: Math.max(...sizes.map((size) => size.cpus)),
    memoryMiB: Math.max(...sizes.map((size) => size.memoryMiB)),
  };
  if (cpus > most.cpus) throw refused("resources.cpus", `the provider has ${most.cpus} at most`);
  const fits = sizes.find((size) => size.cpus >= cpus && size.memoryMiB >= memoryMiB);
  if (!fits) throw refused("resources.memoryMiB", `the provider has ${most.memoryMiB} at most`);
  return fits;
}
