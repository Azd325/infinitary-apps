import {
  chmodSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  renameSync,
  rmSync,
  statSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { hostPlatform } from "../platform";

/**
 * Per-account Antigravity folders (INF-9071 part 2; docs/antigravity-client.md):
 * each folder account keeps its agy directory at `<accountDir>/home/.gemini`
 * (mode 0700), and every agy run for it carries `--gemini-dir` (or `HOME` /
 * `USERPROFILE` for `agy -p /usage`) and `AGY_CLI_FORCE_FILE_TOKEN_STORAGE=1`,
 * so no run can fall back to or overwrite the person's Terminal Keychain sign-in.
 */

/** Environment variable that keeps agy on the folder's token file rather than Keychain. */
export const ANTIGRAVITY_FILE_TOKEN_ENV = "AGY_CLI_FORCE_FILE_TOKEN_STORAGE";
export const ANTIGRAVITY_FILE_TOKEN_VALUE = "1";

/** Marker written in an account's vault directory once it owns a folder sign-in. */
export const ANTIGRAVITY_FOLDER_FILE = "antigravity-folder.json";

/** Subdirectory under `.gemini` where agy stores its CLI state and OAuth token file. */
export const ANTIGRAVITY_APP_DATA_DIR_NAME = "antigravity-cli";

/** Token file agy writes inside `antigravity-cli` when file storage is forced. */
export const ANTIGRAVITY_TOKEN_FILE_NAME = "antigravity-oauth-token";

/** Every agy launcher kind the app starts for a folder account. */
export const AGY_LAUNCHER_KINDS = [
  "crewmate",
  "seat",
  "login",
  "sign-in-check",
  "offer-check",
  "logout",
  "usage",
] as const;

export type AgyLauncherKind = (typeof AGY_LAUNCHER_KINDS)[number];

/** The account's isolated home directory (`<accountDir>/home`), used as HOME for `agy -p /usage`. */
export function antigravityAccountHome(accountDir: string): string {
  return join(accountDir, "home");
}

/** The account's isolated `.gemini` directory (`<accountDir>/home/.gemini`). */
export function antigravityGeminiDir(accountDir: string): string {
  return join(antigravityAccountHome(accountDir), ".gemini");
}

/** The account's `antigravity-cli` directory inside its `.gemini` directory. */
export function antigravityAppDataDir(geminiDir: string): string {
  return join(geminiDir, ANTIGRAVITY_APP_DATA_DIR_NAME);
}

/** The token file path inside a `.gemini` directory. Never read; only existence is checked. */
export function antigravityTokenFile(geminiDir: string): string {
  return join(antigravityAppDataDir(geminiDir), ANTIGRAVITY_TOKEN_FILE_NAME);
}

/**
 * Typed existence check for `<geminiDir>/antigravity-cli/antigravity-oauth-token`.
 * Infinitary never reads the file's contents; only whether a regular file exists.
 */
export function hasAntigravityTokenFile(geminiDir: string): boolean {
  try {
    return statSync(antigravityTokenFile(geminiDir)).isFile();
  } catch {
    return false;
  }
}

/**
 * Returns the account's `.gemini` folder when the account owns a folder sign-in,
 * or undefined for a legacy account still on the Terminal's Keychain sign-in.
 */
export function readAntigravityFolder(accountDir: string): string | undefined {
  try {
    const parsed: unknown = JSON.parse(
      readFileSync(join(accountDir, ANTIGRAVITY_FOLDER_FILE), "utf8"),
    );
    if (!parsed || typeof parsed !== "object") return undefined;
    return (parsed as { version?: unknown }).version === 1
      ? antigravityGeminiDir(accountDir)
      : undefined;
  } catch {
    return undefined;
  }
}

/** Creates `<accountDir>/home/.gemini` with 0700 permissions and returns its path. */
export function ensureAntigravityFolder(accountDir: string): string {
  const home = antigravityAccountHome(accountDir);
  const geminiDir = antigravityGeminiDir(accountDir);
  mkdirSync(geminiDir, { recursive: true, mode: 0o700 });
  if (hostPlatform() !== "win32") {
    chmodSync(home, 0o700);
    chmodSync(geminiDir, 0o700);
  }
  return geminiDir;
}

/** Marks the account as owning its folder sign-in after the token file is verified. */
export function writeAntigravityFolder(accountDir: string): string {
  const geminiDir = ensureAntigravityFolder(accountDir);
  writeFileSync(join(accountDir, ANTIGRAVITY_FOLDER_FILE), JSON.stringify({ version: 1 }), {
    mode: 0o600,
  });
  return geminiDir;
}

/**
 * The base environment every agy run shares: automatic updates off (agy 1.5.23
 * to 1.5.25 turn updates off only for "true", never "1") and account info hidden.
 */
export function usageEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return { ...env, AGY_CLI_DISABLE_AUTO_UPDATE: "true", AGY_CLI_HIDE_ACCOUNT_INFO: "true" };
}

/**
 * Links `link.from` (`<hostGeminiDir>/antigravity-cli`) to `link.to`
 * (`<accountGeminiDir>/antigravity-cli`) so a seat or crewmate keeps its own
 * `--gemini-dir` while reaching the folder account's sign-in without copying it.
 * agy 1.5.25 refuses absolute `--app-data-dir` paths outside `--gemini-dir`,
 * so a folder link (symlink on POSIX, junction on Windows) is used instead.
 */
export function applyAntigravityLink(
  link: { from: string; to: string },
  platform: NodeJS.Platform = hostPlatform(),
): void {
  mkdirSync(link.to, { recursive: true, mode: 0o700 });
  if (platform !== "win32") chmodSync(link.to, 0o700);
  mkdirSync(dirname(link.from), { recursive: true, mode: 0o700 });
  try {
    const stat = lstatSync(link.from);
    if (stat.isSymbolicLink()) {
      if (readlinkSync(link.from) === link.to) return;
      unlinkSync(link.from);
    } else {
      // Preserve pre-folder conversations and state by merging into the account's
      // antigravity-cli folder without overwriting the account's token file.
      if (stat.isDirectory()) mergeDirectoryInto(link.from, link.to);
      rmSync(link.from, { recursive: true, force: true });
    }
  } catch {
    // Nothing at link.from yet.
  }
  symlinkSync(link.to, link.from, platform === "win32" ? "junction" : "dir");
}

/** Moves files from an existing pre-folder `antigravity-cli` dir into `dst` without overwriting existing entries or the token file. */
function mergeDirectoryInto(src: string, dst: string): void {
  mkdirSync(dst, { recursive: true, mode: 0o700 });
  for (const entry of readdirSync(src, { withFileTypes: true })) {
    if (entry.name === ANTIGRAVITY_TOKEN_FILE_NAME) continue;
    const from = join(src, entry.name);
    const to = join(dst, entry.name);
    if (entry.isDirectory()) {
      if (existsSync(to) && lstatSync(to).isDirectory()) {
        mergeDirectoryInto(from, to);
      } else if (!existsSync(to)) {
        try {
          renameSync(from, to);
        } catch {
          cpSync(from, to, { recursive: true });
        }
      }
    } else if (!existsSync(to)) {
      try {
        renameSync(from, to);
      } catch {
        cpSync(from, to);
      }
    }
  }
}

/** Removes a folder link at `<hostGeminiDir>/antigravity-cli` when returning to a legacy login. */
export function unlinkAntigravityAppData(hostGeminiDir: string): void {
  const linkPath = antigravityAppDataDir(hostGeminiDir);
  try {
    if (lstatSync(linkPath).isSymbolicLink()) unlinkSync(linkPath);
  } catch {
    // Nothing to unlink.
  }
}

export type AgyFolderLaunchInput =
  | {
      kind: "crewmate";
      baseArgs: readonly string[];
      geminiDir: string;
      crewHome: string;
      env: NodeJS.ProcessEnv;
      platform?: NodeJS.Platform;
    }
  | {
      kind: "seat";
      baseArgs: readonly string[];
      geminiDir: string;
      seatHome: string;
      seatAgent: string;
      env: NodeJS.ProcessEnv;
      platform?: NodeJS.Platform;
    }
  | {
      kind: "login";
      baseArgs: readonly string[];
      geminiDir: string;
      env: NodeJS.ProcessEnv;
      platform?: NodeJS.Platform;
    }
  | {
      kind: "sign-in-check" | "offer-check" | "logout";
      baseArgs: readonly string[];
      geminiDir: string;
      env: NodeJS.ProcessEnv;
      platform?: NodeJS.Platform;
    }
  | {
      kind: "usage";
      baseArgs: readonly string[];
      geminiDir: string;
      printTimeout: string;
      env: NodeJS.ProcessEnv;
      platform?: NodeJS.Platform;
    };

export type AgyFolderLaunch = {
  args: string[];
  env: NodeJS.ProcessEnv;
  /** Present for `seat` and `crewmate`: the folder link connecting their folder to the account's sign-in. */
  link?: { from: string; to: string };
};

/**
 * The single launch builder for every agy run on a folder account.
 * Guarantees that every launcher kind carries the account's folder (via
 * `--gemini-dir`, an `antigravity-cli` folder link for seat/crewmate, or
 * `HOME`/`USERPROFILE` for print-mode usage), `AGY_CLI_FORCE_FILE_TOKEN_STORAGE=1`,
 * and `usageEnv`'s auto-update/account-info switches.
 */
export function buildAgyFolderLaunch(input: AgyFolderLaunchInput): AgyFolderLaunch {
  const platform = input.platform ?? hostPlatform();
  const baseEnv: NodeJS.ProcessEnv = {
    ...usageEnv(input.env),
    [ANTIGRAVITY_FILE_TOKEN_ENV]: ANTIGRAVITY_FILE_TOKEN_VALUE,
  };

  switch (input.kind) {
    case "crewmate":
      return {
        args: [...input.baseArgs, "--gemini-dir", input.crewHome],
        env: baseEnv,
        link: {
          from: antigravityAppDataDir(input.crewHome),
          to: antigravityAppDataDir(input.geminiDir),
        },
      };
    case "seat":
      return {
        args: [...input.baseArgs, "--gemini-dir", input.seatHome, "--agent", input.seatAgent],
        env: baseEnv,
        link: {
          from: antigravityAppDataDir(input.seatHome),
          to: antigravityAppDataDir(input.geminiDir),
        },
      };
    case "login":
      return {
        args: [...input.baseArgs, "acp", "--login", "--gemini-dir", input.geminiDir],
        env: baseEnv,
      };
    case "sign-in-check":
    case "offer-check":
    case "logout":
      return {
        args: [...input.baseArgs, "acp", "--gemini-dir", input.geminiDir],
        env: baseEnv,
      };
    case "usage": {
      const accountHome = dirname(input.geminiDir);
      const envWithHome: NodeJS.ProcessEnv = {
        ...baseEnv,
        HOME: accountHome,
        // On Windows, agy is a Go binary and reads its home folder from USERPROFILE.
        ...(platform === "win32" ? { USERPROFILE: accountHome } : {}),
      };
      return {
        args: [
          ...input.baseArgs,
          "-p",
          "/usage",
          "--output-format",
          "json",
          "--print-timeout",
          input.printTimeout,
        ],
        env: envWithHome,
      };
    }
  }
}
