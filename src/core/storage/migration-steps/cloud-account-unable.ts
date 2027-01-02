import { addColumn } from "../addColumn";
import type { Migration } from "../migration";

/**
 * Why a cloud provider makes no sandbox for an account a person connected, in
 * the provider's words (docs/saved-data/cloud-sandboxes.md): null on every
 * existing row, which then takes tasks as before. `CloudConnectionStore` is
 * the only writer. Dropping the column reverses it.
 */
export const migration: Migration = (db) => addColumn(db, "cloud_connections", "unable", "TEXT");
