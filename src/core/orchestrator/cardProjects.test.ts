import { describe, expect, it } from "vitest";
import { setup } from "../../../tests/helpers/cardServiceHarness";
import { seedTask } from "../tasks/seedTask";
import { seedProject } from "../workspace/seedProject";

/**
 * #311, part first-mate-card-project of the approved plan: a first mate card
 * shows the projects of the tasks its buttons act on (task_id) and names in
 * related, read when the card is served - the captain's answer "Only from
 * the tasks its buttons act on or it names".
 */
function fleet() {
  const harness = setup();
  const { db, tasks } = harness;
  seedProject(db, { id: "desktop", key: "APP", name: "Desktop client", path: "/fleet/desktop" });
  seedProject(db, { id: "website", key: "WEB", name: "Website", path: "/fleet/website" });
  seedProject(db, { id: "docs", key: "DOC", name: "Docs site", path: "/fleet/docs" });
  const idle = { status: "idle" } as const;
  const release = seedTask(tasks, {
    id: "release",
    title: "Prepare the desktop release",
    repoId: "desktop",
    ...idle,
  });
  const updater = seedTask(tasks, {
    id: "updater",
    title: "Fix the desktop updater",
    repoId: "desktop",
    ...idle,
  });
  const copy = seedTask(tasks, {
    id: "copy",
    title: "Refresh the website copy",
    repoId: "website",
    ...idle,
  });
  const freeze = seedTask(tasks, {
    id: "freeze",
    title: "Freeze the docs",
    repoId: "docs",
    ...idle,
  });
  const cards = harness.make();
  /** What `related` on emit_card writes: a link from the card's record (`linkRelated`). */
  const relate = (recordId: string, ...named: string[]) => {
    for (const id of named) tasks.graph.link(recordId, id, "related", "firstmate");
  };
  const shown = (id: string) => cards.snapshot().find((card) => card.id === id);
  return { tasks, cards, relate, shown, release, updater, copy, freeze };
}

const note = { title: "The release is ready", body: "<p>It is ready.</p>", actions: [] };

describe("a first mate card's projects", () => {
  it("names the project of the task its buttons act on", () => {
    const { cards, shown, release } = fleet();
    const id = cards.addFirstmateCard({ ...note, taskId: release.id });
    expect(shown(id)?.projects).toEqual([
      { projectId: release.projectId, key: "APP", taskId: release.id },
    ]);
    // Its head still names no task (INF-2714).
    expect(shown(id)?.meta).toBe("firstmate");
  });

  it("leads with the acted-on task's project, then each named task's project once", () => {
    const { cards, relate, shown, release, updater, copy, freeze } = fleet();
    const id = cards.addFirstmateCard({ ...note, taskId: copy.id });
    // One emit links every named task in the same instant, so the named
    // projects keep no order among themselves; two name the same project.
    relate(copy.id, updater.id, freeze.id, release.id);
    const projects = shown(id)?.projects ?? [];
    expect(projects[0]).toEqual({ projectId: copy.projectId, key: "WEB", taskId: copy.id });
    expect(
      projects
        .slice(1)
        .map((project) => project.key)
        .sort(),
    ).toEqual(["APP", "DOC"]);
  });

  it("reads a card that acts on no task from the record filed for it", () => {
    const { tasks, cards, relate, shown, copy } = fleet();
    const id = cards.addFirstmateCard(note);
    const record = tasks.capture.fileQuestion({
      id: "answer",
      title: note.title,
      outcome: note.body,
      cardId: id,
    });
    relate(record.id, copy.id);
    expect(shown(id)?.projects).toEqual([
      { projectId: copy.projectId, key: "WEB", taskId: copy.id },
    ]);
  });

  it("has none when it acts on and names no task", () => {
    const { cards, shown } = fleet();
    const id = cards.addFirstmateCard(note);
    expect(shown(id)?.projects).toBeUndefined();
  });

  it("drops a named task that no longer resolves", () => {
    const { tasks, cards, relate, shown, release, copy } = fleet();
    const id = cards.addFirstmateCard({ ...note, taskId: release.id });
    relate(release.id, copy.id);
    tasks.archive.discardFailedSpawn(copy.id);
    expect(shown(id)?.projects).toEqual([
      { projectId: release.projectId, key: "APP", taskId: release.id },
    ]);
  });

  it("leaves a card that heads with its task's key, and the host's own related links, alone", () => {
    const { tasks, cards, shown, release, copy } = fleet();
    const closing = cards.addFirstmateCard({ ...note, taskId: release.id, aboutTask: true });
    expect(shown(closing)?.projects).toBeUndefined();
    tasks.graph.link(release.id, copy.id, "related", "host");
    const own = cards.addFirstmateCard({ ...note, title: "Another answer", taskId: release.id });
    expect(shown(own)?.projects).toEqual([
      { projectId: release.projectId, key: "APP", taskId: release.id },
    ]);
  });
});
