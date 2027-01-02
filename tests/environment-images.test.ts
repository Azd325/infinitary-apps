import { readdirSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { keep, registryOf } from "../scripts/environment-images";
import { Images } from "../worker-environments/drivers/windows/registry";
import { scratchDir } from "./helpers/scratchDirs";

// A batch's kit on Podman failed because Docker Hub answered one check's create with 502 Bad Gateway. The kit's images
// now reach the runner before its checks (docs/worker-environments.md, "The checks' images").

const made = await vi.hoisted(async () => {
  const { createHash } = await import("node:crypto");
  const files = new Map<string, string>();
  const put = (content: unknown) => {
    const text = typeof content === "string" ? content : JSON.stringify(content);
    const digest = `sha256:${createHash("sha256").update(text).digest("hex")}`;
    files.set(digest, text);
    return { digest, size: text.length };
  };
  /** An image as a registry holds it: an index, one system's manifest, its settings and a layer, each by its digest. */
  const image = (name: string, user: string) => {
    const layer = {
      ...put(`${user}'s files`),
      mediaType: "application/vnd.oci.image.layer.v1.tar",
    };
    const config = put({ os: "linux", architecture: "amd64", config: { User: user, Env: [] } });
    const mediaType = "application/vnd.oci.image.manifest.v1+json";
    const manifest = put({ mediaType, config: { ...config, mediaType: "" }, layers: [layer] });
    const platform = { os: "linux", architecture: "amd64" };
    // An index need not name its own type, and this one does not.
    return `docker.io/${name}@${put({ manifests: [{ ...manifest, mediaType, platform }] }).digest}`;
  };
  return {
    files,
    image: image("alpine/git", "git"),
    ownUser: image("library/memcached", "memcache"),
    outer: image("library/debian", "debian"),
  };
});

vi.mock("../worker-environments/kit/images.ts", () => ({
  IMAGE: made.image,
  OWN_USER_IMAGE: made.ownUser,
}));
vi.mock("../worker-environments/drivers/windows/wsl.ts", () => ({ OUTER: made.outer }));

beforeEach(() => {
  // GitHub reads a printed warning line as the job's own.
  vi.spyOn(console, "log").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("keeps the kit's images from another registry while Docker Hub fails, and serves an engine the same ones", async () => {
  const folder = scratchDir("infinitary-environment-images-");
  const asked: string[] = [];
  const direct = fetch;
  vi.stubGlobal("fetch", async (url: string) => {
    const { host, pathname } = new URL(url);
    asked.push(host);
    if (host === "registry-1.docker.io") return new Response("", { status: 502 });
    const text = made.files.get(pathname.slice(pathname.lastIndexOf("/") + 1));
    const type = text?.includes('"manifests"') ? "index" : "manifest";
    return new Response(text, {
      status: text === undefined ? 404 : 200,
      headers: { "content-type": `application/vnd.oci.image.${type}.v1+json` },
    });
  });
  await keep(folder, { all: 0, each: 4000, pause: 0 });
  expect([...new Set(asked)]).toEqual(["registry-1.docker.io", "mirror.gcr.io", "public.ecr.aws"]);

  vi.stubGlobal("fetch", direct);
  const registry = registryOf(folder);
  await new Promise<void>((resolve) => registry.listen(0, "127.0.0.1", resolve));
  try {
    const address = `127.0.0.1:${(registry.address() as AddressInfo).port}`;
    const engine = new Images(join(folder, "engine"));
    const pulled = (image: string) => engine.get(image.replace("docker.io", address), "amd64");
    expect((await pulled(made.image)).settings.user).toBe("git");
    expect((await pulled(made.ownUser)).settings.user).toBe("memcache");
    expect((await pulled(made.outer)).settings.user).toBe("debian");
    expect(readdirSync(join(folder, "engine")).sort()).toEqual(
      readdirSync(folder)
        .filter((name) => name !== "engine")
        .sort(),
    );
    const nobodys = made.image.replace(/@.*/, `@sha256:${"0".repeat(64)}`);
    await expect(pulled(nobodys)).rejects.toThrow("has no such image");
  } finally {
    registry.closeAllConnections();
    registry.close();
  }
});
