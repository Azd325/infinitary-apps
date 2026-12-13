/**
 * The variables a test run inherits from the session that started it, and
 * that a run in CI never has. A Claude crewmate's shell hands every command
 * it runs `CLAUDECODE`, `AI_AGENT` and its own `CLAUDE_*` (its messaging
 * socket and token, its session id, effort, pid and entrypoint); a person's
 * shell may carry `ANTHROPIC_*` for their own client. Through `hostEnv()`
 * they would reach the e2e app and every boxed Claude client, ahead of the
 * SDK's own entrypoint and version (FI3-741). Every crewmate's shell also
 * carries its commit name in `GIT_AUTHOR_*` and `GIT_COMMITTER_*`
 * (`src/core/workspace/commitName.ts`), which git ranks above the names a
 * test's own commits pass or save, and the app's own `git -c` settings in
 * `GIT_CONFIG_PARAMETERS` (`gitSignInEnv` in `src/core/hostEnv.ts`), which
 * `hostEnv()` joins to the credential helpers the app under test empties, so
 * a test would read helpers its own sign-ins never emptied.
 * A test that wants one names it in the environment it builds.
 *
 * `GIT_CONFIG_COUNT` and its `GIT_CONFIG_KEY_*` and `GIT_CONFIG_VALUE_*`
 * stay: CI jobs set them on purpose, such as the Windows check's empty
 * credential helper for its own git (`.github/workflows/windows.yml`).
 */
const SESSION_GIT_VARIABLES = new Set([
  "GIT_AUTHOR_NAME",
  "GIT_AUTHOR_EMAIL",
  "GIT_COMMITTER_NAME",
  "GIT_COMMITTER_EMAIL",
  "GIT_CONFIG_PARAMETERS",
]);

function fromRunnerSession(name: string): boolean {
  return (
    name === "AI_AGENT" ||
    name.startsWith("CLAUDE") ||
    name.startsWith("ANTHROPIC_") ||
    SESSION_GIT_VARIABLES.has(name)
  );
}

export function withoutRunnerSession(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(env).filter(([name]) => !fromRunnerSession(name)));
}

/**
 * Drop the runner's session variables from this process. Each runner's
 * global setup calls it before any worker starts, so every worker, app and
 * client the run starts begins without them.
 */
export function leaveRunnerSession(env: NodeJS.ProcessEnv = process.env): void {
  for (const name of Object.keys(env)) {
    if (fromRunnerSession(name)) delete env[name];
  }
}
