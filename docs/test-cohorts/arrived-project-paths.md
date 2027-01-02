# Arrived project path tests

`src/core/homeMove/arrivedProjectPaths.test.ts` uses real Git clones and reopens the SQLite record after each disposable home move.
The Git processes run at the test's own priority.
Each case has a 10 s budget; the slowest case took 1.7 s on Linux.
