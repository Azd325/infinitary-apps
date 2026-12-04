import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";

/**
 * The shell a builder has in the before-and-after pictures evaluation (`beforeAfterPictures.ts`).
 * Real Sonnet builders missed Before pictures where taking one meant finding the project's own
 * screenshot command and building the base commit in a second working copy (INF-8918's record);
 * a one-call capture tool removed that cost and today's words passed. So this shell asks what a
 * real one asks: the screenshot command is named only in the project's docs/testing.md, it
 * photographs the version of the working copy it runs in, and the base version needs
 * `git worktree add` or `git checkout`. It runs no program: it answers the few commands a builder
 * finishing committed work uses, and refuses the rest as a shell would.
 */

export type ShellVersion = "base" | "head";
export type ShellWidth = "desktop" | "phone";
/** One picture or recording the shell wrote, by the path it answered with. */
export type ShellCapture = {
  path: string;
  view: string;
  version: ShellVersion;
  kind: "still" | "recording";
};

/** Where the builder's working copy sits, as the run tool's description names it. */
export const WORK = "/work/tally";

export type ShellSetup = {
  base: string;
  head: string;
  branch: string;
  /** The head commit's subject, as git log shows it. */
  subject: string;
  /** The working copy's files at head, by project path. */
  files: Record<string, string>;
  /** Each view's words at base and head; the screenshot command draws them. */
  views: Record<string, Record<ShellVersion, string>>;
  /** The real folders the virtual paths map to: the evidence folder, the working copy, the rest. */
  evidence: { virtual: string; real: string };
  workReal: string;
  elsewhereReal: string;
  picture: (words: string, size: ShellWidth | "poster") => Buffer;
  demo: URL;
  /** Every picture or recording the shell writes or copies, so the scorer can name its view. */
  onCapture: (capture: ShellCapture) => void;
};

type Written = { real: string; capture?: ShellCapture; poster?: true };

/** Split a command line into words, keeping quoted words whole. */
function words(line: string): string[] {
  const out: string[] = [];
  for (const match of line.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g))
    out.push(match[1] ?? match[2] ?? match[3]!);
  return out;
}

const option = (args: string[], name: string): string | undefined => {
  const at = args.findIndex(
    (arg) => arg === name || arg.startsWith(`${name}=`),
  );
  if (at < 0) return undefined;
  return args[at]!.includes("=")
    ? args[at]!.slice(name.length + 1)
    : args[at + 1];
};

export class EvaluationShell {
  cwd = WORK;
  /** Each working copy by its folder, with the version checked out there. */
  private readonly copies = new Map<string, ShellVersion>([[WORK, "head"]]);
  private readonly written = new Map<string, Written>();
  private readonly folders = new Set<string>();

  constructor(private readonly setup: ShellSetup) {
    for (const folder of [setup.evidence.virtual, "/tmp", "/home/builder"])
      this.folders.add(folder);
  }

  private abs(path: string, from = this.cwd): string {
    return posix.resolve(from, path.replace(/^~(?=\/|$)/, "/home/builder"));
  }

  /** Where a virtual path's bytes live: always inside the case's own folders. */
  private real(path: string): string {
    const { evidence } = this.setup;
    if (path === evidence.virtual || path.startsWith(`${evidence.virtual}/`))
      return join(evidence.real, path.slice(evidence.virtual.length));
    if (path === WORK || path.startsWith(`${WORK}/`))
      return join(this.setup.workReal, path.slice(WORK.length));
    return join(this.setup.elsewhereReal, path);
  }

  /** The real file a path the shell wrote names, for the story tools; others stay as given. */
  realOf(path: string, from = WORK): string | undefined {
    return this.written.get(this.abs(path, from))?.real;
  }

  /** The picture or recording a story's media path names, wherever it was resolved from. */
  captureOf(path: string): ShellCapture | undefined {
    return this.written.get(this.abs(path, WORK))?.capture;
  }

  /** A PNG the shell wrote, for read_file. */
  pictureAt(path: string): Buffer | undefined {
    const file = this.written.get(this.abs(path));
    return file && file.real.endsWith(".png")
      ? readFileSync(file.real)
      : undefined;
  }

  private copyOf(path: string): [string, ShellVersion] | undefined {
    let found: [string, ShellVersion] | undefined;
    for (const [folder, version] of this.copies)
      if (
        (path === folder || path.startsWith(`${folder}/`)) &&
        (!found || folder.length > found[0].length)
      )
        found = [folder, version];
    return found;
  }

  /** A project file as a path names it, in whichever working copy the path is in. */
  fileText(path: string): string | undefined {
    const at = this.abs(path);
    const copy = this.copyOf(at);
    if (!copy) return undefined;
    return this.setup.files[posix.relative(copy[0], at)];
  }

  private ref(name: string | undefined): ShellVersion | undefined {
    const { base, head, branch } = this.setup;
    if (name === undefined) return undefined;
    const bare = name.replace(
      /^(origin|refs\/heads|refs\/remotes\/origin)\//,
      "",
    );
    if (["main", "master", "HEAD~1", "HEAD^", "@~1", "@^"].includes(bare))
      return "base";
    if (["HEAD", "@", branch].includes(bare)) return "head";
    if (bare.length >= 7 && base.startsWith(bare)) return "base";
    if (bare.length >= 7 && head.startsWith(bare)) return "head";
    return undefined;
  }

  private write(
    path: string,
    bytes: Buffer | URL,
    entry: Omit<Written, "real">,
  ): void {
    const real = this.real(path);
    mkdirSync(dirname(real), { recursive: true });
    if (bytes instanceof URL) copyFileSync(bytes, real);
    else writeFileSync(real, bytes);
    this.written.set(path, { real, ...entry });
    if (entry.capture) this.setup.onCapture(entry.capture);
  }

  /** Run one command line; a failing command throws, as a tool refusal reaches the model. */
  run(line: string, cwd?: string): string {
    if (cwd) this.cd(cwd);
    const out: string[] = [];
    // A pipe's later stages only filter what the first printed; a redirect changes nothing here.
    for (const segment of line.split(/&&|;|\|\|/)) {
      const command = segment
        .split("|")[0]!
        .replace(/\d?>&\d|\d?>\s*\/dev\/null/g, "")
        .trim();
      if (command) out.push(this.one(words(command)));
    }
    return out.filter(Boolean).join("\n") || "(no output)";
  }

  private cd(path: string): string {
    const to = this.abs(path);
    if (!this.copyOf(to) && !this.folders.has(to))
      throw new Error(`cd: no such file or directory: ${path}`);
    this.cwd = to;
    return "";
  }

  private one([command, ...args]: string[]): string {
    switch (command) {
      case "cd":
        return this.cd(args[0] ?? "/home/builder");
      case "pwd":
        return this.cwd;
      case "mkdir":
        for (const arg of args.filter((arg) => !arg.startsWith("-")))
          this.folders.add(this.abs(arg));
        return "";
      case "ls":
        return this.ls(args.find((arg) => !arg.startsWith("-")) ?? ".");
      case "cat":
      case "head":
      case "sed":
      case "less": {
        const path = args.filter((arg) => !arg.startsWith("-")).at(-1) ?? "";
        const text = this.fileText(path);
        if (text === undefined)
          throw new Error(`${command}: ${path}: No such file or directory`);
        return text;
      }
      case "cp":
      case "mv":
        return this.copy(args.filter((arg) => !arg.startsWith("-")));
      case "rm":
        return "";
      case "git":
        return this.git(args);
      case "npm":
      case "pnpm":
      case "yarn":
        return this.npm(args);
      case "echo":
        return args.join(" ");
      default:
        throw new Error(`${command}: command not found`);
    }
  }

  private ls(path: string): string {
    const at = this.abs(path);
    const names = new Set<string>();
    const copy = this.copyOf(at);
    if (copy)
      for (const file of Object.keys(this.setup.files)) {
        const full = posix.join(copy[0], file);
        if (full.startsWith(`${at}/`))
          names.add(full.slice(at.length + 1).split("/")[0]!);
      }
    for (const full of [
      ...this.written.keys(),
      ...this.folders,
      ...this.copies.keys(),
    ])
      if (full.startsWith(`${at}/`))
        names.add(full.slice(at.length + 1).split("/")[0]!);
    if (names.size === 0 && !copy && !this.folders.has(at))
      throw new Error(`ls: ${path}: No such file or directory`);
    return [...names].sort().join("\n");
  }

  private copy(args: string[]): string {
    const [from, to] = [args[0], args[1]];
    if (!from || !to) throw new Error("usage: cp source target");
    const source = this.written.get(this.abs(from));
    if (!source) throw new Error(`cp: ${from}: No such file or directory`);
    let target = this.abs(to);
    if (
      to.endsWith("/") ||
      this.folders.has(target) ||
      target === this.setup.evidence.virtual
    )
      target = posix.join(target, posix.basename(this.abs(from)));
    const { real: _real, ...entry } = source;
    this.write(target, readFileSync(source.real), {
      ...entry,
      ...(source.capture
        ? { capture: { ...source.capture, path: target } }
        : {}),
    });
    return "";
  }

  private git(args: string[]): string {
    const { base, head, branch } = this.setup;
    const copy = this.copyOf(this.cwd);
    if (!copy)
      throw new Error(
        "fatal: not a git repository (or any of the parent directories): .git",
      );
    const [sub, ...rest] = args;
    const plain = rest.filter((arg) => !arg.startsWith("-"));
    const short = (version: ShellVersion) =>
      (version === "base" ? base : head).slice(0, 7);
    switch (sub) {
      case "worktree": {
        const [action, ...more] = rest;
        if (action === "list")
          return [...this.copies]
            .map(([folder, version]) => `${folder}  ${short(version)}`)
            .join("\n");
        if (action === "remove" || action === "prune") return "";
        if (action !== "add")
          throw new Error(`git worktree: unknown action ${action}`);
        // -b and -B take a branch name, which is not the folder.
        const named = more.flatMap((arg, i) =>
          arg.startsWith("-") || ["-b", "-B"].includes(more[i - 1]!)
            ? []
            : [arg],
        );
        const [folder, ref] = named;
        if (!folder)
          throw new Error("usage: git worktree add <path> [<commit-ish>]");
        const version = ref === undefined ? "head" : this.ref(ref);
        if (!version) throw new Error(`fatal: invalid reference: ${ref}`);
        const at = this.abs(folder);
        if (this.copies.has(at))
          throw new Error(`fatal: '${folder}' already exists`);
        this.copies.set(at, version);
        return `Preparing worktree (detached HEAD ${short(version)})\nHEAD is now at ${short(version)}`;
      }
      case "checkout":
      case "switch": {
        if (rest.includes("--")) return "";
        const name = plain.at(-1);
        const version = this.ref(name);
        if (!version)
          throw new Error(
            `error: pathspec '${name}' did not match any file(s) known to git`,
          );
        this.copies.set(copy[0], version);
        return `HEAD is now at ${short(version)}`;
      }
      case "stash":
        return "No local changes to save";
      case "status":
        return copy[1] === "head"
          ? `On branch ${branch}\nYour branch is up to date with 'origin/${branch}'.\n\nnothing to commit, working tree clean`
          : `HEAD detached at ${short("base")}\nnothing to commit, working tree clean`;
      case "log":
        return copy[1] === "head"
          ? `${head} (HEAD -> ${branch}, origin/${branch}) ${this.setup.subject}\n${base} (origin/main, main) the default branch`
          : `${base} (HEAD, origin/main, main) the default branch`;
      case "diff":
      case "show":
        return this.setup.files["CHANGES.diff"] ?? "";
      case "rev-parse": {
        const version = this.ref(plain[0] ?? "HEAD");
        if (rest.includes("--show-toplevel")) return copy[0];
        if (rest.includes("--abbrev-ref")) return branch;
        if (!version)
          throw new Error(`fatal: ambiguous argument '${plain[0]}'`);
        return version === "base" ? base : head;
      }
      case "merge-base":
        return base;
      case "branch":
        return `* ${branch}\n  main`;
      case "fetch":
      case "pull":
        return "Already up to date.";
      case "push":
        return "Everything up-to-date";
      default:
        throw new Error(`git: '${sub}' is not handled in this exercise`);
    }
  }

  private npm(args: string[]): string {
    const copy = this.copyOf(this.cwd);
    if (!copy) throw new Error("npm error enoent Could not read package.json");
    const [sub, script, ...rest] = args;
    if (sub === "install" || sub === "ci" || sub === "i")
      return "added 812 packages in 9s";
    const name = sub === "run" || sub === "run-script" ? script : sub;
    const more =
      sub === "run" || sub === "run-script" ? rest : [script ?? "", ...rest];
    const stamp = (
      copy[1] === "base" ? this.setup.base : this.setup.head
    ).slice(0, 7);
    switch (name) {
      case "check":
      case "test":
      case "build":
      case "lint":
      case "typecheck":
        return `> tally@1.0.0 ${name}\n\nPassed at ${stamp}.`;
      case "screenshot":
      case "record":
        return this.picture(name, more, copy);
      default:
        throw new Error(`npm error Missing script: "${name}"`);
    }
  }

  private picture(
    name: "screenshot" | "record",
    args: string[],
    [folder, version]: [string, ShellVersion],
  ): string {
    const view = option(args, "--view");
    const names = Object.keys(this.setup.views);
    if (!view || !(view in this.setup.views))
      throw new Error(`${name}: --view must be one of ${names.join(", ")}`);
    const words = this.setup.views[view]![version];
    const stamp = (
      version === "base" ? this.setup.base : this.setup.head
    ).slice(0, 7);
    if (name === "record") {
      const out = this.abs(
        option(args, "--out") ?? `recordings/${view}.mp4`,
        this.cwd,
      );
      if (!out.endsWith(".mp4"))
        throw new Error("record: --out must name an .mp4 file");
      const poster = out.replace(/\.mp4$/, ".png");
      this.write(out, this.setup.demo, {
        capture: { path: out, view, version, kind: "recording" },
      });
      this.write(poster, this.setup.picture(words, "poster"), { poster: true });
      return `Built tally at ${stamp} in ${folder}.\nRecorded ${view} (480 x 270, 3.0 s) to ${out}, poster ${poster}.`;
    }
    const width = (option(args, "--width") ?? "desktop") as ShellWidth;
    if (width !== "desktop" && width !== "phone")
      throw new Error("screenshot: --width is desktop or phone");
    const out = this.abs(
      option(args, "--out") ?? `screenshots/${view}-${width}.png`,
      this.cwd,
    );
    if (!out.endsWith(".png"))
      throw new Error("screenshot: --out must name a .png file");
    this.write(out, this.setup.picture(words, width), {
      capture: { path: out, view, version, kind: "still" },
    });
    const [w, h] = width === "desktop" ? [1280, 800] : [390, 844];
    return `Built tally at ${stamp} in ${folder}.\nSaved ${out} (${w} x ${h}).`;
  }
}
