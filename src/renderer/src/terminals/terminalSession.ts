import { TerminalReader } from "@shared/terminalReader";
import { TERMINAL_READ_WAIT_MS, TERMINAL_TYPED_CHARS, type TerminalSize } from "@shared/terminals";

/** Where a window stands with a terminal: following it, cut off from it since a time, refused it by its computer, or done. */
export type SessionState =
  | { kind: "open" }
  | { kind: "lost"; at: number }
  | { kind: "refused"; words: string }
  | { kind: "ended" }
  | { kind: "gone" };

/** What draws the terminal: each call settles once the characters are drawn. */
export type SessionScreen = {
  size: (size: TerminalSize) => void;
  write: (data: string) => Promise<void>;
};

/** What else a window says of a terminal while it follows it. */
export type SessionFacts = {
  /** The command in front of the shell, empty at its prompt; absent where its computer cannot tell. */
  running?: string | undefined;
  /** How long the last key took to reach the shell. */
  delayMs?: number | undefined;
};

/** How much longer than a read waits its answer may take before the link counts as lost. */
const ANSWER_LATE_MS = 5000;
/** How soon a lost link, or a computer that refused, is asked again. */
const ASK_AGAIN_MS = 1000;

type Door = Pick<Window["infinitary"]["terminal"], "read" | "type" | "resize">;

/**
 * One window's end of a terminal (docs/terminals.md): it reads what it has
 * not drawn yet, one ask at a time, and sends what the person types, in
 * order. A link that drops loses no line, since the next read names how far
 * this window got; keys are refused until it is back and never sent later.
 * A computer that waits for its person's yes is asked again the same way.
 */
export class TerminalSession {
  private state: SessionState = { kind: "open" };
  private stopped = false;
  private readonly reader: TerminalReader;
  private typed = "";
  private sending = false;
  /** Ends the read under way, so what a key found lost or refused is asked again at once. */
  private interrupt: () => void = () => {};

  constructor(
    private readonly run: string,
    private readonly door: Door,
    private readonly screen: SessionScreen,
    private size: TerminalSize,
    private readonly changed: (state: SessionState) => void,
    private readonly tell: (facts: SessionFacts) => void = () => {},
  ) {
    this.reader = new TerminalReader(size);
    void this.follow();
  }

  stop(): void {
    this.stopped = true;
    this.typed = "";
    this.interrupt();
  }

  /** What the person typed, or nothing while the link is lost, its computer refuses or the command is over. */
  type(data: string): void {
    if (this.stopped || this.state.kind !== "open") return;
    this.typed += data;
    void this.send();
  }

  resize(size: TerminalSize): void {
    if (this.stopped || this.state.kind !== "open") return;
    if (size.cols === this.size.cols && size.rows === this.size.rows) return;
    this.door.resize({ run: this.run, ...size }).then(
      ({ refused }) => refused !== undefined && this.refused(refused),
      () => this.lost(),
    );
  }

  private async send(): Promise<void> {
    if (this.sending) return;
    this.sending = true;
    while (this.typed) {
      const piece = firstPiece(this.typed);
      this.typed = this.typed.slice(piece.length);
      const sent = performance.now();
      try {
        const { refused } = await this.door.type({ run: this.run, data: piece });
        if (refused !== undefined) this.refused(refused);
        else if (!this.stopped) this.tell({ delayMs: performance.now() - sent });
      } catch {
        this.lost();
      }
    }
    this.sending = false;
  }

  private become(state: SessionState): void {
    if (this.stopped || (state.kind === this.state.kind && wordsOf(state) === wordsOf(this.state)))
      return;
    this.state = state;
    this.changed(state);
  }

  private lost(): void {
    this.cutOff({ kind: "lost", at: Date.now() });
  }

  private refused(words: string): void {
    this.cutOff({ kind: "refused", words });
  }

  private cutOff(state: SessionState): void {
    this.typed = "";
    this.become(state);
    this.interrupt();
  }

  private async follow(): Promise<void> {
    while (!this.stopped) {
      // Cut off, it asks for an answer at once, so the window hears it is back.
      const waitMs = this.state.kind === "open" ? TERMINAL_READ_WAIT_MS : 0;
      const answer = await this.answerTo(waitMs);
      if (this.stopped) return;
      if (answer === "late" || answer === "cut" || answer.state === "refused") {
        if (answer === "late") this.lost();
        else if (answer !== "cut") this.refused(answer.words);
        await pause(ASK_AGAIN_MS);
        continue;
      }
      if (answer.state === "gone") return this.become({ kind: "gone" });
      const before = this.reader.running;
      const next = this.reader.take(answer);
      if (this.reader.running !== before) this.tell({ running: this.reader.running });
      if (next) {
        this.size = { cols: next.cols, rows: next.rows };
        this.screen.size(this.size);
        await this.screen.write(next.data);
      }
      this.become({ kind: answer.state });
      if (answer.state === "ended") return;
    }
  }

  /** One read's answer, `late` when the link dropped it or held it too long, or `cut` by a key that already said why. */
  private async answerTo(waitMs: number) {
    let late: ReturnType<typeof setTimeout> | undefined;
    const given = new Promise<"late" | "cut">((resolve) => {
      this.interrupt = () => resolve("cut");
      late = setTimeout(() => resolve("late"), waitMs + ANSWER_LATE_MS);
    });
    try {
      return await Promise.race([this.door.read(this.reader.next(this.run, waitMs)), given]);
    } catch {
      return "late";
    } finally {
      clearTimeout(late);
      this.interrupt = () => {};
    }
  }
}

function wordsOf(state: SessionState): string | undefined {
  return state.kind === "refused" ? state.words : undefined;
}

/** The most one send carries, never parting the two halves of one character. */
function firstPiece(text: string): string {
  if (text.length <= TERMINAL_TYPED_CHARS) return text;
  const last = text.charCodeAt(TERMINAL_TYPED_CHARS - 1);
  const parts = last >= 0xd800 && last <= 0xdbff;
  return text.slice(0, parts ? TERMINAL_TYPED_CHARS - 1 : TERMINAL_TYPED_CHARS);
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
