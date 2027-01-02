import { formatNumber } from "@shared/i18n/format";
import * as m from "@shared/i18n/messages.generated";
import { type PersonTerminal, TERMINAL_OWN_ID, type TerminalPlace } from "@shared/personTerminals";
import { redactObserveText } from "@shared/redact";
import { TERMINAL_SIZE } from "@shared/terminals";
import { create } from "zustand";
import { mainMessageRefusal } from "../app/composer";
import { pressesSoFar } from "../app/presses";
import { shownEntry, TERMINALS_ENTRY_ID } from "../app/stack";
import { useShellStore } from "../app/store";
import { changesOff, changesOffWords, isView } from "../devices/viewWords";

/**
 * The person's own terminals in this window (docs/terminals.md, "Your own
 * terminals"): which computers hold which, as the first mate's computer
 * lists them, and which one the terminals view shows here.
 */
export type PersonTerminalsState = {
  /** Every open terminal, oldest first; null until the first answer. */
  terminals: PersonTerminal[] | null;
  /** A newer list is on its way, so what the view shows may still change. */
  reading: boolean;
  places: TerminalPlace[] | null;
  /** The terminal the view shows, and the one a later press brings back. */
  chosen: string | null;
  /** The list of places is up in the terminal's stead. */
  picking: boolean;
  /** The computer the list of places lights first. */
  lit: string | null;
  starting: boolean;
  refusal: string | null;
  /** End was pressed on a terminal whose command may still run: null where nothing can say which. */
  ending: { run: string; running: string | null } | null;
  /** Terminals the person opened or uncovered in this window while personal details are hidden. */
  uncovered: readonly string[];
  /** The view asks for the keyboard, once what it shows is drawn; "held" keeps it on the stage for a terminal on its way. */
  focus: boolean | "held";
  /** Runs whose service went away while this window showed them: their last lines stay until ended here. */
  gone: readonly PersonTerminal[];
  /** Something is selected in the terminal shown. */
  selected: boolean;
};

export const usePersonTerminals = create<PersonTerminalsState>(() => ({
  terminals: null,
  reading: false,
  places: null,
  chosen: null,
  picking: false,
  lit: null,
  starting: false,
  refusal: null,
  ending: null,
  uncovered: [],
  focus: false,
  gone: [],
  selected: false,
}));

const set = usePersonTerminals.setState;
const get = usePersonTerminals.getState;

/** The window's presses as the person asked for a terminal; -1 once that ask is answered. */
let askedAt = -1;

/**
 * The card area holds the keyboard for what was asked for, as it does for a card
 * on its way. Once the card is up it may have taken it whole (`landLostFocus`),
 * while the terminal in it is still to be drawn.
 */
const stage = () => document.querySelector<HTMLElement>("[data-stage]");
function waitsHere(): boolean {
  const at = document.activeElement;
  const held = at === stage() || at?.getAttribute("data-stage-entry-id") === TERMINALS_ENTRY_ID;
  return held && get().focus !== false && askedAt !== -1 && terminalsShown();
}

/**
 * Whether the view may take the keyboard (docs/keyboard.md, "Cards and
 * frames"): it has it already, or the person began no press since they asked.
 */
export function keyboardIsOurs(): boolean {
  const inside = document.activeElement?.closest("[data-terminals]") != null;
  return inside || waitsHere() || pressesSoFar() === askedAt;
}

function holdKeyboard(): void {
  if (!keyboardIsOurs()) return;
  askedAt = pressesSoFar();
  stage()?.focus({ preventScroll: true });
}

/** Keys typed ahead are for the terminal on its way: no press elsewhere, and none of the window's own keys. */
function typedAhead(event: KeyboardEvent): void {
  if (!waitsHere() || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key.length !== 1 && event.key !== "Enter") return;
  event.preventDefault();
}

/** Changes what the view shows and asks for the keyboard there, which the stage holds until that is drawn. */
function showAndAsk(next: Partial<PersonTerminalsState>, focus: true | "held" = true): void {
  window.addEventListener("keydown", typedAhead, true);
  holdKeyboard();
  set({ ...next, focus });
  // From Settings the stage is there only once the window has drawn it.
  requestAnimationFrame(() => {
    if (get().focus && document.activeElement !== stage()) holdKeyboard();
  });
}

/** What the drawn terminal lends the window's commands. */
export type DrawnTerminal = {
  selection: () => string;
  clearSelection: () => void;
};
let drawn: DrawnTerminal | null = null;
export function lendDrawnTerminal(terminal: DrawnTerminal): () => void {
  drawn = terminal;
  return () => {
    if (drawn !== terminal) return;
    drawn = null;
    set({ selected: false });
  };
}

/** Every terminal a tab stands for. */
export function tabbedTerminals(
  s: Pick<PersonTerminalsState, "terminals" | "gone">,
): readonly PersonTerminal[] {
  const open = s.terminals ?? [];
  const gone = s.gone.filter(({ run }) => !open.some((each) => each.run === run));
  return [...open, ...gone].sort((a, b) => a.startedAt - b.startedAt);
}

export function shownTerminal(s: PersonTerminalsState): PersonTerminal | undefined {
  return tabbedTerminals(s).find(({ run }) => run === s.chosen);
}

/** A tab's words: the project it started in, or else its computer, numbered where two would read the same. */
export function terminalTabs(
  terminals: readonly PersonTerminal[],
): { run: string; label: string }[] {
  const said = new Map<string, number>();
  return terminals.map(({ run, project, name }) => {
    const words = project ?? name;
    const count = (said.get(words) ?? 0) + 1;
    said.set(words, count);
    return {
      run,
      label: count === 1 ? words : m.terminalTabAgain({ name: words, count: formatNumber(count) }),
    };
  });
}

/** How long the view waits on a slow link for a newer list than the one it has. */
const LIST_WAIT_MS = 1500;

let reads = 0;
let newest: Promise<void> = Promise.resolve();
/** Reads what is open anywhere again; a failed read leaves the tabs as they were. */
export function readTerminals(): Promise<void> {
  const read = ++reads;
  set({ reading: true });
  const done = () => {
    if (read === reads) set({ reading: false });
  };
  newest = window.infinitary.terminal.list().then(({ terminals }) => {
    // One asked for since has the newer list.
    if (read !== reads) return newest;
    settle(terminals);
    done();
  }, done);
  return newest;
}

/** Takes a newer list; a terminal shown here that ended gives way to the one before it. */
function settle(terminals: PersonTerminal[]): void {
  const s = get();
  const before = tabbedTerminals(s);
  const after = { ...s, terminals };
  const left = tabbedTerminals(after);
  const at = before.findIndex(({ run }) => run === s.chosen);
  const stays = left.some(({ run }) => run === s.chosen);
  const next =
    stays || at < 0
      ? s.chosen
      : ((
          before.slice(0, at).findLast(({ run }) => left.some((each) => each.run === run)) ??
          left[0]
        )?.run ?? null);
  const ending = left.some(({ run }) => run === s.ending?.run) ? s.ending : null;
  if (next === s.chosen) set({ terminals, ending });
  else showAndAsk({ terminals, ending, chosen: next });
}

let placeReads = 0;
export async function readPlaces(): Promise<void> {
  const read = ++placeReads;
  try {
    const { places } = await window.infinitary.terminal.places();
    if (read === placeReads) set({ places });
  } catch (error) {
    // A first mate's computer from before this, or out of reach, says why itself.
    if (read === placeReads) set({ places: get().places ?? [], refusal: (error as Error).message });
  }
}

/** Follows the terminals while a window shows them. */
export function followTerminals(): () => void {
  void readTerminals();
  return window.infinitary.terminal.onChange(() => {
    void readTerminals();
    if (get().picking) void readPlaces();
  });
}

export function terminalsShown(): boolean {
  const shell = useShellStore.getState();
  return shell.view === "home" && shownEntry(shell)?.id === TERMINALS_ENTRY_ID;
}

/** Whether a terminal is what the stage shows, not the places one can open on. */
export function terminalShown(): boolean {
  const s = get();
  return terminalsShown() && !s.picking && shownTerminal(s) !== undefined;
}

/** Brings the view to the stage: the last terminal, or the places one can open on. */
async function bring(): Promise<void> {
  const shell = useShellStore.getState();
  if (shell.view !== "home") shell.setView("home");
  useShellStore.getState().showTerminals();
  const known = get().terminals !== null;
  const read = readTerminals();
  await (known
    ? Promise.race([read, new Promise((late) => setTimeout(late, LIST_WAIT_MS))])
    : read);
}

let presses = 0;
/** Counts a press; the answer says whether it is still the last one once what it waited for came. */
function press(asked = pressesSoFar()): () => boolean {
  askedAt = asked;
  const mine = ++presses;
  return () => mine === presses;
}

/** The shells on their way, each with whether the last press still asks for it. */
const starts = new Set<{ computer: string; folder: string | undefined; stands: () => boolean }>();

/** Open terminal: the last one comes back; with none, the places. */
export async function openTerminals(asked = pressesSoFar()): Promise<void> {
  const stands = press(asked);
  showAndAsk({ picking: false, refusal: null });
  await bring();
  if (!stands()) return;
  const s = get();
  const open = tabbedTerminals(s);
  const last = open.find(({ run }) => run === s.chosen) ?? open.at(-1);
  // The card put up the places if the list it had before this read was empty, and they took the keyboard.
  if (last) {
    if (s.picking || last.run !== s.chosen) showAndAsk({ chosen: last.run, picking: false });
  } else if (terminalsShown()) await putUpPlaces();
}

/** New terminal: the places it can open on. */
export async function pickPlace(): Promise<void> {
  press();
  await putUpPlaces();
}

/** The list of places, `lit` first. */
export async function putUpPlaces(lit: string | null = null): Promise<void> {
  showAndAsk({ picking: true, lit, refusal: null });
  void readPlaces();
  await bring();
}

/** Back from the places to the terminal behind them. */
export function leavePlaces(): void {
  press();
  showAndAsk({ picking: false, refusal: null });
}

/** A tab pressed keeps the keyboard itself: what an earlier press asked for is over. */
export function chooseTerminal(run: string): void {
  press();
  askDone();
  set({ chosen: run, picking: false, refusal: null, ending: null });
}

/**
 * Where a computer's terminal goes: the one last opened there, or its home
 * folder. Until that one is up no terminal is, and the stage holds the keyboard
 * for it, so what the person types meanwhile reaches no other computer.
 */
export async function openTerminalOn(computer: string): Promise<void> {
  const asked = pressesSoFar();
  const stands = press(asked);
  showAndAsk({ picking: true, lit: computer, refusal: null }, "held");
  // An earlier press already has a shell coming there.
  const coming = [...starts].find((each) => each.computer === computer);
  if (coming) {
    coming.stands = stands;
    return bring();
  }
  void readPlaces();
  await bring();
  if (!stands()) return;
  const there = tabbedTerminals(get()).filter((each) => each.computer === computer);
  const last = there.find(({ run }) => run === get().chosen) ?? there.at(-1);
  if (last) showAndAsk({ chosen: last.run, picking: false });
  else await startTerminal(computer, undefined, asked);
}

/** The first mate points at a computer: its terminal if one is open, or its place, and starts nothing. */
export async function showTerminal(computer: string | undefined): Promise<void> {
  // No press of the person's brings it, so words they are in the middle of keep the keyboard.
  const field = document.activeElement;
  const writing =
    (field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement) &&
    field.value !== "";
  const asked = writing ? -1 : pressesSoFar();
  if (!computer) return openTerminals(asked);
  const stands = press(asked);
  await readPlaces();
  const place = get().places?.find((each) =>
    computer === "this" ? each.here : each.computer === computer,
  );
  const id = place?.computer ?? computer;
  await bring();
  if (!stands()) return;
  const last = tabbedTerminals(get()).findLast((each) => each.computer === id);
  if (last) showAndAsk({ chosen: last.run, picking: false, refusal: null });
  else await putUpPlaces(id);
}

/**
 * Opens a shell, one at a time in a place: an ask the link dropped is asked
 * again under the same name. Only the shell the last press asked for comes up;
 * an earlier one joins the tabs, or says why it did not open.
 */
export async function startTerminal(
  computer: string,
  folder?: string,
  asked = pressesSoFar(),
): Promise<void> {
  const stands = press(asked);
  const coming = [...starts].find((each) => each.computer === computer && each.folder === folder);
  if (coming) {
    coming.stands = stands;
    return;
  }
  const { thisMac } = useShellStore.getState();
  if (computer !== TERMINAL_OWN_ID && isView(thisMac) && changesOff(thisMac)) {
    showAndAsk({ picking: true, refusal: changesOffWords(thisMac) });
    return;
  }
  const start = { computer, folder, stands };
  starts.add(start);
  showAndAsk({ starting: true, refusal: null }, "held");
  const ask = {
    run: crypto.randomUUID(),
    computer,
    ...(folder === undefined ? {} : { folder }),
    ...TERMINAL_SIZE,
  };
  try {
    const answer = await window.infinitary.terminal
      .open(ask)
      .catch(() => window.infinitary.terminal.open(ask));
    if (!answer.opened) {
      if (start.stands()) showAndAsk({ picking: true, refusal: answer.words });
      else set({ refusal: answer.words });
      return;
    }
    const { terminal } = answer;
    const others = (get().terminals ?? []).filter(({ run }) => run !== terminal.run);
    const opened = {
      terminals: [...others, terminal],
      uncovered: [...get().uncovered, terminal.run],
    };
    if (start.stands()) showAndAsk({ ...opened, chosen: terminal.run, picking: false });
    else set(opened);
    void readTerminals();
  } catch (error) {
    // Its words may name no computer, so they stand only beside the press they answer.
    if (start.stands()) showAndAsk({ picking: true, refusal: (error as Error).message });
  } finally {
    starts.delete(start);
    set({ starting: starts.size > 0 });
  }
}

/** End this terminal: at its prompt it ends, and a command that may still run is named first. */
export async function endTerminal(sure = false): Promise<void> {
  const terminal = shownTerminal(get());
  if (!terminal) return;
  const { run } = terminal;
  if (get().gone.some((each) => each.run === run)) return dropGone(run);
  try {
    const answer = await window.infinitary.terminal.end({ run, sure });
    if (!answer.ended) {
      if (get().chosen === run) set({ ending: { run, running: answer.running } });
      return;
    }
    set({ ending: null });
    settle((get().terminals ?? []).filter((each) => each.run !== run));
    await readTerminals();
    if (tabbedTerminals(get()).length === 0) await putUpPlaces();
  } catch (error) {
    set({ ending: null, refusal: (error as Error).message });
  }
}

export function keepTerminal(): void {
  showAndAsk({ ending: null });
}

function dropGone(run: string): void {
  const gone = get().gone.filter((each) => each.run !== run);
  const before = get().terminals ?? [];
  set({ gone });
  settle(before.filter((each) => each.run !== run));
  if (tabbedTerminals(get()).length === 0) void putUpPlaces();
}

/** The shell ended on its own: its tab goes, and with the last one the places come back. */
export async function terminalEnded(run: string): Promise<void> {
  settle((get().terminals ?? []).filter((each) => each.run !== run));
  await readTerminals();
  if (tabbedTerminals(get()).length === 0) await putUpPlaces();
}

/** Its service went away: what it last showed stays until the person ends its tab. */
export function terminalGone(run: string): void {
  const terminal = get().terminals?.find((each) => each.run === run);
  if (terminal && !get().gone.some((each) => each.run === run))
    set({ gone: [...get().gone, terminal] });
}

export function uncoverTerminal(run: string): void {
  showAndAsk({ uncovered: [...get().uncovered, run] });
}

/** The keyboard asked for is given, or nothing shown can take it: the card area holds no more keys for it. */
export function askDone(): void {
  askedAt = -1;
  if (get().focus) set({ focus: false });
}

/** Why nothing can be sent from the terminal shown, or null. */
export function selectionRefusal(): string | null {
  if (!terminalShown() || !drawn) return m.refuseNoTerminalIsShown();
  if (!drawn.selection().trim()) return m.refuseNothingIsSelectedInTheTerminal();
  return mainMessageRefusal(useShellStore.getState());
}

/** Attaches the selected lines to the person's message, with what reads as a secret left out. */
export function sendSelection(): void {
  const terminal = shownTerminal(get());
  if (selectionRefusal() !== null || !drawn || !terminal) return;
  const shell = useShellStore.getState();
  shell.attachPastedText(
    redactObserveText(drawn.selection()),
    m.terminalSelectionName({ name: terminal.name }),
  );
  drawn.clearSelection();
  shell.focusMainMessage();
}

/** Open terminal's key again, in the terminal: it puts the view away. */
export function toggleTerminals(typingThere: boolean): void {
  if (terminalsShown() && typingThere) useShellStore.getState().closeTerminals();
  else void openTerminals();
}
