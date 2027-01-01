import { execFileSync } from "node:child_process";
import type { TaskService } from "../../src/core/tasks/taskService";
import type { RepoRegistry } from "../../src/core/workspace/repoRegistry";

// A commit the scratch project really holds, so a story's base can be read for a template.
export function projectHead(at: {
  tasks: Pick<TaskService, "get">;
  repos: Pick<RepoRegistry, "get">;
}): string {
  const repoId = at.tasks.get("ab12cd34")?.repoId as string;
  const dir = at.repos.get(repoId)?.path as string;
  return execFileSync("git", ["rev-parse", "HEAD"], { cwd: dir, encoding: "utf8" }).trim();
}
