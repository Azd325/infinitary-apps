# A stop while it copies

A task whose commands run in a container, a virtual machine or WSL gets a copy of its project, which can take minutes (`docs/worker-environments.md`, "The task's clone").
On another computer a container's copy is part of `inf:working-copy:prepare`.
A new virtual machine or WSL distribution takes its copy inside as the conversation opens, in `inf:session:open`, after a quick `inf:working-copy:prepare` whose clone borrows the project's objects.

- The home reads a container's task as copying its project for as long as the preparation runs.
  It learns of a copy into a virtual machine or WSL from the computer, which says it with `inf:work:copying` as the copy begins, and reads the task as copying from then until the open answers.
- The task's stop, cancel or close sends `inf:working-copy:stop` (`PlacedCopies.untilStopped`).
- The computer then ends the task's preparation under way, which leaves nothing and answers `preparation-failed`.
  The home gives the task's place back, so its next start asks for a new copy.
- It ends an open that copies into a virtual machine or WSL the same way, deletes the half-made machine and opens no conversation.
  The small clone made before it stays for the task's next start or its close.
- The project's own clone in `repos/` goes on, since every task of the project uses it.
- A copy that was finished first is kept.
  A preparation is answered as made, and the start goes on with it to its own end for the stop.
  An open holds no conversation yet, so it opens none and keeps the machine.
- A computer that does not list `stop-working-copy` is sent no stop, and its task reads only as starting.
  A computer whose home does not list it says nothing of a copy into a virtual machine or WSL.
- One out of reach finishes the copy, which the task's next start there takes or its close removes.
