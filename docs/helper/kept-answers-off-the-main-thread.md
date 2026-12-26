# Kept answers and begun marks off the main thread

The home writes and syncs a task's kept answers (`calls.jsonl`) and begun marks (`begun.jsonl`) in the thread pool, never on its main thread (`AppendLog.appendAway`, `src/core/storage/appendLog.ts`).
The write waits there as well as the sync, because on macOS a write that makes a file longer waits for any sync under way on that disk, another program's included, for up to seconds.

- **In order.**
  Each file's lines are written in the order they were asked.
  While a begun mark waits for the disk, the task's callbacks asked after it and its events sent after it wait too, so each starts in the order it came (`PlacedLedger.begin`, `allBegun`).
- **A rewrite takes its turn.**
  Clearing words from outside writes `calls.jsonl` again in place,
  so it runs among the answers' writes and none is written while it runs (`PlacedLedger.rewriteCalls`):
  one written between its last look at the file and its rename would be lost.
- **A folder set aside.**
  An answer still waiting when its place is set aside, or when its stay ends, goes where the folder went, never into what is kept at the old place next (`PlacedLedger.setAside`, `left`).
- **A quit.**
  The home's quit, and its move to another computer, waits until every answer is in its file (`PlacedSessions.answersWritten`).
- **A crash.**
  The home can crash after a callback's change and before its answer is in the file, as it can during the change itself.
  Asked again, that callback gets the begun mark's warning that the change may already be done.
