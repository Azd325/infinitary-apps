import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { leaveRunnerSession } from "./helpers/runnerSession";
import { scratchDir } from "./helpers/scratchDirs";

/**
 * On a computer whose own global git config signs every commit and tag, the
 * tests that make scratch repositories failed or stalled: a lightweight
 * `git tag` became an annotated one that asked for a message, and a signer
 * waiting for a passphrase held a test's git call, and the run, for good.
 * From a crewmate's shell, the app's own `git -c` settings also reached the
 * tests that read which credential helpers the app under test empties.
 */

const SETUP = "tests/helpers/vitestGlobalSetup.ts";

it("never lets a git a test starts read the global config in the person's home", () => {
  const home = scratchDir("infinitary-runner-git-home-");
  mkdirSync(join(home, ".config", "git"), { recursive: true });
  // A person's own config that signs everything. Its signer does not exist,
  // so a git that reads the config fails at once instead of waiting.
  writeFileSync(
    join(home, ".config", "git", "config"),
    `[commit]\n\tgpgsign = true\n[tag]\n\tgpgsign = true\n[gpg]\n\tprogram = ${join(home, "gpg")}\n`,
  );
  const project = join(home, "project");
  mkdirSync(project);
  const git = (...args: string[]) =>
    spawnSync("git", ["-c", "user.name=Test", "-c", "user.email=test@localhost", ...args], {
      cwd: project,
      encoding: "utf8",
      env: {
        ...process.env,
        HOME: home,
        XDG_CONFIG_HOME: join(home, ".config"),
        GIT_EDITOR: "false",
      },
    });

  expect(git("init", "-q").status).toBe(0);
  const commit = git("commit", "-q", "--allow-empty", "-m", "first");
  expect(commit.status, `${SETUP} let git read the home's config: ${commit.stderr}`).toBe(0);
  const tag = git("tag", "v1.0.0");
  expect(tag.status, `${SETUP} let git read the home's config: ${tag.stderr}`).toBe(0);
  expect(git("cat-file", "-t", "v1.0.0").stdout.trim()).toBe("commit");
});

it("leaves out the git -c settings of the session that started the run", () => {
  // What the app's hostEnv() hands every crewmate's shell (gitSignInEnv in src/core/hostEnv.ts).
  const env: NodeJS.ProcessEnv = {
    PATH: "/usr/bin:/bin",
    GIT_CONFIG_PARAMETERS:
      "'credential.https://github.com.helper=' 'credential.https://gitlab.com.helper=' 'credential.https://bitbucket.org.helper='",
  };

  leaveRunnerSession(env);

  expect(env).toEqual({ PATH: "/usr/bin:/bin" });
});
