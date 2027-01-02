import { listsChange } from "@core/connection/contractChanges";
import { OPEN_TERMINAL } from "@core/connection/openTerminalCompatibility";
import { refusalWords } from "@core/terminals/homeTerminals";
import { PersonTerminals } from "@core/terminals/personTerminals";
import { Terminals } from "@core/terminals/terminals";
import { type CoreInvokeChannel, parseInvokeRequest } from "@shared/ipc";
import {
  type PersonTerminal,
  type PersonTerminalStarted,
  TERMINAL_OWN_ID,
  type TerminalPlace,
} from "@shared/personTerminals";
import { TERMINAL_HOME_ID } from "@shared/terminalStep";

/** The link to the first mate's computer, as far as its terminals need it. */
export type TerminalsLink = {
  name: () => string;
  changes: () => readonly string[] | null | undefined;
  inReach: () => boolean;
  ask: (channel: CoreInvokeChannel, args: unknown[]) => Promise<unknown>;
};

type Heard = { "inf:terminal:places"?: TerminalPlace[]; "inf:terminal:list"?: PersonTerminal[] };

/** How long a dropped or slow link may hold this computer's own rows before they show without it. */
const ANSWER_WAIT_MS = 1500;

const knows = (there: TerminalsLink): boolean => listsChange(there.changes(), OPEN_TERMINAL);

/**
 * The terminals a computer that only controls opens in its own window
 * (docs/terminals.md, "A computer that only controls"), listed beside the
 * ones the first mate's computer lists. The first mate's computer runs,
 * lists and records none of them, and they end when Infinitary quits here.
 */
export class OwnTerminals {
  private readonly terminals = new Terminals();
  private readonly person: PersonTerminals;
  /** Every run opened here, for a read after its shell ended. */
  private readonly runs = new Set<string>();
  /** What each first mate's computer last said, for a read its link holds up. */
  private readonly heard = new WeakMap<TerminalsLink, Heard>();

  constructor(
    private readonly options: {
      name: () => Promise<string>;
      /** Whether this computer's administrator policy turns the terminal off now. */
      off: () => boolean;
      changed: () => void;
      answerWaitMs?: number;
    },
  ) {
    this.person = new PersonTerminals(this.terminals, {
      off: options.off,
      changed: options.changed,
    });
  }

  policyChanged(): void {
    this.person.policyChanged();
    this.options.changed();
  }

  /** What a window asks about terminals, or undefined when the first mate's computer answers it. */
  answer(
    channel: CoreInvokeChannel,
    args: unknown[],
    there: TerminalsLink,
  ): Promise<unknown> | undefined {
    switch (channel) {
      case "inf:terminal:places":
        return this.places(there);
      case "inf:terminal:list":
        return this.list(there);
      case "inf:terminal:open": {
        const [{ computer, ...ask }] = parseInvokeRequest(channel, args);
        return computer === TERMINAL_OWN_ID ? this.open(ask) : undefined;
      }
      case "inf:terminal:end": {
        const [{ run, sure }] = parseInvokeRequest(channel, args);
        return this.runs.has(run) ? this.person.end(run, sure) : undefined;
      }
      case "inf:terminal:read": {
        const [ask] = parseInvokeRequest(channel, args);
        return this.runs.has(ask.run) ? this.terminals.read(ask) : undefined;
      }
      case "inf:terminal:type": {
        const [{ run, data }] = parseInvokeRequest(channel, args);
        return this.runs.has(run) ? Promise.resolve(this.terminals.type(run, data)) : undefined;
      }
      case "inf:terminal:resize": {
        const [{ run, ...size }] = parseInvokeRequest(channel, args);
        return this.runs.has(run) ? Promise.resolve(this.terminals.resize(run, size)) : undefined;
      }
      default:
        return undefined;
    }
  }

  private async open(ask: Parameters<PersonTerminals["open"]>[0]): Promise<PersonTerminalStarted> {
    this.runs.add(ask.run);
    const [opened, name] = await Promise.all([this.person.open(ask), this.options.name()]);
    return opened.opened
      ? { opened: true, terminal: { ...opened.terminal, computer: TERMINAL_OWN_ID, name } }
      : { opened: false, words: refusalWords(opened.why, name) };
  }

  private async places(there: TerminalsLink): Promise<{ places: TerminalPlace[] }> {
    const [name, answer] = await Promise.all([
      this.options.name(),
      this.fromThere(there, "inf:terminal:places"),
    ]);
    const places = answer ?? [];
    // The first mate's own computer under another sign-in: the shells it runs are this computer's.
    if (places.some(({ here }) => here)) return { places };
    const own: TerminalPlace = {
      computer: TERMINAL_OWN_ID,
      name,
      here: true,
      ...(this.options.off() ? { closed: "policy" as const } : {}),
      projects: [],
    };
    const older: TerminalPlace[] =
      there.inReach() && !knows(there)
        ? [
            {
              computer: TERMINAL_HOME_ID,
              name: there.name(),
              here: false,
              closed: "older",
              projects: [],
            },
          ]
        : [];
    return { places: [own, ...places, ...older] };
  }

  private async list(there: TerminalsLink): Promise<{ terminals: PersonTerminal[] }> {
    const [name, answer] = await Promise.all([
      this.options.name(),
      this.fromThere(there, "inf:terminal:list"),
    ]);
    const own = this.person
      .list()
      .map((terminal) => ({ ...terminal, computer: TERMINAL_OWN_ID, name }));
    // Out of reach, its terminals still run: their tabs stay, as the window last heard them.
    return {
      terminals: [...own, ...(answer ?? this.heard.get(there)?.["inf:terminal:list"] ?? [])],
    };
  }

  /**
   * Nothing while its computer is out of reach or from before this. An answer
   * its link holds up gives way to the last one, and windows read again once
   * it says something new.
   */
  private async fromThere<C extends keyof Heard>(
    there: TerminalsLink,
    channel: C,
  ): Promise<Heard[C] | undefined> {
    if (!there.inReach() || !knows(there)) return undefined;
    const heard = this.heard.get(there) ?? {};
    this.heard.set(there, heard);
    let late = false;
    const asked = there.ask(channel, []).then(
      (answer) => {
        const said = Object.values(answer as Record<string, unknown>)[0] as Heard[C];
        const news = late && JSON.stringify(said) !== JSON.stringify(heard[channel]);
        heard[channel] = said;
        if (news) this.options.changed();
        return said;
      },
      () => undefined,
    );
    let timer: NodeJS.Timeout | undefined;
    const held = new Promise<Heard[C] | undefined>((resolve) => {
      timer = setTimeout(() => {
        late = true;
        resolve(heard[channel]);
      }, this.options.answerWaitMs ?? ANSWER_WAIT_MS);
    });
    return Promise.race([asked, held]).finally(() => clearTimeout(timer));
  }

  dispose(): void {
    this.person.dispose();
    this.terminals.dispose();
  }
}
