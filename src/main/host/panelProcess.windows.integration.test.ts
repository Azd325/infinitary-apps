import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { _electron, type ElectronApplication } from "@playwright/test";
import electronPath from "electron";
import { build } from "vite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { scratchDir } from "../../../tests/helpers/scratchDirs";

/**
 * What ended a panel's process, as the app reads it on Windows, which has no
 * signals: a process ended from outside leaves only a code, one its own code
 * may exit with too (docs/personal-panels.md, "What ended it"). The product's
 * spawner and panel process run in a real Electron here;
 * `tests/e2e/panel-log.spec.ts` checks the same in the app on Linux and the Mac.
 */
vi.setConfig({ testTimeout: 30_000, hookTimeout: 60_000 });

describe.runIf(process.platform === "win32")("what ended a panel's process on Windows", () => {
  let app: ElectronApplication | undefined;
  let dir = "";

  beforeAll(async () => {
    dir = scratchDir("panel-ends-");
    for (const [name, entry] of [
      ["main", "tests/fixtures/panel-ends/main.ts"],
      ["panelProcess", "src/core/panels/panelProcess.ts"],
    ] as const) {
      await build({
        configFile: false,
        logLevel: "error",
        resolve: { alias: { "@core": resolve("src/core"), "@shared": resolve("src/shared") } },
        ssr: { noExternal: true, external: ["electron"] },
        build: {
          ssr: resolve(entry),
          outDir: join(dir, "entries"),
          emptyOutDir: false,
          minify: false,
          rollupOptions: { output: { entryFileNames: `${name}.mjs` } },
        },
      });
    }
    app = await _electron.launch({
      executablePath: electronPath as unknown as string,
      args: [join(dir, "entries", "main.mjs"), `--user-data-dir=${join(dir, "data")}`],
      // Playwright deletes NODE_OPTIONS from the env it is given, which defaults to this worker's own.
      env: Object.fromEntries(
        Object.entries(process.env).filter(
          (entry): entry is [string, string] => entry[1] !== undefined,
        ),
      ),
    });
    await vi.waitFor(async () =>
      expect(await app?.evaluate(() => globalThis.panelEnds !== undefined)).toBe(true),
    );
  });
  afterAll(() => app?.close());

  const ends = (by: "its own code" | "outside", code: number) => {
    const entry = join(dir, `ends-${code}.mjs`);
    writeFileSync(entry, `export const actions = { end: () => process.exit(${code}) };`);
    return app?.evaluate((_electronModule, [url, how]) => globalThis.panelEnds?.(url, how), [
      pathToFileURL(entry).href,
      by,
    ] as const);
  };

  it("is its own code for each of its own exits, and not for one ended from outside", async () => {
    for (const code of [0, 1, 3, 15]) {
      expect(await ends("its own code", code)).toEqual({
        ownExit: true,
        signal: null,
        exitCode: code,
      });
    }
    expect(await ends("outside", 0)).toMatchObject({ ownExit: false, signal: null });
  });
});
