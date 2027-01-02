import { addColumn } from "../addColumn";
import type { Migration } from "../migration";

/**
 * What ended a stopped panel's process (docs/saved-data/panel-stop-ends.md): null on every
 * existing row, which reads as a stop that names nothing more. `PanelStops` is the only writer;
 * no published view reads them. Dropping the three columns reverses it.
 */
export const migration: Migration = (db) => {
  addColumn(db, "panel_stops", "exit_code", "INTEGER");
  addColumn(db, "panel_stops", "signal", "TEXT");
  addColumn(db, "panel_stops", "own_exit", "INTEGER");
};
