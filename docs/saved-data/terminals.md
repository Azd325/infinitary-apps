# The person's terminals

`terminals.json`,
in the data folder,
holds the computers whose Terminal from your other devices is off,
and each terminal of the person's own that is open now:
its computer, folder, shell, project, when it opened and the device it was opened from (`TerminalFile`, `src/core/terminals/terminalFile.ts`).
It never holds what a terminal shows or hears (`docs/terminals.md`, "What is kept").
A missing file means every switch is on and none is open.
One that cannot be read turns every switch off and is never written over, so a switch turned off stays off until the file is repaired or removed.
At start the first mate's computer ends the ones listed as its own, which went with the app that ran them, and asks each other computer how its own ended.
An older build neither reads nor changes the file, and opens no terminal.
