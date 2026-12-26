import type { PrivateDetailKind } from "./cardLinks";
import { KEY_FORMATS } from "./keyFormats";
import { plainQuotes } from "./searchText";
import { AFTER_CODE, TERMINAL_CODE } from "./writtenCodes.ts";

/**
 * The one list of private details the app finds in words (docs/private-details.md): file paths, computer names,
 * email and network addresses, and keys in a format the app knows (`KEY_FORMATS`). An explicit list, never a
 * completeness claim: words in no form here are not found, and text inside a picture never is.
 *
 * Each reader selects its own kinds from it. The Share panel hides every kind in a shared copy
 * (docs/card-links.md, "The Share panel"), /feedback refuses a draft holding emails, network addresses and keys
 * (docs/feedback.md, "The guard"), and the screen hides only what a viewer could use against the person: emails,
 * network addresses written as numbers and keys (`ON_SCREEN_KINDS`). It holds no Node module, so a window and a
 * card's page read the same patterns.
 */

const LETTER = String.raw`\p{L}\p{N}`;
const SEGMENT = `[${LETTER}_.@+%-]+`;
/** A path never ends on the period or comma that ends its sentence. */
const NO_SENTENCE_END = "(?<![.,;:!?])";
/** A colon and one slash inside a web address: in its query, before its path, or where a tool dropped a slash. */
const IN_ADDRESS = String.raw`(?:\bhttps?:|\w://[^\s"'<>\x60]*)`;
/** Stands for each character of a terminal's color code while paths are read (`asPathsRead`). No name holds one. */
const COLOR = "\\x00";
/** A script's pattern, as in `{ dark:/night/.test(name) }`, is no path. */
const SCRIPT_PATTERN = String.raw`/[^/\s]+/[a-z]*\.(?:test|exec)\(`;
/**
 * A path right after a terminal's color code, or after a colon: a label's (`Log:/Users/sam`), a computer's
 * (`studio:/Users/sam`) or the one before each next folder of a list such as PATH. Inside a web address, whose port a
 * tool may print in bold, only a home folder starts one.
 */
const AFTER_MARK = `(?<=[:${COLOR}])(?=[~/])(?!${SCRIPT_PATTERN})(?:(?<!${IN_ADDRESS})|(?=(?:~|/Users|/home)/[${LETTER}_]))`;
/** Where a path may start: never inside an address, nor after a unit's sign (`20°/s`). */
const PATH_START = `(?:(?<![${LETTER}_:/.~%°×${COLOR}-])|${AFTER_MARK})`;
const HOME = `${PATH_START}~/`;
/**
 * A color code inside a path, as a tool prints a folder and its file in two colors. One beside a space or a sentence's
 * sign is where the path's own color ends, and the path with it.
 */
const colorInside = (separator: string) =>
  `(?<!\\s)${COLOR}+(?=[_.@+%#$=-]*[${LETTER}]|${separator})`;

const oneOf = (...patterns: string[]) => `(?:${patterns.join("|")})`;

/**
 * How a path parts its names: `one` separator as a pattern, its `characters`, which no name holds, and the separator
 * that `closes` a name holding spaces.
 */
type Separator = { one: string; characters: string; closes: string };

/**
 * The names a path's `separator` parts: `folder`, one name with the separator before it, and `rest`, every name left.
 *
 * The separator after a folder's name closes it, so the name may hold single spaces ("Application Support") and nearly
 * any sign ("shop (old)", "a=b"). Nothing closes the last name, which ends at its first space or at a sign a sentence
 * puts after a path. A later separator must not pull a sentence's words into the path, so a folder's name never runs
 * across punctuation before a space, a bracket that opens in a later word and does not close, `&&` or the next path:
 * `~/shop, then docs/plan` and `~/shop (see docs/plan)` both end at `shop`.
 *
 * Each character fits one branch only, so a long text is never read twice from one start.
 */
function pathNames(
  { one, characters, closes }: Separator,
  afterBackslash: string,
): { folder: string; rest: string } {
  const ends = `(?:${HOME}|&&|(?<=\\p{Pe})\\.\\s|[\`<>|])`;
  const plain = `(?!${ends})[${LETTER}\\p{M}\\p{Pc}\\p{Cf}\\p{S}.@%&#*-]`;
  const brackets = `\\p{Ps}[^\\p{Ps}\\p{Pe}${characters}\\n"\`<>|]*\\p{Pe}`;
  const openBracket = `(?<![\\s${characters}])(?!${brackets})\\p{Ps}`;
  const color = colorInside(one);
  const goesOn = `(?!\\.+\\s)(?=${plain}|[\\p{Ps}\\p{Pe}])`;
  const sign = oneOf(
    plain,
    color,
    brackets,
    openBracket,
    `[!…\\p{Pe}](?:${goesOn}|(?=${one}))`,
    `(?<![\\s${characters}])[,;:'’·–—]${goesOn}`,
    afterBackslash,
  );
  // A later word holds a letter or a number, or is a sign that joins two words of a name ("Fish & Chips"). An option's
  // value (`--out=/tmp/shop`) is a path of its own.
  const word = `(?=[^\\s${characters}]*[${LETTER}]|[_.@+%=&-]+[ ${characters}])(?:(?!=${one})${sign})+`;
  const folder = `${one}${sign}+(?:(?: ${word})+(?=${closes})|(?=${one}))`;
  // The sentence's own possessive stays out: `~/shop's plan`.
  const possessive = `['’]s?(?![${LETTER}_-]|\\.[${LETTER}])`;
  const lastSign = oneOf(
    color,
    `(?!${ends})[${LETTER}\\p{M}_.@+%=#$^~-]`,
    `[&,*](?!${HOME}|[A-Za-z]:[\\\\/])(?=[${LETTER}])`,
    `\\*(?=\\.[${LETTER}])`,
    `\\p{Ps}[^\\p{Ps}\\p{Pe}${characters}\\s"\`<>|]*\\p{Pe}`,
    `(?:${openBracket}|[…\\p{Pe}])(?=[${LETTER}])`,
    `(?!${possessive})['’]`,
    afterBackslash,
  );
  const last = `${lastSign}+${NO_SENTENCE_END}`;
  return {
    folder,
    rest: oneOf(`(?:${folder})+${one}(?:${last})?`, `${one}${last}`),
  };
}

/** A sign or space a shell reads as part of a name after a backslash: `Application\ Support`. */
const SHELL_ESCAPE = `\\\\(?:[^${LETTER}\\s\\\\/"'\`]| |'(?=[${LETTER}]))`;
// Marked pure so that the phones' pages, which read this module and find no path, leave the path patterns out.
const NAMES = /* @__PURE__ */ pathNames({ one: "/", characters: "/", closes: "/" }, SHELL_ESCAPE);
/**
 * A Windows path's names. Code doubles each backslash, and a path may mix both slashes; a name with spaces ends only at
 * the slash the path began with, so of `C:\shop and docs/plan.md` the words after `shop` stay readable.
 */
const BACKSLASH_NAMES = /* @__PURE__ */ pathNames(
  { one: "[\\\\/]+", characters: "\\\\/", closes: "\\\\" },
  "(?!)",
);
// Here a backslash before a letter or a number parts two names, and any other is the shell's escape.
const FORWARD_NAMES = /* @__PURE__ */ pathNames(
  { one: `(?:/+|\\\\+(?=[${LETTER}]))`, characters: "\\\\/", closes: "/" },
  SHELL_ESCAPE,
);
/** Words and signs that end a drive's bare root, as in "copy it to C:/." */
const WORD_ENDS = `(?=[\\s"'\`),.;]|$)`;
/** The computer a network share is on. Two characters at least, so a line break code writes as `\\n` is none. */
const SHARE_HOST = `[${LETTER}][${LETTER}_.$@-]+`;
/** A share's path where `slash` is one backslash as the text writes it. */
const sharePath = (slash: string) =>
  `(?<![${LETTER}_\\\\])${slash}${slash}(?:\\?${slash}UNC${slash})?${SHARE_HOST}(?=${slash}(?!\\\\))${BACKSLASH_NAMES.rest}`;
/** The first name of a path from the root. */
const FIRST_NAME = `[${LETTER}_.@+%${COLOR}-]+`;
const COLOR_IN_ADDRESS = /* @__PURE__ */ colorInside("/");
const SHARE_PATH = /* @__PURE__ */ sharePath("\\\\");
const DOUBLED_SHARE_PATH = /* @__PURE__ */ sharePath("\\\\\\\\");
const PATHS = [
  new RegExp(`${PATH_START}~${NAMES.rest}`, "gu"),
  // From the root, two names at least, the first in plain letters: `f(x)/g(x)` and `/[a-z]+/g` are no paths.
  new RegExp(
    `(?:${PATH_START}|(?<=\\bfile://[${LETTER}.-]*))(?=/${FIRST_NAME}(?: ${FIRST_NAME})*/)${NAMES.folder}${NAMES.rest}`,
    "gu",
  ),
  // A bracket at the end is the sentence's; the pattern above takes one that closes inside the path.
  new RegExp(
    `\\b(?:file:///?|(?:smb|cifs|afp|nfs)://)(?:[^\\s"'<>\`${COLOR}]|${COLOR_IN_ADDRESS})+(?<![.,;:!?)\\]}])`,
    "gu",
  ),
  new RegExp(`\\b[A-Za-z]:(?=\\\\)(?:${BACKSLASH_NAMES.rest}|\\\\)`, "gu"),
  new RegExp(
    `\\b[A-Za-z]:${AFTER_MARK}(?:(?=/+[${LETTER}_.~$%@${COLOR}])${FORWARD_NAMES.rest}|/${WORD_ENDS})`,
    "gu",
  ),
  new RegExp(SHARE_PATH, "gu"),
  new RegExp(DOUBLED_SHARE_PATH, "gu"),
];
/**
 * Paths in someone's home folder, as a file about to be published may hold them
 * (`src/core/plugins/listingScan.ts`): `named` spells out a user's folder, a backslash doubled as code writes it
 * included, and `short` starts from `~`. Read as written, since source text has no sentences; never a part of an
 * address or of a relative path, such as `https://site.example/home/page`.
 */
export const PUBLISHED_HOME_PATHS = {
  named: [
    new RegExp(
      `(?<![${LETTER}_.@}$~/-])(?:file:\\/\\/)?/(?:Users|home)/(?!Shared/)${SEGMENT}`,
      "gu",
    ),
    new RegExp(
      String.raw`(?<![${LETTER}])[A-Za-z]:(?:\\{1,2}|/)Users(?:\\{1,2}|/)(?!Public)${SEGMENT}`,
      "gu",
    ),
  ],
  short: [new RegExp(`(?<![${LETTER}_.@}$~/-])~/${SEGMENT}`, "gu")],
} as const;
const EMAIL = new RegExp(String.raw`[${LETTER}._%+-]+@[${LETTER}.-]+\.\p{L}{2,}`, "gu");
// An octet may carry leading zeros (`192.168.01.20`), as people and some tools write it.
const OCTET = String.raw`(?:25[0-5]|2[0-4]\d|[01]?\d?\d)`;
// An IPv6 address stands apart from words: no letter, digit or underscore touches it, so code such as `std::fs` or a
// style rule's `a::before` is never one. One colon after a word may lead it, as in `addr:fe80::1`; two never do.
const V6_BEFORE = String.raw`(?:(?<![\p{L}\p{N}_:])|(?<=[\p{L}\p{N}_]:)|${AFTER_CODE})`;
// A colon may end the sentence's clause after one ("answered on fe80::1: done"), never continue its groups.
const V6_AFTER = String.raw`(?![\p{L}\p{N}_]|:[\p{L}\p{N}_:])`;
/** Network addresses written as numbers: IPv4 and IPv6. */
const NUMBERED_ADDRESSES = [
  new RegExp(String.raw`(?<![\d.])${OCTET}(?:\.${OCTET}){3}(?![\d.]*\d)`, "gu"),
  new RegExp(`${V6_BEFORE}(?:[0-9A-Fa-f]{1,4}:){7}[0-9A-Fa-f]{1,4}${V6_AFTER}`, "gu"),
  new RegExp(
    `${V6_BEFORE}[0-9A-Fa-f]{1,4}(?::[0-9A-Fa-f]{1,4})*::(?:[0-9A-Fa-f]{1,4}(?::[0-9A-Fa-f]{1,4})*)?${V6_AFTER}`,
    "gu",
  ),
];
/**
 * A computer's name on the local network, such as `studio-mac.local`: an address by name, a computer name on screen.
 * It may hold an underscore, as some computers' names and a key's form (`ghp_…`) do.
 */
const LOCAL_NAMES = new RegExp(
  String.raw`\b[${LETTER}_-]+(?:\.[${LETTER}_-]+)*\.(?:local|lan|internal|home\.arpa)\b`,
  "gu",
);
// The name ends where no letter, hyphen or further label follows; a sentence's period may.
const LOCAL_SUFFIX = String.raw`\.(?:local|lan|internal|home\.arpa)(?![${LETTER}-]|\.[${LETTER}])`;
/**
 * A network share's path written with slashes, as in `//nas/team/notes.md`. A computer's name with any other dot is a
 * web address without its scheme (`//cdn.example.com/app.js`).
 */
const SLASHED_SHARES = new RegExp(
  `(?<![${LETTER}_:/.~%°×+-])//(?:[${LETTER}_.-]+@)?(?:[${LETTER}][${LETTER}_$-]+(?:${LOCAL_SUFFIX})?|(?:\\d{1,3}\\.){3}\\d{1,3})(?=/[${LETTER}_.$])${FORWARD_NAMES.rest}`,
  "gu",
);
/**
 * An email whose domain is no local network's name: `sam@studio-mac.local` is a user name on a computer, which the
 * screen leaves drawn (`SSH_ADDRESS`).
 */
const SCREEN_EMAIL = new RegExp(
  String.raw`[${LETTER}._%+-]+@(?![${LETTER}.-]*${LOCAL_SUFFIX})[${LETTER}.-]+\.\p{L}{2,}`,
  "gu",
);
/**
 * A user name at a computer's local name, such as `sam@studio-mac.local`: drawn on screen, and refused by the
 * feedback guard as an email address, as every address with an @ is there.
 */
export const SSH_ADDRESS = new RegExp(`[${LETTER}._%+-]+@[${LETTER}.-]*${LOCAL_SUFFIX}`, "gu");

/**
 * One detail found. `keys` holds the ranges of any other kind that read as a key, which stay hidden when the detail is
 * shown.
 */
export type FoundDetail = {
  kind: PrivateDetailKind;
  start: number;
  end: number;
  text: string;
  keys?: readonly { start: number; end: number }[];
};

type Find<K extends string> = { kind: K; start: number; end: number };

function findAll<K extends string>(text: string, kind: K, patterns: readonly RegExp[]): Find<K>[] {
  return patterns.flatMap((pattern) =>
    Array.from(text.matchAll(pattern), (match) => ({
      kind,
      start: match.index,
      end: match.index + match[0].length,
    })),
  );
}

const TERMINAL_CODES = /* @__PURE__ */ new RegExp(TERMINAL_CODE, "g");
/**
 * Line breaks and tabs as code writes them, right before a path. Before any other word one may be a Windows folder's
 * first letter (`C:\notes`), and before two backslashes a doubled one's whole name (`C:\\n\\notes`).
 */
const WRITTEN_BREAKS =
  /(?:\\+[nrt])+(?=~?\\*\/|[A-Za-z]:[\\/]|(?:file|smb|cifs|afp|nfs):\\*\/)|(?<!\\)(?:\\[nrt])+(?=\\\\)/g;

/**
 * `text` as its paths are read, and where a place in it stands in `text`: a color code is `COLOR`s, a written line
 * break is real ones, and a slash JSON writes as `\/` is a plain one. JSON writes every slash of a word that way, so a
 * word that also holds a plain one is a script's pattern (`/^\/api\/orders/`) and stays as it is, or the card's own
 * script would no longer run.
 */
function asPathsRead(text: string): { read: string; place: (at: number) => number } {
  const coded = text
    .replace(TERMINAL_CODES, (code) => "\x00".repeat(code.length))
    .replace(WRITTEN_BREAKS, (code) => "\n".repeat(code.length));
  if (!coded.includes("\\/")) return { read: coded, place: (at) => at };
  // Where in `read` each backslash left out stood, in order.
  const leftOut: number[] = [];
  const read = coded.replace(/[^\s"'`]+/g, (word, start: number) =>
    /(?<!\\)\//.test(word)
      ? word
      : word.replace(/\\+(?=\/)/g, (run, at: number) => {
          leftOut.push(...Array<number>(run.length).fill(start + at - leftOut.length));
          return "";
        }),
  );
  return {
    read,
    place: (at) => {
      const before = leftOut.findIndex((place) => place >= at);
      return at + (before < 0 ? leftOut.length : before);
    },
  };
}

/** Every path in `text`. */
function findPaths(text: string): Find<"path">[] {
  const { read, place } = asPathsRead(text);
  return findAll(read, "path", [...PATHS, SLASHED_SHARES]).map(({ kind, start, end }) => ({
    kind,
    start: place(start),
    end: place(end),
  }));
}

/**
 * `finds`, in the order they appear, with those that overlap as one range that covers them all, so no part of an
 * address, a key or a name stays readable beside the other.
 */
function joinOverlaps<K extends string>(
  finds: readonly Find<K>[],
): { start: number; end: number; finds: Find<K>[] }[] {
  const joined: { start: number; end: number; finds: Find<K>[] }[] = [];
  for (const find of [...finds].sort((a, b) => a.start - b.start)) {
    const last = joined.at(-1);
    if (last && find.start < last.end) {
      last.end = Math.max(last.end, find.end);
      last.finds.push(find);
    } else joined.push({ start: find.start, end: find.end, finds: [find] });
  }
  return joined;
}

/** The lowest kind names finds hidden as one; a key only when nothing but the key is hidden. */
const RANK: Record<PrivateDetailKind, number> = {
  path: 0,
  email: 1,
  address: 2,
  computer: 3,
  key: 4,
};

function escaped(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * The pattern for any of `texts` however a card writes their apostrophes and quotes, for matching against text in
 * `plainQuotes` form. The longest comes first, so that one which starts another never leaves the other's end readable.
 * A script writes a straight apostrophe as `\'` inside its own quotes.
 */
export function writtenEitherWay(texts: readonly string[]): string {
  return [...new Set(texts.map(plainQuotes))]
    .sort((a, b) => b.length - a.length)
    .map((text) => escaped(text).replaceAll("'", String.raw`\\?'`))
    .join("|");
}

/**
 * The finder for one first mate's computers: their names as it knows them, each as a whole word in any case and with
 * its apostrophes and quotes written either way, curly or straight. macOS names a computer with a curly apostrophe,
 * and a keyboard types a straight one.
 */
export class PrivateDetailFinder {
  private readonly computers: RegExp | undefined;

  constructor(computerNames: readonly string[]) {
    const names = computerNames.map((name) => name.trim()).filter((name) => name.length >= 3);
    this.computers =
      names.length > 0
        ? new RegExp(
            `(?:(?<![${LETTER}])|${AFTER_CODE})(?:${writtenEitherWay(names)})(?![${LETTER}])`,
            "giu",
          )
        : undefined;
  }

  /**
   * Every private detail in `text`, in the order they appear; finds that overlap are one, hidden whole. An email and a
   * key that overlap are always a key: the Share panel lets its author show an email again, never a key. Any other kind
   * a key overlaps keeps its kind, its `keys` naming the parts that stay hidden: a folder such as `xai-demo` only looks
   * like a key, so its author can still show the rest of the path.
   */
  find(text: string): FoundDetail[] {
    const keysAndEmails = joinOverlaps([
      ...findAll<"key" | "email">(text, "key", Object.values(KEY_FORMATS)),
      ...findAll<"key" | "email">(text, "email", [EMAIL]),
    ]).map(({ start, end, finds }): Find<PrivateDetailKind> => {
      const kind = finds.some((find) => find.kind === "key") ? "key" : "email";
      return { kind, start, end };
    });
    return joinOverlaps<PrivateDetailKind>([
      ...keysAndEmails,
      ...findPaths(text),
      ...findAll<PrivateDetailKind>(text, "address", [...NUMBERED_ADDRESSES, LOCAL_NAMES]),
      ...(this.computers
        ? findAll<PrivateDetailKind>(plainQuotes(text), "computer", [this.computers])
        : []),
    ]).map(({ start, end, finds }) => {
      const found = { start, end, text: text.slice(start, end) };
      const keys = finds.filter(({ kind }) => kind === "key");
      if (keys.some((key) => key.start === start && key.end === end))
        return { kind: "key", ...found };
      const { kind } = finds.reduce((a, b) => (RANK[b.kind] < RANK[a.kind] ? b : a));
      return { kind, ...found, ...(keys.length > 0 ? { keys } : {}) };
    });
  }
}

/**
 * The kinds the screen hides (the captain's answer on what counts: "only information that when exposed can be used
 * to affect the user. like email, ip address, keys etc."): names, computer names, user names and folder paths stay
 * drawn, as does a network address by its local name.
 */
export type OnScreenKind = "email" | "address" | "key";

export type OnScreenDetail = { kind: OnScreenKind; start: number; end: number; text: string };

/**
 * The patterns the screen hides, as `onScreenDetails` reads them, finds that overlap hidden as one; a card's page reads
 * the same sources in its bridge (`FRAME_PRIVATE_SCRIPT`). Paths are not among them,
 * so an email or a key inside a path is hidden while the rest of the path stays drawn.
 */
export const ON_SCREEN_PATTERNS: ReadonlyArray<{ kind: OnScreenKind; pattern: RegExp }> = [
  ...Object.values(KEY_FORMATS).map((pattern) => ({ kind: "key" as const, pattern })),
  { kind: "email", pattern: SCREEN_EMAIL },
  ...NUMBERED_ADDRESSES.map((pattern) => ({ kind: "address" as const, pattern })),
];

/**
 * Whether `text` may hold a detail the screen hides: every on-screen pattern needs one of these, so text without
 * any is skipped unread, which keeps a long page's pass short. A test plants a sample of every `KEY_FORMATS` name
 * and every other on-screen kind to hold it to `ON_SCREEN_PATTERNS`.
 */
export const ON_SCREEN_HINT =
  /@|\d\.\d|[0-9A-Fa-f]:[0-9A-Fa-f:]|sk-|xai-|gh[opusr]_|github_pat_|glpat-|ATATT|-----BEGIN|AKIA|xox[abprs]-|GOCSPX-|AIza/;

/**
 * The details the screen hides in `text`, in the order they appear, none overlapping. The longest of finds hidden as
 * one names the kind: `xai-team@example.com` is an email, though its name reads as a key. Of two as long, the one that
 * starts first does.
 */
export function onScreenDetails(text: string): OnScreenDetail[] {
  if (!ON_SCREEN_HINT.test(text)) return [];
  return joinOverlaps(
    ON_SCREEN_PATTERNS.flatMap(({ kind, pattern }) => findAll(text, kind, [pattern])),
  ).map(({ start, end, finds }) => {
    const { kind } = finds.reduce((a, b) => (b.end - b.start > a.end - a.start ? b : a));
    return { kind, start, end, text: text.slice(start, end) };
  });
}
