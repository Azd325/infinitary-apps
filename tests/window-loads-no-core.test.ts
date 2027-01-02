import { builtinModules } from "node:module";
import { relative, resolve } from "node:path";
import { build, type Rollup } from "vite";
import { expect, test, vi } from "vitest";

/**
 * A window beside a run, or viewing another computer's first mate, loads none
 * of the core's start in its main process: the core's start alone loads it, by
 * dynamic import (src/main/coreCode.ts). This builds the main entry with the
 * app's own bundler and reads which modules the chunks a start loads before
 * any dynamic import hold.
 */

const repo = resolve(__dirname, "..");
// The whole main graph through one Rollup build, with every package outside:
// measured at 12.4 s on the Mac mini, budgeted at five times that, rounded up.
vi.setConfig({ testTimeout: 65_000 });

/**
 * The roots of the code only the core's start runs: its entry, the
 * composition root, the connection that serves devices, the task service and
 * the record. Each pulls in hundreds of modules, so any of them in the
 * window's static chunks means the core's start came back.
 */
const CORE_ROOTS = [
  "src/core/index.ts",
  "src/core/services.ts",
  "src/main/homeConnection.ts",
  "src/core/connection/connection.ts",
  "src/core/tasks/taskService.ts",
  "src/core/storage/db.ts",
];

const builtins = new Set([...builtinModules, ...builtinModules.map((name) => `node:${name}`)]);

async function mainChunks(): Promise<Rollup.OutputChunk[]> {
  const output = (await build({
    configFile: false,
    logLevel: "silent",
    root: repo,
    resolve: {
      alias: {
        "@core": resolve(repo, "src/core"),
        "@shared": resolve(repo, "src/shared"),
      },
    },
    define: {
      __FM_CONTRACT_REVISIONS__: "[]",
      __INF_CONTRACT_CHANGES__: "[]",
    },
    build: {
      write: false,
      minify: false,
      ssr: true,
      rollupOptions: {
        input: {
          start: resolve(repo, "src/main/start.ts"),
          index: resolve(repo, "src/main/index.ts"),
          app: resolve(repo, "src/main/app.ts"),
        },
        // Packages stay outside, as the app's own are: only the app's modules are read.
        external: (id) =>
          builtins.has(id) ||
          id === "electron" ||
          id.startsWith("virtual:") ||
          (/^[@\w]/.test(id) && !/^@(core|shared)\//.test(id)),
        output: { format: "es" },
      },
    },
  })) as Rollup.RollupOutput;
  return output.output.filter((item): item is Rollup.OutputChunk => item.type === "chunk");
}

let chunksOnce: ReturnType<typeof mainChunks> | undefined;
/** One build, which both tests read. */
const builtChunks = () => (chunksOnce ??= mainChunks());

/** Every package the chunks the given chunk loads before any dynamic import name, Node's own modules left out. */
function staticPackages(chunks: Rollup.OutputChunk[], entry: Rollup.OutputChunk): string[] {
  const byName = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
  const seen = new Set<string>();
  const packages = new Set<string>();
  const visit = (chunk: Rollup.OutputChunk) => {
    if (seen.has(chunk.fileName)) return;
    seen.add(chunk.fileName);
    for (const name of chunk.imports) {
      const next = byName.get(name);
      if (next) visit(next);
      else if (!builtins.has(name)) packages.add(name);
    }
  };
  visit(entry);
  return [...packages].sort();
}

/** Every module in the chunks the given chunks load before any dynamic import: themselves and their static imports, all the way down. */
function staticModules(
  chunks: Rollup.OutputChunk[],
  ...entries: Rollup.OutputChunk[]
): Set<string> {
  const byName = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
  const seen = new Set<string>();
  const modules = new Set<string>();
  const visit = (chunk: Rollup.OutputChunk) => {
    if (seen.has(chunk.fileName)) return;
    seen.add(chunk.fileName);
    for (const id of chunk.moduleIds) modules.add(relative(repo, id));
    for (const name of chunk.imports) {
      const next = byName.get(name);
      if (next) visit(next);
    }
  };
  for (const entry of entries) visit(entry);
  return modules;
}

test("the window's main process loads none of the core's start until the core starts", async () => {
  const chunks = await builtChunks();
  const facade = (path: string) =>
    chunks.find((chunk) => chunk.facadeModuleId === resolve(repo, path));
  // A start evaluates the main entry's static chunks, then src/main/app.ts's.
  const index = facade("src/main/index.ts");
  const app = facade("src/main/app.ts");
  expect(index, "src/main/index.ts is the main entry's chunk").toBeDefined();
  expect(app, "the main entry loads src/main/app.ts as a chunk of its own").toBeDefined();
  if (!index || !app) return;
  const loaded = staticModules(chunks, index, app);
  expect(loaded.has("src/main/shell.ts")).toBe(true);
  expect(CORE_ROOTS.filter((root) => loaded.has(root))).toEqual([]);

  // The core's start still reaches them, through the chunk it loads by dynamic import.
  // A module of re-exports alone is no chunk's facade: its chunk is the one holding it.
  const core = chunks.find((chunk) =>
    chunk.moduleIds.includes(resolve(repo, "src/main/coreCode.ts")),
  );
  expect(core, "src/main/coreCode.ts is a chunk loaded by dynamic import").toBeDefined();
  if (!core) return;
  expect(app.dynamicImports).toContain(core.fileName);
  const started = staticModules(chunks, core);
  expect(CORE_ROOTS.filter((root) => !started.has(root))).toEqual([]);
});

/**
 * Outside issue #3936: a copy opened while a Windows installer still writes it finds out from the
 * entry alone, and says so with words the app's one archive holds: a package kept beside that
 * archive, as koffi's native code is, may not be written yet.
 */
test("the entry reaches no package before it knows whether the app is still being installed", async () => {
  const chunks = await builtChunks();
  const holding = (path: string) =>
    chunks.find((chunk) => chunk.moduleIds.includes(resolve(repo, path)));
  const start = holding("src/main/start.ts");
  const notice = holding("src/main/installingNotice.ts");
  expect(start?.isEntry).toBe(true);
  if (!start || !notice) throw new Error("The entry or its notice is no chunk of the build.");
  expect(staticPackages(chunks, start)).toEqual([]);
  expect(staticModules(chunks, start).has("src/main/index.ts")).toBe(false);
  // zod is plain JavaScript, inside the archive.
  expect(staticPackages(chunks, notice)).toEqual(["zod"]);
});
