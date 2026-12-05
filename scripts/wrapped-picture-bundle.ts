import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { build, type Plugin } from "vite";

/**
 * Bundles the browser-side Wrapped picture drawer (`wrappedPictureEntry.ts`)
 * and the design system's `@font-face` rules into the virtual module
 * `virtual:inf-wrapped-picture-script` during the main build, so the computer
 * can draw a 1080 x 1350 Wrapped PNG in a hidden sandboxed window for a
 * paired phone without a second copy of the drawing code.
 */

export const WRAPPED_PICTURE_VIRTUAL_ID = "virtual:inf-wrapped-picture-script";
const RESOLVED_VIRTUAL_ID = `\0${WRAPPED_PICTURE_VIRTUAL_ID}`;

export function wrappedPictureBundlePlugin(root: string): Plugin {
  let script = "";
  let fontsCss = "";
  return {
    name: "inf-wrapped-picture-bundle",
    async buildStart() {
      const result = await build({
        configFile: false,
        root,
        logLevel: "error",
        resolve: { alias: { "@shared": resolve(root, "src/shared") } },
        build: {
          write: false,
          minify: true,
          target: "es2022",
          lib: {
            entry: resolve(root, "src/renderer/src/settings/wrappedPictureEntry.ts"),
            name: "InfWrappedPicture",
            formats: ["iife"],
          },
        },
      });
      const chunk = Array.isArray(result) ? result[0]?.output[0] : undefined;
      if (chunk?.type !== "chunk") throw new Error("The Wrapped picture bundle produced no script");
      script = chunk.code;
      fontsCss = readFileSync(resolve(root, "src/renderer/src/design/tokens/fonts.css"), "utf8");
    },
    resolveId(id) {
      if (id === WRAPPED_PICTURE_VIRTUAL_ID) return RESOLVED_VIRTUAL_ID;
      return undefined;
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_ID) return undefined;
      return [
        `export const WRAPPED_PICTURE_SCRIPT = ${JSON.stringify(script)};`,
        `export const WRAPPED_FONT_CSS = ${JSON.stringify(fontsCss)};`,
      ].join("\n");
    },
  };
}
