import { type Card, type CardProject, firstmateOwnCard } from "@shared/cards";
import { splitTaskKey } from "@shared/taskKeys";
import type { TaskService } from "../tasks/taskService";
import { cardShapeMarks } from "./cardShapeMarks";

type KeyedTask = { id: string; key: string; projectId: string };

/** The reads the stamp needs: tasks by id or key, a card's record, and its related links. */
export type CardProjectReads = {
  resolve(ref: string): KeyedTask | undefined;
  taskForCard(cardId: string): { id: string } | undefined;
  /** The tasks a record's related links lead to, in the order they were linked. */
  relatedOf(recordId: string): readonly string[];
};

/**
 * The projects a first mate card is about (#311): the project of the task
 * its buttons act on (`task_id`), then the projects of the tasks it named in
 * `related`, which the host keeps as related links from the card's record
 * (`linkRelated`): the acted-on task's own record, or the record filed for
 * the card. One entry per project, first come first kept, each with the task
 * that brought it in, whose record a click on its part opens. A ref that no
 * longer resolves is skipped. Read at every snapshot, never stored, so a
 * moved or purged task changes the head with it. Only the first mate's own
 * card has it: every other card heads with its task's key, which already
 * names the project.
 */
export function firstmateCardProjects(
  reads: CardProjectReads,
  card: Pick<Card, "id" | "author" | "meta" | "taskId">,
): CardProject[] | undefined {
  if (!firstmateOwnCard(card)) return undefined;
  const acted = card.taskId ? reads.resolve(card.taskId) : undefined;
  const record = acted ?? reads.taskForCard(card.id);
  const tasks = [
    acted,
    ...(record ? reads.relatedOf(record.id) : []).map((ref) => reads.resolve(ref)),
  ];
  const projects: CardProject[] = [];
  for (const task of tasks) {
    if (!task || projects.some((project) => project.projectId === task.projectId)) continue;
    const key = splitTaskKey(task.key)?.project;
    if (key) projects.push({ projectId: task.projectId, key, taskId: task.id });
  }
  return projects.length > 0 ? projects : undefined;
}

/**
 * Every mark the host stamps on a served card from its tasks: the shape marks
 * (`cardShapeMarks`) and a first mate card's projects.
 */
export function cardHostMarks(
  tasks: TaskService,
  card: Card,
): ReturnType<typeof cardShapeMarks> & { projects?: CardProject[] } {
  const projects = firstmateCardProjects(
    {
      resolve: (ref) => tasks.resolve(ref),
      taskForCard: (cardId) => tasks.capture.taskForCard(cardId),
      relatedOf: (recordId) =>
        tasks.graph
          .linksFrom(recordId)
          // Only the links a card's `related` made (`linkRelated`); the host's own
          // related links, such as a required action's, name nothing the card did.
          .filter((link) => link.type === "related" && link.actor === "firstmate")
          .map((link) => link.toId),
    },
    card,
  );
  return { ...cardShapeMarks(tasks, card), ...(projects ? { projects } : {}) };
}
