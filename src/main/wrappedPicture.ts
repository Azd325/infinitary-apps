import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { WRAPPED_FONT_CSS, WRAPPED_PICTURE_SCRIPT } from "virtual:inf-wrapped-picture-script";
import type { WrappedPictureDrawer, WrappedPictureInput } from "@core/host";
import { APP_FRAME_SCHEME } from "@shared/csp";
import * as m from "@shared/i18n/messages.generated";
import { type UsageWrappedPicture, usageWrappedPictureSchema } from "@shared/usageWrapped";
import { BrowserWindow, session as electronSession, type Session } from "electron";
import { frameFontFiles } from "./frames/fontFiles";
import { markHiddenProbeWindow } from "./mediaProbe";

/**
 * Draws Usage's 1080 x 1350 Wrapped PNG in a hidden, sandboxed window on
 * this computer (docs/usage.md, "Wrapped"), running the same `drawWrapped`
 * and bundled fonts the Usage tab uses so a paired phone gets the exact
 * pixels the computer would save. No preload, no network, one draw at a
 * time, and the window is destroyed as soon as the PNG is read.
 */

const PARTITION = "fm-wrapped-picture";
const HOST = "wrapped";
const DRAW_DEADLINE_MS = 15_000;
const FONT_URL = /url\(\s*['"]?\.\.\/assets\/fonts\/([A-Za-z0-9._-]+)['"]?\s*\)/g;

let activeToken: string | undefined;
let prepared: Session | undefined;

function wrappedSession(): Session {
  if (prepared) return prepared;
  const ses = electronSession.fromPartition(PARTITION, { cache: false });
  ses.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  ses.setPermissionCheckHandler(() => false);
  ses.setDevicePermissionHandler(() => false);
  ses.on("will-download", (event) => event.preventDefault());
  ses.webRequest.onBeforeRequest({ urls: ["<all_urls>"] }, (details, callback) => {
    callback({ cancel: !details.url.startsWith(`${APP_FRAME_SCHEME}://${HOST}/`) });
  });
  ses.protocol.handle(APP_FRAME_SCHEME, async (request) => {
    const url = new URL(request.url);
    const token = activeToken;
    if (url.host !== HOST || !token || request.method !== "GET") {
      return new Response(null, { status: 404 });
    }
    const base = `${APP_FRAME_SCHEME}://${HOST}/${token}`;
    if (url.pathname === `/${token}/page`) {
      const fonts = WRAPPED_FONT_CSS.replaceAll(
        FONT_URL,
        (_match: string, file: string) => `url("${base}/font/${file}")`,
      );
      // i18n-exempt: internal hidden page HTML
      const html = `<!doctype html><meta charset=utf-8><style>${fonts}</style><script src="${base}/draw.js"></script>`;
      return new Response(html, {
        headers: {
          // i18n-exempt: HTTP Content-Type header
          "content-type": "text/html; charset=utf-8",
          // i18n-exempt: HTTP Content-Security-Policy header
          "content-security-policy": `default-src 'none'; style-src 'unsafe-inline'; font-src ${APP_FRAME_SCHEME}://${HOST}; script-src ${APP_FRAME_SCHEME}://${HOST}; img-src data:`,
          "x-content-type-options": "nosniff",
        },
      });
    }
    if (url.pathname === `/${token}/draw.js`) {
      return new Response(WRAPPED_PICTURE_SCRIPT, {
        headers: {
          // i18n-exempt: HTTP Content-Type header
          "content-type": "text/javascript; charset=utf-8",
          "x-content-type-options": "nosniff",
        },
      });
    }
    const fontPrefix = `/${token}/font/`;
    if (url.pathname.startsWith(fontPrefix)) {
      const file = url.pathname.slice(fontPrefix.length);
      const path = frameFontFiles[file];
      if (!path) return new Response(null, { status: 404 });
      const bytes = await readFile(path);
      return new Response(new Uint8Array(bytes), {
        headers: {
          "content-type": "font/woff2",
          "x-content-type-options": "nosniff",
        },
      });
    }
    return new Response(null, { status: 404 });
  });
  prepared = ses;
  return ses;
}

async function drawOnce(input: WrappedPictureInput): Promise<UsageWrappedPicture> {
  const token = randomUUID();
  activeToken = token;
  const ses = wrappedSession();
  const win = new BrowserWindow({
    show: false,
    width: 64,
    height: 64,
    frame: false,
    focusable: false,
    skipTaskbar: true,
    paintWhenInitiallyHidden: true,
    webPreferences: {
      session: ses,
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInSubFrames: false,
      nodeIntegrationInWorker: false,
      sandbox: true,
      webSecurity: true,
      webviewTag: false,
      backgroundThrottling: false,
      spellcheck: false,
    },
  });
  markHiddenProbeWindow(win);
  win.webContents.setAudioMuted(true);
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const deadline = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(
        () => reject(new Error(m.settingsUsageWrappedPhoneUnavailable())),
        DRAW_DEADLINE_MS,
      );
    });
    const run = (async () => {
      await win.loadURL(`${APP_FRAME_SCHEME}://${HOST}/${token}/page`);
      const raw = await win.webContents.executeJavaScript(
        `InfWrappedPicture.drawWrappedPicture(${JSON.stringify(input)})`,
      );
      return usageWrappedPictureSchema.parse(raw);
    })();
    run.catch(() => undefined);
    return await Promise.race([run, deadline]);
  } finally {
    clearTimeout(timer);
    if (activeToken === token) activeToken = undefined;
    if (!win.isDestroyed()) win.destroy();
  }
}

let queue: Promise<unknown> = Promise.resolve();

export function createWrappedPictureDrawer(): WrappedPictureDrawer {
  return (input) => {
    const run = queue.then(() => drawOnce(input));
    queue = run.catch(() => undefined);
    return run;
  };
}
