/**
 * Puts the Docker Hub images the worker environments' checks start from on a CI runner before the checks start, so an
 * answer Docker Hub fails to give part way fails none of them (docs/worker-environments.md, "The checks' images"):
 *
 *   node scripts/environment-images.ts keep <folder>
 *   node scripts/environment-images.ts load <folder> <docker, podman or a driver's images folder>
 *   node scripts/environment-images.ts pull <docker, podman or a driver's images folder> <image>
 *
 * `keep` downloads the pinned images into a folder the Actions cache holds, `load` takes them from there under the names
 * the kit asks for (.github/actions/environment-images), and `pull` gets an image no cache holds.
 */
import { execFile } from "node:child_process";
import { cp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { promisify } from "node:util";
import { Images } from "../worker-environments/drivers/windows/registry.ts";
import { OUTER } from "../worker-environments/drivers/windows/wsl.ts";
import { IMAGE, OWN_USER_IMAGE } from "../worker-environments/kit/images.ts";

const run = promisify(execFile);

const KIT_IMAGES = [IMAGE, OWN_USER_IMAGE];
/** The WSL driver asks for one more with each environment it makes. */
const KEPT_IMAGES = [...KIT_IMAGES, OUTER];
/** Every runner that starts an environment is an x64 one. */
const ARCH = "amd64";
const isEngine = (into: string) => into === "docker" || into === "podman";

/**
 * The image's name on Docker Hub, then on a registry that serves the same one: Amazon's copy of Docker's official
 * images, or Google's cache of Docker Hub for the rest.
 */
function sources(image: string): string[] {
  const path = image.replace(/^docker\.io\//, "");
  const other = path.startsWith("library/") ? "public.ecr.aws/docker" : "mirror.gcr.io";
  return [image, `${other}/${path}`];
}

/** Long enough for an outage of minutes, within every job's own limit; a download that stalls ends at `each`. */
const PATIENCE = { all: 10 * 60_000, each: 3 * 60_000, pause: 30_000 };

/** Asks each source in turn, and all of them again until the time is up. */
async function fromAny(names: string[], take: (name: string) => Promise<unknown>, patience = PATIENCE) {
  const end = Date.now() + patience.all;
  for (;;) {
    for (const name of names) {
      const stalled = new AbortController();
      try {
        const late = sleep(patience.each, undefined, { signal: stalled.signal }).then(() => {
          throw new Error(`no end after ${patience.each / 1000} s`);
        });
        await Promise.race([take(name), late]);
        console.log(`${name}: here`);
        return;
      } catch (error) {
        console.log(`::warning title=An image's registry did not serve it::${name}: ${(error as Error).message}`);
      } finally {
        stalled.abort();
      }
    }
    const left = end - Date.now();
    if (left <= 0) throw new Error(`no registry served ${names[0]} for ${patience.all / 1000} s`);
    await sleep(Math.min(left, patience.pause));
  }
}

/** The pinned images as the files `Images` keeps, each checked against its digest. */
export async function keep(folder: string, patience = PATIENCE): Promise<void> {
  for (const image of KEPT_IMAGES) {
    // A reader of its own for each try, which waits for no download that stalled in the one before.
    await fromAny(sources(image), (name) => new Images(folder).get(name, ARCH), patience);
  }
  for (const name of await readdir(folder)) {
    if (name.startsWith("draft-")) await rm(join(folder, name), { force: true });
  }
}

/** An index or a manifest need not name its own type, and an engine asks for it. */
function typeOf(described: Buffer): string {
  const { mediaType, manifests } = JSON.parse(described.toString());
  return mediaType ?? `application/vnd.oci.image.${manifests ? "index" : "manifest"}.v1+json`;
}

/** Serves what `keep` wrote as a registry does, by digest alone, whatever the repository. */
export function registryOf(folder: string): Server {
  return createServer(async (request, response) => {
    const { pathname } = new URL(request.url ?? "/", "http://runner");
    if (pathname === "/v2/") return response.end();
    const [, kind, algorithm, hash] =
      /^\/v2\/.+\/(manifests|blobs)\/(sha256):([0-9a-f]{64})$/.exec(pathname) ?? [];
    const file = `${kind === "manifests" ? "manifest-" : ""}${algorithm}-${hash}`;
    const body = hash && (await readFile(join(folder, file)).catch(() => undefined));
    if (!body) return response.writeHead(404).end();
    response.writeHead(200, {
      "content-type": kind === "manifests" ? typeOf(body) : "application/octet-stream",
      "content-length": body.length,
      "docker-content-digest": `${algorithm}:${hash}`,
    });
    response.end(request.method === "HEAD" ? undefined : body);
  });
}

const DOCKER_SETTINGS = "/etc/docker/daemon.json";

/**
 * Gives the running Docker these mirrors, beside the settings it has. An empty list is written too: a reload whose
 * settings leave mirrors out keeps the last ones.
 */
async function setMirrors(settings: object, mirrors: string[]): Promise<void> {
  const writing = run("sudo", ["tee", DOCKER_SETTINGS]);
  writing.child.stdin?.end(JSON.stringify({ ...settings, "registry-mirrors": mirrors }));
  await writing;
  await run("sudo", ["systemctl", "reload", "docker"]);
  // The reload answers before Docker has read the file.
  for (let tries = 0; tries < 60; tries += 1) {
    const { stdout } = await run("docker", ["info", "--format", "{{json .RegistryConfig.Mirrors}}"]);
    const now = ((JSON.parse(stdout) ?? []) as string[]).map((mirror) => mirror.replace(/\/$/, ""));
    if (now.join() === mirrors.map((mirror) => mirror.replace(/\/$/, "")).join()) return;
    await sleep(500);
  }
  throw new Error(`Docker did not take its mirrors: ${mirrors.join() || "none"}`);
}

/**
 * Has the engine pull each image by the name the kit gives it, from `folder` in Docker Hub's place. Only a pull keeps
 * an image's digest: `docker load` forgets it, and the kit's own create would then ask Docker Hub again.
 */
async function pullFrom(folder: string, engine: string): Promise<void> {
  const registry = registryOf(folder);
  await new Promise<void>((resolve) => registry.listen(0, "127.0.0.1", resolve));
  const address = `127.0.0.1:${(registry.address() as AddressInfo).port}`;
  const pull = async (env?: NodeJS.ProcessEnv) => {
    for (const image of KIT_IMAGES) {
      await run(engine, ["pull", image], { env: { ...process.env, ...env } });
      console.log(`${image}: in ${engine}`);
    }
  };
  try {
    if (engine === "podman") {
      const settings = join(process.env.RUNNER_TEMP ?? tmpdir(), "environment-images-registries.conf");
      await writeFile(
        settings,
        `[[registry]]\nlocation = "docker.io"\n[[registry.mirror]]\nlocation = "${address}"\ninsecure = true\n`,
      );
      await pull({ CONTAINERS_REGISTRIES_CONF: settings });
      return;
    }
    const settings = JSON.parse(await readFile(DOCKER_SETTINGS, "utf8").catch(() => "{}"));
    await setMirrors(settings, [`http://${address}`]);
    await pull();
    await setMirrors(settings, settings["registry-mirrors"] ?? []);
  } finally {
    registry.closeAllConnections();
    registry.close();
  }
}

async function load(folder: string, into: string): Promise<void> {
  if (isEngine(into)) await pullFrom(folder, into);
  else await cp(folder, into, { recursive: true });
}

async function pull(into: string, image: string): Promise<void> {
  if (isEngine(into)) {
    await fromAny(sources(image), async (name) => {
      await run(into, ["pull", "--quiet", name]);
      if (name !== image) await run(into, ["tag", name, image]);
    });
    return;
  }
  // Docker Hub alone: here the driver's own client reads it, and a fault in how it does must show.
  await fromAny([image], (name) => new Images(into).get(name, ARCH));
}

if (import.meta.main) {
  const [command, first = "", second = ""] = process.argv.slice(2);
  if (command === "keep" && first) await keep(first);
  else if (command === "load" && first && second) await load(first, second);
  else if (command === "pull" && first && second) await pull(first, second);
  else throw new Error("usage: environment-images.ts keep FOLDER | load FOLDER INTO | pull INTO IMAGE");
  // A download that stalled would hold the process open.
  process.exit();
}
