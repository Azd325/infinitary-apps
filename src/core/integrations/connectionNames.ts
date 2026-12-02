import {
  INTEGRATION_KIND_NAMES,
  type IntegrationKind,
  integrationNameSchema,
} from "@shared/integrations";
import { appEventSource } from "./appEvents";
import type { IntegrationAnswer, IntegrationBinding, IntegrationConnection } from "./binding";
import { IntegrationRefusal } from "./serviceTypes";
import type { IntegrationSettings, IntegrationSettingsStore } from "./store";

/**
 * A connection with its kind's binding, its settings and its reference:
 * which connection its id stands for now ("Which connection").
 */
export type IntegrationRow = {
  binding: IntegrationBinding;
  connection: IntegrationConnection;
  settings: IntegrationSettings;
  ref: string;
};

/** A connection's reference as `reconcileRows` gives it. */
const CONNECTION_REF = /^c-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

type Holder =
  | { row: IntegrationRow }
  | { claim: IntegrationKind }
  | { reserved: string; signedOut: boolean }
  | { app: string };

export class IntegrationConnectionNames {
  /**
   * Names and ids an addition or a sign-in holds while it waits for the
   * place (docs/integrations.md, "Names"), by their compared form: another
   * addition, sign-in or rename cannot take one before it is published or
   * let go (INF-948).
   */
  private readonly claims = new Map<string, { kind: IntegrationKind; by: symbol }>();

  constructor(
    private readonly bindings: readonly IntegrationBinding[],
    private readonly store: IntegrationSettingsStore,
    private readonly rows: () => IntegrationRow[],
    private readonly viewName: (row: IntegrationRow) => string,
  ) {}

  /**
   * Older settings and sign-ins outside the service can introduce clashes.
   * Repair before any view or lookup, even while signed out. A binding's
   * identity takes precedence over row order, and only names change: ids
   * and references keep asks, events, keys and settings attached.
   */
  repairNames(rows: IntegrationRow[], settings: Record<string, IntegrationSettings>): void {
    const held = new Map<string, { id: string; owner: string }>();
    for (const entry of this.reservedNames(settings))
      if (!held.has(this.nameKey(entry.name)))
        held.set(this.nameKey(entry.name), { id: entry.id, owner: entry.owner });
    for (const row of rows)
      if (!held.has(this.nameKey(row.connection.id)))
        held.set(this.nameKey(row.connection.id), {
          id: row.connection.id,
          owner: this.rowName(row),
        });
    const used = new Set([...held.keys(), ...rows.map((row) => this.nameKey(this.rowName(row)))]);
    let changed = false;
    // The order a binding lists its rows in never decides who keeps a name.
    const byId = [...rows].sort((a, b) => (a.connection.id < b.connection.id ? -1 : 1));
    for (const row of byId) {
      const from = this.rowName(row);
      const holder = held.get(this.nameKey(from));
      if (!holder) {
        held.set(this.nameKey(from), { id: row.connection.id, owner: from });
        continue;
      }
      if (holder.id === row.connection.id) continue;
      const holderKind = rows.find((entry) => entry.connection.id === holder.id)?.binding.kind;
      // The kind tells two kinds apart; the id tells two of one kind apart.
      const base =
        holderKind === row.binding.kind
          ? `${from} (${row.connection.id})`
          : `${from} ${INTEGRATION_KIND_NAMES[row.binding.kind]}`;
      let name: string;
      let number = 1;
      do {
        const suffix = number === 1 ? "" : ` ${number}`;
        name = `${base.slice(0, (integrationNameSchema.maxLength ?? base.length) - suffix.length)}${suffix}`;
        number++;
      } while (used.has(this.nameKey(name)));
      used.add(this.nameKey(name));
      held.set(this.nameKey(name), { id: row.connection.id, owner: name });
      row.settings = { ...row.settings, name, renamed: { from, for: holder.owner } };
      settings[row.connection.id] = row.settings;
      changed = true;
    }
    if (changed) this.store.write(settings);
  }

  /** The permanent identity and saved name of each binding that declares one. */
  private reservedNames(settings = this.store.read()) {
    return this.bindings.flatMap(({ identity, kind }) => {
      if (!identity) return [];
      return [identity.id, identity.name, settings[identity.id]?.name ?? identity.name].map(
        (name) => ({ id: identity.id, kind, name, owner: identity.name }),
      );
    });
  }

  private nameKey(name: string): string {
    return name.trim().toLowerCase();
  }

  rowName(row: IntegrationRow): string {
    return row.settings.name ?? this.defaultName(row);
  }

  /** A row's name until the person renames it. */
  defaultName(row: IntegrationRow): string {
    return row.connection.name ?? INTEGRATION_KIND_NAMES[row.binding.kind];
  }

  /**
   * Who holds a name or an id now, in the one compared form: a row's id or
   * name, an addition or sign-in waiting for its place, or a binding's
   * identity while signed out. `except` leaves out a row's own id, or every
   * holder of one kind (a sign-in replacing its own row or an earlier try).
   */
  holder(name: string, except?: { id?: string; kind?: IntegrationKind }): Holder | undefined {
    const wanted = this.nameKey(name);
    const rows = this.rows().filter(
      (entry) => entry.connection.id !== except?.id && entry.binding.kind !== except?.kind,
    );
    const named = rows.find((entry) => this.nameKey(this.rowName(entry)) === wanted);
    if (named) return { row: named };
    const claim = this.claims.get(wanted);
    if (claim && claim.kind !== except?.kind) return { claim: claim.kind };
    // The app's own event sources are named like integrations (`APP_EVENTS`).
    const app = appEventSource(name);
    if (app) return { app: app.name };
    const reserved = this.reservedNames().find(
      (entry) =>
        entry.id !== except?.id &&
        entry.kind !== except?.kind &&
        this.nameKey(entry.name) === wanted,
    );
    if (reserved)
      return {
        reserved: reserved.owner,
        signedOut: !rows.some((entry) => entry.connection.id === reserved.id),
      };
    const byId = rows.find((entry) => entry.connection.id === wanted);
    return byId ? { row: byId } : undefined;
  }

  /** Two holders never share a name: a name is how the crew and the first mate reach one. */
  assertNameFree(name: string, except?: string): void {
    if (CONNECTION_REF.test(name.trim()))
      throw new IntegrationRefusal(
        `${name.trim()} reads as a connection's reference, which the app gives. Choose another name.`,
      );
    const holder = this.holder(name, { id: except });
    if (!holder) return;
    if ("row" in holder)
      throw new IntegrationRefusal(
        `An integration is already named ${this.viewName(holder.row)}. Choose another name.`,
      );
    if ("claim" in holder)
      throw new IntegrationRefusal(
        `An integration named ${name.trim()} is being added. Choose another name.`,
      );
    if ("app" in holder)
      throw new IntegrationRefusal(
        `${name.trim()} names the app's own ${holder.app} events. Choose another name.`,
      );
    throw new IntegrationRefusal(
      `${name.trim()} belongs to your ${holder.reserved} connection${holder.signedOut ? ", even while signed out" : ""}. Choose another name.`,
    );
  }

  /** Hold a name or an id for one addition or sign-in until it lets go. */
  claim(name: string, kind: IntegrationKind, by: symbol): void {
    this.claims.set(this.nameKey(name), { kind, by });
  }

  release(by: symbol): void {
    for (const [key, claim] of this.claims) if (claim.by === by) this.claims.delete(key);
  }

  /**
   * The row a caller means (docs/integrations.md, "Names"). A connection's
   * reference reaches only that connection, and one removed or replaced is
   * refused, never looked up again as a name. Anything else is a name or an
   * id in any case, reaching a row only when exactly one answers to it.
   */
  find(name: string, rows: IntegrationRow[] = this.rows()): IntegrationRow | IntegrationAnswer {
    const wanted = name.trim();
    if (CONNECTION_REF.test(wanted)) {
      const row = rows.find((entry) => entry.ref === wanted);
      if (row) return row;
      return {
        text: `No integration is connection ${wanted} now: it was removed or replaced. List the integrations again and use one's connection or name.`,
        refused: "invalid",
      };
    }
    const key = this.nameKey(wanted);
    const matches = rows.filter(
      (row) => row.connection.id === key || this.nameKey(this.rowName(row)) === key,
    );
    const [only, ...more] = matches;
    if (!only) return this.unknown(name, rows);
    if (more.length === 0) return only;
    return {
      text: `"${wanted}" could mean ${matches.map((row) => `${this.viewName(row)} (connection ${row.ref})`).join(" or ")}. Use one's connection.`,
      refused: "invalid",
    };
  }

  byId(id: string, rows: IntegrationRow[] = this.rows()): IntegrationRow {
    const row = rows.find((entry) => entry.connection.id === id);
    if (!row) throw new IntegrationRefusal(this.unknown(id).text);
    return row;
  }

  private unknown(name: string, rows: IntegrationRow[] = this.rows()): IntegrationAnswer {
    const names = rows.map((row) => this.rowName(row));
    return {
      text:
        names.length > 0
          ? `No integration named "${name}". Connected: ${names.join(", ")}.`
          : `No integration named "${name}": nothing is connected. The captain connects one in Settings → Integrations.`,
      refused: "invalid",
    };
  }
}
