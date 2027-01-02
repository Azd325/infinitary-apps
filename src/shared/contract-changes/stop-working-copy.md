# A stop while a computer copies a task's project

- `inf:working-copy:stop` names a task, and ends the `inf:working-copy:prepare` making its working copy there: that order then answers `preparation-failed`, leaves nothing of the copy, and the stop is answered once it ended.
- It also ends an `inf:session:open` that copies the project into a new virtual machine or WSL, until that open holds a conversation: the open then answers `notOpened`, and a machine or WSL distribution whose copy was not finished is gone.
- `inf:work:copying` names a task whose `inf:session:open` began such a copy, and is answered at once.
  The home then says that the project is being copied until that open answers.
- A computer making no copy for the task answers a stop the same and changes nothing, so a copy that was just finished stays.
- The home sends the stop when a task whose commands run in a container, a virtual machine or WSL is stopped, cancelled or closed while its copy is made there, and says meanwhile that the project is being copied.
- A home sends it only to a computer that lists the change, and a computer says `inf:work:copying` only to a home that lists it; on an older one the copy runs to its end, the task reads as starting, and the stop is done after it, as before.
