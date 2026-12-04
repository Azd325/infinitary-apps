import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:https";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { HERE } from "@shared/deviceNames";
import { forgeSignInCardId } from "@shared/forges";
import { AUTOMATIC_COMPUTER } from "@shared/placement";
import type { ResourceObservation } from "@shared/resources";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { fakeCrewmate, intentOf, setup } from "../../../tests/helpers/crewHarness";
import {
  orderPolicyOnlyRoute,
  preparePolicyOnlyRoute,
} from "../../../tests/helpers/policyOnlyRouting";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { captureLoginPath, configureGitSignIn } from "../hostEnv";
import { AutomaticPlacement } from "../placed/automaticPlacement";
import { ComputerResourceFeed } from "../placed/computerResourceFeed";
import { ComputerResources } from "../placed/computerResources";
import type { WorkDevices } from "../placed/workDevices";
import { thisDeviceSystem } from "../platform";
import type { RoutePreview, Router } from "../routing/router";

vi.setConfig({ testTimeout: 30_000 });

/**
 * INF-9012, from a user's report: on a fresh install with no GitHub sign-in,
 * a task for a private GitHub project on Automatic, a new project's default,
 * waited with "Waiting for a computer that can take this task. This
 * computer: project access could not be checked." and no card, until the
 * first mate was asked. Automatic reads project access with `git ls-remote`,
 * which GitHub refuses for want of a sign-in, and read that refusal as
 * unknown; only a start's own fetch, which Automatic never reached, held the
 * task on the sign-in and raised its card.
 *
 * Real git asks a local HTTPS host that refuses an anonymous read the way
 * GitHub does, a 401 with a Basic challenge, through the app's own helper
 * with no sign-in on file. The host is 127.0.0.1, known as a GitHub server
 * on the person's own network, standing where github.com stands.
 */

const ASKPASS = join(__dirname, "../../../resources/git-askpass");
const HOST = "127.0.0.1";

let tls: { key: string; cert: string };
let server: Server | undefined;

beforeAll(async () => {
  const dir = scratchDir("infinitary-signin-wait-tls-");
  execFileSync(
    "openssl",
    [
      "req",
      "-x509",
      "-newkey",
      "rsa:2048",
      "-nodes",
      "-keyout",
      join(dir, "key.pem"),
      "-out",
      join(dir, "cert.pem"),
      "-days",
      "1",
      "-subj",
      `/CN=${HOST}`,
    ],
    { stdio: "ignore" },
  );
  tls = {
    key: readFileSync(join(dir, "key.pem"), "utf8"),
    cert: readFileSync(join(dir, "cert.pem"), "utf8"),
  };
  // The app asks the login shell once at startup, never during a start.
  await captureLoginPath();
});

afterEach(async () => {
  configureGitSignIn(undefined);
  vi.unstubAllEnvs();
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()));
  server = undefined;
});

/** A GitHub server that asks every reader to sign in, as GitHub asks of a private repository. */
async function signInHost(): Promise<number> {
  server = createServer(tls, (_req, res) => {
    res.writeHead(401, { "WWW-Authenticate": 'Basic realm="GitHub"' });
    res.end();
  });
  const listening = server;
  await new Promise<void>((resolve) => listening.listen(0, HOST, () => resolve()));
  return (listening.address() as AddressInfo).port;
}

function reading(sequence: number): ResourceObservation {
  return {
    epoch: "4f0c2a8e-6b1d-4c3e-9a57-2d8f1e0b7c64",
    sequence,
    status: "sampled",
    sampleMs: 250,
    cpu: { logicalCpus: 10, idleFraction: 0.77 },
    memory: {
      totalBytes: 24 * 1024 ** 3,
      freeBytes: 8 * 1024 ** 3,
      purgeableBytes: 0,
      fileBackedBytes: 0,
    },
  };
}

const opus: RoutePreview = {
  result: {
    choice: { provider: "anthropic-claude", id: "claude-opus-5-5" },
    bucket: "high",
    rule: "R1a",
  },
  reasons: [],
  preferenceRank: 0,
  requiresReasoningWait: false,
};

function ledgerDir(origin: string): string {
  const dir = scratchDir("infinitary-signin-wait-ledger-");
  const git = (...args: string[]) =>
    execFileSync("git", ["-C", dir, ...args], {
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: "Lab",
        GIT_AUTHOR_EMAIL: "lab@localhost",
        GIT_COMMITTER_NAME: "Lab",
        GIT_COMMITTER_EMAIL: "lab@localhost",
      },
    });
  git("init", "--initial-branch=main");
  git("commit", "--allow-empty", "-m", "start");
  git("remote", "add", "origin", origin);
  return dir;
}

describe("an Automatic task for a project whose host asks for a sign-in this computer lacks", () => {
  it("waits on that sign-in and raises its card at once", async () => {
    const port = await signInHost();
    const origin = `https://${HOST}:${port}/acme/ledger.git`;
    const home = scratchDir("infinitary-signin-wait-home-");
    // git reads none of this computer's own settings, and trusts the stand-in host's certificate.
    vi.stubEnv("HOME", home);
    vi.stubEnv("GIT_CONFIG_GLOBAL", "/dev/null");
    vi.stubEnv("GIT_CONFIG_NOSYSTEM", "1");
    vi.stubEnv("GIT_SSL_NO_VERIFY", "1");
    // A fresh install: the app's helper, and no sign-in on file for the host.
    configureGitSignIn({
      askpass: ASKPASS,
      signInDir: scratchDir("infinitary-signin-wait-forges-"),
      hosts: () => [`${HOST}:${port}`],
    });
    let placement: AutomaticPlacement | undefined;
    const ctx = setup(fakeCrewmate(), {
      realWorkspace: true,
      automatic: {
        choose: (...args: Parameters<AutomaticPlacement["choose"]>) =>
          (placement as AutomaticPlacement).choose(...args),
      },
    });
    const { supervisor, repos, tasks, cards } = ctx;
    const work = {
      onWorkDevice: () => () => {},
      inReach: () => false,
      version: () => undefined,
      ask: () => Promise.reject(new Error("No other computer is paired.")),
    } as unknown as WorkDevices;
    let sequence = 0;
    const resources = new ComputerResources({
      local: { read: async () => reading(++sequence) },
      work,
    });
    const feed = new ComputerResourceFeed({
      resources,
      computers: () => [{ computerId: null, label: HERE.This }],
      onComputers: () => () => {},
      onContact: () => () => {},
      emit: () => {},
    });
    placement = new AutomaticPlacement({
      tasks,
      resources: feed,
      work,
      devices: () => [],
      router: {
        prepare: preparePolicyOnlyRoute,
        inOrder: orderPolicyOnlyRoute,
        preview: () => opus,
        commit: (_taskId: string, preview: RoutePreview) => preview.result,
      } as unknown as Router,
      repo: (id) => repos.get(id),
      catalog: () => [],
      running: () => false,
      home: () => thisDeviceSystem(),
      forgeSignIns: () => [],
      knownForgeHosts: () => [{ host: HOST, kind: "github" }],
    });
    try {
      const { repo } = await repos.setup({
        kind: "adopt",
        path: ledgerDir(origin),
        name: "ledger",
      });
      expect(repos.get(repo.id)?.runsOn).toBe(AUTOMATIC_COMPUTER);
      const { taskId, started } = await supervisor.intake.commission({
        title: "Fix the ledger footer",
        intent: intentOf("fix the ledger footer"),
        repoId: repo.id,
      });
      await started;
      await vi.waitFor(() =>
        expect(tasks.get(taskId)?.gate).toMatchObject({
          kind: "captain",
          ref: `forge-sign-in:${HOST}`,
        }),
      );
      expect(tasks.get(taskId)?.status).toBe("open");
      await vi.waitFor(() =>
        expect(cards().map((card) => card.id)).toContain(forgeSignInCardId(HOST)),
      );
      // Held on the sign-in, the ready sweep no longer compares it again.
      expect(tasks.graph.listReady().map((ready) => ready.id)).not.toContain(taskId);
    } finally {
      placement.dispose();
      feed.dispose();
    }
  });
});
