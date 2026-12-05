import { readFile } from "node:fs/promises";
import { WRAPPED_FONT_CSS, WRAPPED_PICTURE_SCRIPT } from "virtual:inf-wrapped-picture-script";
import type { WrappedPictureDrawer, WrappedPictureInput } from "@core/host";
import * as m from "@shared/i18n/messages.generated";
import { type UsageWrappedPicture, usageWrappedPictureSchema } from "@shared/usageWrapped";
import { app } from "electron";
import { frameFontFiles } from "./frames/fontFiles";
import { runInHiddenWindow } from "./mediaProbe";

/**
 * Draws Usage's 1080 x 1350 Wrapped PNG in the hardened hidden window
 * (`./mediaProbe`, docs/usage.md, "Wrapped"), running the same `drawWrapped`
 * and bundled fonts the Usage tab uses so a paired phone gets the exact
 * pixels the computer would save.
 */

const DRAW_DEADLINE_MS = 15_000;
const FONT_URL = /url\(\s*['"]?\.\.\/assets\/fonts\/([A-Za-z0-9._-]+)['"]?\s*\)/g;

async function drawAsset(path: string): Promise<Response | null> {
  if (path === "draw.js") {
    return new Response(WRAPPED_PICTURE_SCRIPT, {
      headers: {
        // i18n-exempt: HTTP Content-Type header
        "content-type": "text/javascript; charset=utf-8",
        "x-content-type-options": "nosniff",
      },
    });
  }
  const fontPrefix = "font/";
  if (path.startsWith(fontPrefix)) {
    const file = path.slice(fontPrefix.length);
    const fontPath = frameFontFiles[file];
    if (!fontPath) return null;
    const bytes = await readFile(fontPath);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "content-type": "font/woff2",
        "x-content-type-options": "nosniff",
      },
    });
  }
  return null;
}

async function drawOnce(input: WrappedPictureInput): Promise<UsageWrappedPicture> {
  const payload = {
    ...input,
    computerLanguages: app.getPreferredSystemLanguages(),
  };
  const { answer } = await runInHiddenWindow<{ ok: true; picture: UsageWrappedPicture }>({
    page: {
      html: (base) => {
        const fonts = WRAPPED_FONT_CSS.replaceAll(
          FONT_URL,
          (_match: string, file: string) => `url("${base}/font/${file}")`,
        );
        // i18n-exempt: internal hidden page HTML
        return `<!doctype html><meta charset=utf-8><style>${fonts}</style><script src="${base}/draw.js"></script>`;
      },
      csp: (origin) =>
        // i18n-exempt: HTTP Content-Security-Policy header
        `default-src 'none'; style-src 'unsafe-inline'; font-src ${origin}; script-src ${origin}; img-src data:`,
    },
    asset: (path) => drawAsset(path),
    script: () =>
      `(async () => ({ ok: true, picture: await InfWrappedPicture.drawWrappedPicture(${JSON.stringify(payload)}) }))()`,
    // i18n-exempt: internal hidden-window timeout label; caller throws the catalog error below
    late: "the Wrapped picture did not draw",
    deadlineMs: DRAW_DEADLINE_MS,
  });
  if (!answer.ok) {
    console.warn(`[wrapped picture] draw failed: ${answer.reason}`);
    throw new Error(m.settingsUsageWrappedPhoneUnavailable());
  }
  return usageWrappedPictureSchema.parse(answer.picture);
}

export function createWrappedPictureDrawer(): WrappedPictureDrawer {
  return (input) => drawOnce(input);
}
