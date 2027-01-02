# A clone that borrows its project's objects

The note of a task's clone holds `"borrows": true` in both its places (`own-copy-note.md`) where nothing mounts the clone (`docs/worker-environments.md`, "The task's clone").
The clone's `objects/info/alternates` then names the project's folder of objects, and the project holds what the clone needs of them on `refs/infinitary/lent/<task>/<object id>`.

`placeClone` writes all three, for a first clone and for one made again once its folder is gone.
`lend` adds refs, `moveCloneHome` writes the new folder when the project moves, and `ownObjects` and `forgetTaskClone` remove them.

A note without `borrows` is a clone that holds every object itself, which is every clone an older build made, and it is read as before.

An older build ignores the field.
It reads such a clone through git as any other, and what the clone names at that moment stays held.
What it adds to the clone afterwards it does not hold, it leaves the refs in the project when it closes the task, and it gives the clone no objects of its own before a container mounts it.
Nothing is converted, so the format revision stays at 1.
