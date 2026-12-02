import type { TaskRecord } from "../storage/taskRecordTypes";
import type { PlanSide } from "./accountPolicy";
import type { AccountPool } from "./accountRouter";

type ProjectTask = Pick<TaskRecord, "id" | "projectId" | "accountId" | "createdAt" | "startedAt">;

/** The slice of the task record a project's plan side is read from. */
export type ProjectTasks = {
  get(id: string): ProjectTask | undefined;
  list(): ProjectTask[];
  onChange(listener: () => void): () => void;
};

/**
 * `AccountSelectorOptions.projectSide` read from the task record
 * (docs/claude-client.md, "Work and personal plans"): the side of the
 * account the project's most recent other task of this provider bound, when
 * the account's client said which. Routing asks once per model of every
 * evaluation, so each project's bound tasks are grouped once and kept until
 * a task changes; the side itself is read live, since a sign-in can learn it.
 */
export function projectSides(
  tasks: ProjectTasks,
  pool: Pick<AccountPool, "list" | "planSideSync">,
): (taskId: string, piProviderId: string) => PlanSide | undefined {
  let byProject: Map<string, ProjectTask[]> | undefined;
  let byId: Map<string, ProjectTask> | undefined;
  tasks.onChange(() => {
    byProject = undefined;
    byId = undefined;
  });
  const grouped = () => {
    if (byProject && byId) return { byProject, byId };
    const projects = new Map<string, ProjectTask[]>();
    const ids = new Map<string, ProjectTask>();
    for (const task of tasks.list()) {
      ids.set(task.id, task);
      if (!task.accountId) continue;
      const rows = projects.get(task.projectId) ?? [];
      rows.push(task);
      projects.set(task.projectId, rows);
    }
    const at = (task: ProjectTask) => task.startedAt ?? task.createdAt;
    for (const rows of projects.values()) rows.sort((a, b) => at(b) - at(a));
    byProject = projects;
    byId = ids;
    return { byProject, byId };
  };
  return (taskId, piProviderId) => {
    const planSide = pool.planSideSync?.bind(pool);
    if (!planSide) return undefined;
    const { byProject, byId } = grouped();
    const task = byId.get(taskId) ?? tasks.get(taskId);
    if (!task) return undefined;
    const accounts = new Set(pool.list(piProviderId).map((account) => account.id));
    for (const other of byProject.get(task.projectId) ?? []) {
      if (other.id === taskId || !other.accountId || !accounts.has(other.accountId)) continue;
      const side = planSide(other.accountId);
      if (side) return side;
    }
    return undefined;
  };
}
