import { addColumn } from "./addColumn";
import type { AppDatabase } from "./db";

/**
 * The settings a repository's own `.infinitary/settings.json` applied
 * (docs/project-files.md, "Settings"): one nullable JSON column on the
 * repository's row, holding the commit they came from, when they applied
 * and what the file set. Null on every existing row, which keeps the
 * app's own saved scope, rigor and Require pull request checks.
 * `RepoRegistry` is the only writer; no published view reads it. Dropping
 * the column reverses it.
 */
export function addProjectFileSettingsColumn(db: AppDatabase): void {
  addColumn(db, "repos", "file_settings_json", "TEXT");
}
