# What ended a stopped panel's process

The migration `src/core/storage/migration-steps/panel-stop-ends.ts` adds three columns to `panel_stops` (`docs/personal-panels.md`, "A stopped panel"):
`exit_code`, `signal`, and `own_exit`, 1 when the panel's own code ended the process and 0 when something outside did.
All three are null on every existing row and on a stop for not responding, whose words name nothing more.
`PanelStops.record` is their only writer; no published view reads them.
Dropping the columns reverses it.
An older build refuses the profile on its migration history (`docs/saved-data-compatibility.md`, "Before services start").
