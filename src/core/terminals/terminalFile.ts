import { readFile } from "node:fs/promises";
import { z } from "zod";
import { writePrivate } from "../devices/identity";

/** What the home records of each open terminal: where, when and from which device, never what it shows. */
const openTerminalSchema = z.object({
  run: z.string().min(1),
  computer: z.string().min(1),
  /** The names as they were when it opened, for an end heard after either changed or left. */
  name: z.string().min(1),
  device: z.string().min(1).optional(),
  folder: z.string().min(1),
  home: z.boolean(),
  shell: z.string().min(1),
  project: z.string().min(1).optional(),
  startedAt: z.number(),
});
export type OpenTerminal = z.infer<typeof openTerminalSchema>;

const fileSchema = z.object({
  version: z.literal(1),
  /** Computers whose Terminal from your other devices is off. */
  off: z.array(z.string().min(1)),
  open: z.array(openTerminalSchema),
});

/** Its name in the app's data folder. */
export const TERMINAL_FILE = "terminals.json";

/**
 * The home's one file about terminals (docs/terminals.md, "What is kept"):
 * each computer's switch, and the terminals open now, so one that ends while
 * this app is closed still gets its end in Activity. A file that cannot be
 * read turns every switch off and is never written over.
 */
export class TerminalFile {
  private constructor(
    private readonly path: string,
    private file: z.infer<typeof fileSchema>,
    readonly unreadable: boolean,
  ) {}

  static async open(path: string): Promise<TerminalFile> {
    try {
      return new TerminalFile(
        path,
        fileSchema.parse(JSON.parse(await readFile(path, "utf8"))),
        false,
      );
    } catch (error) {
      const unreadable = (error as NodeJS.ErrnoException).code !== "ENOENT";
      return new TerminalFile(path, { version: 1, off: [], open: [] }, unreadable);
    }
  }

  /** Whether the person's other devices may open and use a terminal on the computer. */
  isOn(computer: string): boolean {
    return !this.unreadable && !this.file.off.includes(computer);
  }

  set(computer: string, on: boolean): void {
    const off = this.file.off.filter((id) => id !== computer);
    const next = { ...this.file, off: on ? off : [...off, computer] };
    // Saved before it holds: a switch that reads off and comes back on with the next start would mislead.
    if (!this.unreadable) this.save(next);
    this.file = next;
  }

  open(): readonly OpenTerminal[] {
    return this.file.open;
  }

  opened(terminal: OpenTerminal): void {
    this.keep({
      ...this.file,
      open: [...this.file.open.filter(({ run }) => run !== terminal.run), terminal],
    });
  }

  ended(run: string): void {
    this.keep({ ...this.file, open: this.file.open.filter((terminal) => terminal.run !== run) });
  }

  private save(next: z.infer<typeof fileSchema>): void {
    writePrivate(this.path, `${JSON.stringify(next, null, 2)}\n`);
  }

  /** The list of open terminals holds in memory whatever the disk says: the shell already runs or ended. */
  private keep(next: z.infer<typeof fileSchema>): void {
    this.file = next;
    if (this.unreadable) return;
    try {
      this.save(next);
    } catch (error) {
      console.warn("[terminals] the open terminals were not saved:", error);
    }
  }
}
