import { lstatSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, posix, sep, win32 } from "node:path";
import { expect, it, onTestFinished, vi } from "vitest";
import {
  destination,
  filesUnder,
  finished,
  move,
  oldHome,
  sh,
} from "../../../tests/helpers/homeMoveHarness";
import { openDatabase } from "../storage/db";
import { seedTask } from "../tasks/seedTask";
import { TaskService } from "../tasks/taskService";
import { OutgoingRecord } from "./outgoingRecord";

vi.mock("../utilityQos", async (importOriginal) =>
  (await import("../../../tests/helpers/unclampedQos")).unclampedQos(importOriginal),
);

function projectSnapshot(folder: string) {
  return filesUnder(folder).map((file) => {
    const path = join(folder, file);
    const { mode, mtimeMs } = lstatSync(path);
    return { file, mode, mtimeMs, contents: readFileSync(path) };
  });
}

const cases = [
  ...(["native", "foreign"] as const).flatMap((source) =>
    (["inside", "external"] as const).flatMap((location) =>
      (["occupied", "empty"] as const).map((landing) => ({ source, location, landing })),
    ),
  ),
  { source: "same data path", location: "inside", landing: "occupied" } as const,
];

// Issue #995 and the approved reproduction: the source of truth is the Git copy that
// received each branch, not the folder that an unsuffixed data-root rewrite would name.
it.each(cases)(
  "keeps each arrived project on its own clone ($source, $location, $landing)",
  async ({ source, location, landing }) => {
    const old = oldHome();
    const to = destination();
    const localProjects =
      location === "inside" ? join(old.userData, "fleet") : dirname(old.project);
    mkdirSync(localProjects, { recursive: true });
    const site = join(localProjects, "site");
    const neighbor = join(localProjects, "site-2");
    renameSync(old.project, site);
    const initial = sh(site, "rev-parse", "HEAD");
    sh(localProjects, "clone", "--quiet", "--no-hardlinks", site, neighbor);
    sh(neighbor, "remote", "remove", "origin");

    const occupant = join(to.homeData, "fleet", "site");
    if (landing === "occupied") {
      mkdirSync(dirname(occupant), { recursive: true });
      sh(dirname(occupant), "clone", "--quiet", "--no-hardlinks", site, occupant);
    }
    const before = projectSnapshot(occupant);

    const projects = [site, neighbor].map((path, index) => {
      const branch = index === 0 ? "work/registry-guide" : "work/accessibility-guide";
      const title = index === 0 ? "Write the registry guide" : "Write the accessibility guide";
      sh(path, "checkout", "-qb", branch);
      writeFileSync(join(path, "README.md"), `${title}\n`);
      sh(path, "add", "README.md");
      sh(path, "-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "-qm", title);
      sh(path, "checkout", "-q", "main");
      return {
        id: index === 0 ? "r1" : "r2",
        path,
        branch,
        title,
        tip: sh(path, "rev-parse", branch),
      };
    });

    const foreign = sep === "\\" ? posix : win32;
    const rules = source === "foreign" ? foreign : sep === "\\" ? win32 : posix;
    const from =
      source === "foreign"
        ? foreign === win32
          ? {
              userData: "C:\\Users\\Test\\AppData\\Roaming\\Infinitary",
              homeDir: "C:\\Users\\Test",
            }
          : { userData: "/home/test/.config/Infinitary", homeDir: "/home/test" }
        : {
            userData: source === "same data path" ? to.homeData : old.userData,
            homeDir: old.homeDir,
          };
    const fromProjects =
      location === "inside"
        ? rules.join(from.userData, "fleet")
        : source === "foreign"
          ? foreign === win32
            ? "D:\\code"
            : "/srv/code"
          : localProjects;
    const asSaved = new Map(
      projects.map(({ path }, index) => [
        path,
        rules.join(fromProjects, index ? "site-2" : "site"),
      ]),
    );
    const db = openDatabase(old.userData);
    try {
      db.prepare("UPDATE repos SET path = ?, name = 'site' WHERE id = 'r1'").run(asSaved.get(site));
      db.prepare(
        "INSERT INTO repos (id, path, name, added_at, setup_kind, origin, delivery, autonomy, rigor, kind) VALUES ('r2', ?, 'site-2', 1, 'adopt', NULL, 'direct-pr', 0, 'standard', 'project')",
      ).run(asSaved.get(neighbor));
      const tasks = new TaskService({ db });
      for (const project of projects) {
        tasks.projects.ensureForRepo({
          id: project.id,
          name: project.id === "r1" ? "site" : "site-2",
        });
        seedTask(tasks, {
          id: `task-${project.id}`,
          title: project.title,
          repoId: project.id,
          repoDir: asSaved.get(project.path),
          worktreeDir: rules.join(from.userData, "worktrees", `task-${project.id}`),
          branch: project.branch,
          status: "idle",
        });
      }
    } finally {
      db.close();
    }

    if (source !== "native") {
      const send = OutgoingRecord.prototype.sendManifest;
      const sent = vi.spyOn(OutgoingRecord.prototype, "sendManifest").mockImplementation(function (
        this: OutgoingRecord,
        running,
        head,
        list,
      ) {
        return send.call(
          this,
          running,
          {
            ...head,
            from,
            projects: head.projects.map((project) => ({
              ...project,
              path: asSaved.get(project.path) ?? project.path,
            })),
          },
          list,
        );
      });
      onTestFinished(() => sent.mockRestore());
    }

    const { outgoing, progress } = move(old, to, { projects: () => projects, providers: () => [] });
    await outgoing.start("mini");
    expect(await finished(progress)).toMatchObject({ stage: "moved" });
    to.firstMate.stop();

    const reopened = openDatabase(to.homeData);
    try {
      const rows = reopened.prepare(`SELECT r.path, t.repo_dir, t.worktree_dir, t.branch
      FROM repos r JOIN tasks t ON t.repo_id = r.id WHERE t.id = ?`);
      for (const [index, project] of projects.entries()) {
        const folder = join(
          to.homeData,
          "fleet",
          index === 0
            ? landing === "occupied"
              ? "site-2"
              : "site"
            : landing === "occupied"
              ? "site-2-2"
              : "site-2",
        );
        expect(sh(folder, "rev-parse", project.branch)).toBe(project.tip);
        expect(rows.get(`task-${project.id}`)).toEqual({
          path: folder,
          repo_dir: folder,
          worktree_dir: join(to.homeData, "worktrees", `task-${project.id}`),
          branch: project.branch,
        });
      }
      expect(reopened.pragma("quick_check", { simple: true })).toBe("ok");
    } finally {
      reopened.close();
    }
    if (landing === "occupied") {
      expect(sh(occupant, "rev-parse", "HEAD")).toBe(initial);
      expect(projectSnapshot(occupant)).toEqual(before);
    }
  },
  10_000,
);
