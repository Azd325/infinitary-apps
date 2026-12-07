// THROWAWAY DIAGNOSTIC - never committed.
import type { ElectronApplication, FrameLocator, Page } from "@playwright/test";

export async function diagStart(
  app: ElectronApplication,
  page: Page,
  panel: FrameLocator,
  card: FrameLocator,
): Promise<void> {
  await app.evaluate(({ BrowserWindow, ipcMain }) => {
    const g = globalThis as unknown as { __diag: unknown[]; __diagTimer?: NodeJS.Timeout };
    g.__diag = [];
    const win =
      BrowserWindow.getAllWindows().find((w) => w.webContents.getURL().startsWith("file:")) ??
      BrowserWindow.getAllWindows()[0];
    const wc = win!.webContents;
    let last: string | undefined;
    const read = () => {
      const f = wc.focusedFrame;
      if (!f) return "none";
      if (f === wc.mainFrame) return "main";
      let top = f;
      while (top.parent && top.parent !== wc.mainFrame) top = top.parent;
      return `${top.name || "(unnamed)"}${top === f ? "" : " (nested)"}`;
    };
    if (g.__diagTimer) clearInterval(g.__diagTimer);
    g.__diagTimer = setInterval(() => {
      const now = read();
      if (now !== last) {
        g.__diag.push({ t: Date.now(), where: "main-process", focusedFrame: now });
        last = now;
      }
    }, 1);
    const handlers = (ipcMain as unknown as { _invokeHandlers: Map<string, Function> })
      ._invokeHandlers;
    const original = handlers.get("inf:frames:focused") as
      | ((...args: unknown[]) => unknown)
      | undefined;
    const marker = original as unknown as { __diagWrapped?: boolean };
    if (original && !marker.__diagWrapped) {
      const wrapped = async (...args: unknown[]) => {
        const answer = await original(...args);
        g.__diag.push({ t: Date.now(), where: "main-process", ipcFocused: answer, now: read() });
        return answer;
      };
      (wrapped as unknown as { __diagWrapped: boolean }).__diagWrapped = true;
      handlers.set("inf:frames:focused", wrapped);
    }
  });
  const installer = (_body: Element, label: string) => {
    const w = window as unknown as { __diag: unknown[]; __diagOn?: boolean };
    w.__diag = [];
    if (w.__diagOn) return;
    w.__diagOn = true;
    const push = (e: Record<string, unknown>) => w.__diag.push({ t: Date.now(), where: label, ...e });
    const name = (el: Element | null) => {
      if (!el) return "null";
      if (el instanceof HTMLIFrameElement)
        return `iframe:${el.closest("[data-panel-card-page]") ? "card" : el.closest("[data-side-panel]") ? "panel" : "other"}:${el.name}`;
      const stop = el.getAttribute("data-batches-stop");
      return `${el.tagName.toLowerCase()}${stop ? `[${stop}]` : ""}${el.id ? `#${el.id}` : ""}`;
    };
    for (const type of ["focus", "blur"])
      window.addEventListener(type, () =>
        push({ ev: `window-${type}`, active: name(document.activeElement), has: document.hasFocus() }),
      );
    for (const type of ["focusin", "focusout"])
      document.addEventListener(
        type,
        (e) => push({ ev: type, target: name(e.target as Element), active: name(document.activeElement) }),
        true,
      );
    for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "click"])
      window.addEventListener(
        type,
        (e) =>
          push({
            ev: type,
            target: name(e.target as Element),
            trusted: e.isTrusted,
            active: name(document.activeElement),
            has: document.hasFocus(),
            ua: navigator.userActivation?.isActive,
          }),
        true,
      );
    let moves = 0;
    window.addEventListener(
      "pointermove",
      (e) => {
        if (moves++ < 5) push({ ev: "pointermove", target: name(e.target as Element), x: e.clientX, y: e.clientY });
      },
      true,
    );
    window.addEventListener("message", (e) => {
      const d = e.data as { type?: unknown; id?: unknown; fm?: unknown } | null;
      let src = "?";
      for (const f of document.querySelectorAll("iframe"))
        if (f.contentWindow === e.source) src = name(f);
      if (e.source === window.parent && window.parent !== window) src = "parent";
      const summary = typeof d === "object" && d ? JSON.stringify(d).slice(0, 160) : String(d).slice(0, 80);
      push({ ev: "message", src, data: summary, active: name(document.activeElement) });
    });
    let lastActive = "";
    let lastHas: boolean | null = null;
    const loop = () => {
      const a = name(document.activeElement);
      const h = document.hasFocus();
      if (a !== lastActive || h !== lastHas) {
        push({ ev: "raf-state", active: a, has: h });
        lastActive = a;
        lastHas = h;
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  };
  await page.locator("body").evaluate(installer, "page");
  await panel.locator("body").evaluate(installer, "panel");
  await card.locator("body").evaluate(installer, "card");
}

export async function diagDump(
  app: ElectronApplication,
  page: Page,
  panel: FrameLocator,
  card: FrameLocator,
): Promise<string> {
  const all: Array<Record<string, unknown>> = [];
  all.push(...((await app.evaluate(() => (globalThis as unknown as { __diag: unknown[] }).__diag)) as Array<Record<string, unknown>>));
  const read = () => (window as unknown as { __diag: unknown[] }).__diag;
  all.push(...((await page.evaluate(read)) as Array<Record<string, unknown>>));
  all.push(...((await panel.locator("body").evaluate(read)) as Array<Record<string, unknown>>));
  all.push(...((await card.locator("body").evaluate(read)) as Array<Record<string, unknown>>));
  all.sort((a, b) => (a.t as number) - (b.t as number));
  const t0 = (all[0]?.t as number) ?? 0;
  return all
    .map((e) => {
      const { t, where, ...rest } = e;
      return `${String((t as number) - t0).padStart(5)} ${String(where).padEnd(12)} ${JSON.stringify(rest)}`;
    })
    .join("\n");
}
