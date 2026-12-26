import { SECRET_USE_CARD } from "@shared/secrets";
import type { KeyHandOver, KeyTarget } from "../integrations/keyHandOver";
import { secretAllowsWhere } from "./approvalCard";
import type { AppServicesHost, HiddenEntryInput } from "./appServices";
import { type GiveFacts, NothingChanged, type PreparedBroker, type SecretBroker } from "./brokers";
import { SECRET_GIVE_COMMAND_WORDS as WORDS } from "./commandWords";
import { canonical, sha256 } from "./custody";
import { giveIntent, intentGive, type UseRequesters } from "./requesters";
import { type EndedUseReceipt, mayHoldKey, type UseReceipt } from "./requests";
import type { SecretSource } from "./vault";

/**
 * Handing a kept secret to a connection (docs/secrets.md, "Handing a kept
 * secret to a connection"): an agent names a kept secret, a connection that
 * runs a program and the variable the program reads it from, and never a
 * value. Infinitary raises its own card, and one Allow copies the secret into
 * a hidden entry of the connection's own.
 */
export type SecretGiveRequest = {
  /** The asker's own id: asking again with it answers how the first ask stands. */
  id: string;
  reason: string;
  /** The kept secret's reference. */
  secret: string;
  /** `runs`, the program and its arguments, adds the connection with the same press. */
  to: { connection: string; variable: string; runs?: string };
};

export type SecretGiveRefusal =
  | "secret"
  | "connection"
  | "not-a-program"
  | "variable"
  | "policy"
  | "name"
  | "runs"
  | "never"
  | "id"
  | "cannot-confirm"
  | "not-offered"
  | "unavailable";

/** How a give ended: what its asker hears once, by name and never a value. */
export type SecretGiveEnded = {
  give: string;
  state: "given" | "not-given" | "failed" | "changed" | "withdrawn" | "unknown";
  /** The secret's reference, and the connection and variable it was for; absent when a restart ended it. */
  secret?: string;
  connection?: string;
  variable?: string;
};

export type SecretGiveStatus = { give: string; state: "waiting" } | SecretGiveEnded;

export type SecretGiveAnswer =
  | SecretGiveStatus
  | { give: string; state: "unavailable"; refused: SecretGiveRefusal; help: string };

/** What a give reaches of the connections. */
export type GiveConnections = Pick<
  KeyHandOver,
  "target" | "stands" | "give" | "holding" | "restart"
>;

/** The give verbs of a task's command (`SecretsCommand`). */
export type SecretGiveCommand = {
  give: (input: SecretGiveRequest) => Promise<SecretGiveAnswer>;
  giveStatus: (id: string) => SecretGiveStatus | undefined | Promise<SecretGiveStatus | undefined>;
  /** Withdraws a waiting give; false when none waits by that id. */
  cancelGive: (id: string) => Promise<boolean>;
};

const BROKER = "secret-give";
const REFERENCE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

export function validSecretGive(input: SecretGiveRequest): boolean {
  if (!input || typeof input !== "object") return false;
  const { id, reason, secret, to } = input;
  if (!only(input, ["id", "reason", "secret", "to"])) return false;
  if (typeof id !== "string" || !REFERENCE.test(id)) return false;
  if (typeof reason !== "string" || !reason.trim()) return false;
  if (typeof secret !== "string" || !REFERENCE.test(secret)) return false;
  if (!to || typeof to !== "object" || !only(to, ["connection", "variable", "runs"])) return false;
  return filled(to.connection) && filled(to.variable) && (to.runs === undefined || filled(to.runs));
}

const only = (value: object, keys: string[]) =>
  Object.keys(value).every((key) => keys.includes(key));
const filled = (value: unknown) => typeof value === "string" && value.trim().length > 0;

/** The prepared input: closed strings, so the use's digest binds each. */
type Input = {
  secret: string;
  connection: string;
  variable: string;
  runs: string | null;
  task: string | null;
};

type Kept = {
  request: string;
  digest: string;
  task: string | null;
  /** What the asker hears beside the state. */
  named: Omit<SecretGiveEnded, "state">;
  ended?: SecretGiveEnded;
  /** Its asker withdrew it, and heard so directly. */
  left?: true;
};

const callerOf = (task: string | null) =>
  task ? ({ kind: "task", taskId: task } as const) : ({ kind: "firstmate" } as const);

const ENDED: Record<EndedUseReceipt["state"], SecretGiveEnded["state"]> = {
  completed: "given",
  denied: "not-given",
  cancelled: "withdrawn",
  expired: "withdrawn",
  invalidated: "changed",
  unavailable: "failed",
  unknown: "unknown",
};

type Owner = NonNullable<Awaited<ReturnType<AppServicesHost["ready"]>>>;

/**
 * Gives for Settings' controller (`SecretsSettings`): each is a brokered use
 * whose adapter hands the opened secret to the integrations side
 * (`KeyHandOver`), so custody, the card, the confirmation and the history are
 * those of every other use. A waiting give ends at a restart, as uses do.
 */
export class SecretGives {
  private readonly gives = new Map<string, Kept>();

  constructor(
    private readonly host: Pick<AppServicesHost, "ready" | "offerUse"> & {
      options: {
        connections?: () => GiveConnections | undefined;
        listening?: (connection: string) => string[];
        gave?: (task: string | null, ended: SecretGiveEnded) => void;
        notGiven?: (secret: string, connection: string) => void;
        taskOpen?: (task: string) => boolean;
      };
      keepHidden: (input: HiddenEntryInput) => Promise<string | undefined>;
      requesters: UseRequesters;
    },
  ) {}

  private get connections(): GiveConnections | undefined {
    return this.host.options.connections?.();
  }

  /** The adapter core composition registers with the protected owner. */
  broker(): SecretBroker {
    return {
      id: BROKER,
      handsOver: true,
      prepare: async (input) => {
        const connections = this.connections;
        const asked = input as Input;
        const target = connections?.target(placeOf(asked), callerOf(asked.task));
        if (!connections || !target || "refused" in target) return undefined;
        return this.prepared(connections, target, asked);
      },
    };
  }

  private prepared(
    connections: GiveConnections,
    target: KeyTarget,
    { secret, variable }: Input,
  ): PreparedBroker {
    const listens = () =>
      "ref" in target.at ? (this.host.options.listening?.(target.at.ref) ?? []) : [];
    const events = listens();
    const give: GiveFacts = {
      connection: target.name,
      program: target.program,
      variable,
      adds: "runs" in target.at,
      replaces: target.keyed.includes(variable),
      keeps: { ...target.keeps, events },
    };
    return {
      facts: {
        broker: BROKER,
        label: target.name,
        destination: target.program,
        operation: variable,
        inputDigest: sha256(canonical({ target, variable })),
        read: false,
        result: "none",
        secrets: { [variable]: secret },
        give,
      },
      stands: () => connections.stands(target) && listens().every((rule) => events.includes(rule)),
      run: async (values, versions) => {
        const value = values[variable];
        const version = versions?.[secret];
        if (!value || version === undefined) throw new NothingChanged();
        const source: SecretSource = { ref: secret, version };
        let copy: string | undefined;
        try {
          await connections.give(target, {
            variable,
            keep: async (label) => {
              copy = await this.host.keepHidden({
                label,
                value: Buffer.from(value),
                forProgram: true,
                source,
              });
              return copy;
            },
          });
        } catch {
          // A stop of the earlier program can fail once the new line is saved:
          // the saved line, never the error, says whether the connection has it.
          if (!copy || connections.holding([copy]).length === 0) throw new NothingChanged();
        }
        // Replaced between this opening and the save: the program started on the earlier value.
        if (copy && (await this.versionOf(copy)) !== version)
          void connections.restart([copy]).catch(() => undefined);
        return null;
      },
    };
  }

  private async versionOf(copy: string): Promise<number | undefined> {
    const entries = await (await this.host.ready())?.protected.metadata().catch(() => []);
    return entries?.find((entry) => entry.ref === copy)?.source?.version;
  }

  async ask(task: string | null, input: SecretGiveRequest): Promise<SecretGiveAnswer> {
    const copied = structuredClone(input);
    if (!validSecretGive(copied)) throw new Error("Invalid give request.");
    const refuse = (refused: SecretGiveRefusal) => ({
      give: copied.id,
      state: "unavailable" as const,
      refused,
      help: WORDS.refused[refused],
    });
    const digest = sha256(canonical(copied));
    const earlier = this.gives.get(giveIntent(task, copied.id));
    if (earlier) return earlier.digest === digest ? this.standing(earlier) : refuse("id");
    const connections = this.connections;
    if (!connections) return refuse("not-offered");
    const owner = await this.host.ready().catch(() => undefined);
    if (!owner || (await owner.protected.status()) !== "available") return refuse("unavailable");
    const kept = (await owner.protected.metadata()).find((entry) => entry.ref === copied.secret);
    if (!kept?.discoverable) return refuse("secret");
    if (!mayHoldKey(copied.to.variable)) return refuse("variable");
    const asked: Input = {
      secret: copied.secret,
      connection: copied.to.connection,
      variable: copied.to.variable,
      runs: copied.to.runs ?? null,
      task,
    };
    const target = connections.target(placeOf(asked), callerOf(task));
    if ("refused" in target) return refuse(target.refused);
    if ((await secretAllowsWhere(owner.protected)) === "nowhere") return refuse("cannot-confirm");
    return this.submit(owner, task, copied, asked, target.name, digest, refuse);
  }

  private async submit(
    owner: Owner,
    task: string | null,
    { id, reason }: SecretGiveRequest,
    asked: Input,
    connection: string,
    digest: string,
    refuse: (refused: SecretGiveRefusal) => SecretGiveAnswer,
  ): Promise<SecretGiveAnswer> {
    const intent = giveIntent(task, id);
    let receipt: UseReceipt;
    try {
      receipt = await owner.requests.broker(
        { id: intent, reason, broker: BROKER, input: asked },
        true,
      );
    } catch {
      // An id spent before a restart answers only the same request.
      return refuse("id");
    }
    const kept: Kept = {
      request: receipt.request,
      digest,
      task,
      named: { give: id, secret: asked.secret, connection, variable: asked.variable },
    };
    if (receipt.state === "waiting" || receipt.state === "executing") {
      this.gives.set(intent, kept);
      if (task) this.host.requesters.asks(receipt.request, task);
      if (receipt.state === "waiting") await this.host.offerUse(owner, receipt.request);
      return this.standing(kept);
    }
    // Asked before the app last started: the answer is how that give ended.
    if (owner.requests.settledEarlier(receipt.request))
      return { ...kept.named, state: ENDED[receipt.state] };
    // Refused before any card: a saved Never, or a check that no longer passes.
    if (receipt.state === "denied") return refuse("never");
    if (receipt.state === "unavailable") return refuse("unavailable");
    return { ...kept.named, state: ENDED[receipt.state] };
  }

  status(task: string | null, id: string): SecretGiveStatus | undefined {
    const kept = this.gives.get(giveIntent(task, id));
    return kept && this.standing(kept);
  }

  /** The first mate's give's own card, which its turn counts as shown; its gives join no other card. */
  card(id: string): string | undefined {
    const kept = this.gives.get(giveIntent(null, id));
    return kept && `${SECRET_USE_CARD}${kept.request}`;
  }

  async cancel(task: string | null, id: string): Promise<boolean> {
    const kept = this.gives.get(giveIntent(task, id));
    if (!kept || kept.ended) return false;
    const owner = await this.host.ready().catch(() => undefined);
    kept.left = true;
    const receipt = await owner?.requests.cancel(kept.request);
    if (receipt?.state === "cancelled") return true;
    // Already running: its asker still hears how it ends.
    delete kept.left;
    return false;
  }

  /** Whether this use is a give, so its end reaches its asker as one. */
  ended(receipt: EndedUseReceipt): void {
    const kept = [...this.gives.values()].find((one) => one.request === receipt.request);
    if (!kept || kept.ended) return;
    kept.ended = { ...kept.named, state: ENDED[receipt.state] };
    if (kept.ended.state === "failed" && kept.named.secret && kept.named.connection)
      this.host.options.notGiven?.(kept.named.secret, kept.named.connection);
    if (!kept.left) this.tell(kept.task, kept.ended);
  }

  /** The gives a restart ended, each told to its asker once as Secrets opens. */
  cutOff(cut: { intent: string; receipt: EndedUseReceipt }[]): void {
    for (const { intent, receipt } of cut) {
      const give = intentGive(intent);
      if (give) this.tell(give.task, { give: give.id, state: ENDED[receipt.state] });
    }
  }

  private tell(task: string | null, ended: SecretGiveEnded): void {
    if (task && this.host.options.taskOpen?.(task) === false) return;
    this.host.options.gave?.(task, ended);
  }

  private standing(kept: Kept): SecretGiveStatus {
    return kept.ended ?? { give: kept.named.give, state: "waiting" };
  }
}

function placeOf({ connection, runs }: Input) {
  return { connection, ...(runs === null ? {} : { runs }) };
}
