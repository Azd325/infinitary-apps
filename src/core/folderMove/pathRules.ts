import { type PlatformPath, posix, sep, win32 } from "node:path";
import { PERSONAL_WORKSPACE_NAME } from "../paths";

/** A drive letter (`C:\`, `C:/`) or a network share (`\\server`): only Windows writes either. */
const WINDOWS_PATH = /^(?:[A-Za-z]:[\\/]|\\\\)/;

/**
 * The path rules of the computer that wrote an absolute path, which this
 * computer's rules misread: a home moved from Windows to Linux or a Mac, or
 * back, keeps paths in its own form (#1550), and a computer that runs work
 * sends the home paths in its own (#1396). Neither names its system beside
 * the path, so the path says which.
 */
export function pathRulesOf(path: string): PlatformPath {
  return WINDOWS_PATH.test(path) ? win32 : posix;
}

/**
 * The older folder by every path that names it: as the app named it, and as
 * the disk resolves it where a link lies on the way (`/var` and
 * `/private/var` on a Mac), since a path the app stored and one git stored
 * may each have taken either (./move.ts `pathsOf`).
 */
export type Froms = readonly string[];

/**
 * `value` in the new folder `to`, or undefined when it is not in the older
 * one. `fromSep` is the separator of the computer that wrote `value`; the rest
 * of the path is written with this computer's.
 */
export function movedPath(
  value: string,
  froms: Froms,
  to: string,
  fromSep: string = sep,
): string | undefined {
  for (const from of froms) {
    if (value === from) return to;
    if (value.startsWith(`${from}${fromSep}`))
      return `${to}${value.slice(from.length).split(fromSep).join(sep)}`;
  }
  return undefined;
}

export function movedJson(value: unknown, from: Froms, to: string, fromSep: string = sep): unknown {
  return rewriteJsonPaths(value, (path) => movedPath(path, from, to, fromSep));
}

export function rewriteJsonPaths(
  value: unknown,
  relocate: (path: string) => string | undefined,
): unknown {
  if (typeof value === "string") return relocate(value) ?? value;
  if (Array.isArray(value)) return value.map((item) => rewriteJsonPaths(item, relocate));
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, rewriteJsonPaths(item, relocate)]),
    );
  return value;
}

/** Use the most specific original root, so a project enclosing the data folder cannot take its paths. */
export function arrivedPath(
  value: string,
  projectPaths: ReadonlyMap<string, string>,
  froms: Froms,
  to: string,
  fromSep: string,
): string | undefined {
  for (let end = value.length; end > 0; end = value.lastIndexOf(fromSep, end - 1)) {
    const root = value.slice(0, end);
    const clone = projectPaths.get(root);
    const data = froms.includes(root) ? to : undefined;
    // If a repository is the data folder itself, its exact project path still names its clone.
    const landing = end === value.length ? (clone ?? data) : (data ?? clone);
    if (landing !== undefined) return landing + value.slice(end).split(fromSep).join(sep);
  }
  return undefined;
}

/**
 * The data folder a record from another kind of computer names, read from its
 * personal workspace, which always lies at `<data folder>/fleet/personal`
 * (`paths.ts`); null when the record names a path in this computer's own form.
 */
export function foreignDataFolder(personalPath: string, hereSep: string = sep): string | null {
  const rules = pathRulesOf(personalPath);
  if (rules.sep === hereSep) return null;
  const tail = `${rules.sep}fleet${rules.sep}${PERSONAL_WORKSPACE_NAME}`;
  if (!personalPath.endsWith(tail) || personalPath.length === tail.length) return null;
  return personalPath.slice(0, -tail.length);
}
