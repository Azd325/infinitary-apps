import { fontDeclarations, scriptOrder } from "@shared/fonts";

/**
 * Shared font faces and stacks for drawing Usage's Wrapped picture in both
 * the desktop Usage tab (`./UsageWrapped.tsx`) and the hidden phone-picture
 * window (`./wrappedPictureEntry.ts`), including per-language script faces
 * (`SCRIPT_FACES` in `src/shared/fonts.ts`) so CJK and Arabic pictures use
 * the exact same typeface everywhere.
 */

/** The faces the picture draws in, loaded before the first drawing so it never falls back mid-way. */
// i18n-exempt: font names, not words
export const WRAPPED_FACES = [
  '500 40px "Space Grotesk"',
  '600 40px "Space Grotesk"',
  '700 40px "Space Grotesk"',
  '500 40px "JetBrains Mono"',
  '700 40px "JetBrains Mono"',
] as const;

export function loadWrappedFaces(): Promise<unknown> {
  return Promise.all(WRAPPED_FACES.map((face) => document.fonts.load(face))).catch(() => undefined);
}

/**
 * Sets `lang` and the script font custom properties (`--font-script-ui` and
 * `--font-script-mono`) on `document.documentElement` for a hidden window
 * that does not load the shell's theme stylesheet.
 */
export function applyWrappedScriptFonts(
  language: string,
  computerLanguages: readonly string[] = [],
): void {
  const root = document.documentElement;
  root.lang = language;
  const decls = fontDeclarations({}, scriptOrder(language, computerLanguages));
  for (const name of ["--font-script-ui", "--font-script-mono"] as const) {
    const value = decls[name];
    if (value) root.style.setProperty(name, value);
    else root.style.removeProperty(name);
  }
}

export function wrappedFontStacks(): { ui: string; mono: string } {
  const style = getComputedStyle(document.documentElement);
  const script = (name: string) => style.getPropertyValue(name).trim();
  const ui = script("--font-script-ui");
  const mono = script("--font-script-mono");
  // i18n-exempt: font names, not words
  return {
    ui: `"Space Grotesk", ${ui ? `${ui}, ` : ""}system-ui, sans-serif`,
    mono: `"JetBrains Mono", ${mono ? `${mono}, ` : ""}ui-monospace, monospace`,
  };
}
