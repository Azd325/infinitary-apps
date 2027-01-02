# The idle reminder names a heavy run still waiting in line

Outside issue #2395, whose plan the captain approved ("Start now"): a run waiting in its computer's line stops counting as the task moving after two hours, and the crewmate was then told "You stopped with nothing running" while its run still waited.
While a run of the task waits in its line, every idle nudge but the thread's (plain, step, answer, a stopped kept merge's, and the one naming a note) now opens with that run: its id, what it declared, how long it has waited and how many runs are ahead.
It says that a report with `check_back` stops these reminders until then, and gives the command that stops the run if it is no longer needed.
The run is the line's own (`lineRun`), not the oldest shell job, since a task may have several and the command must stop the right one.
With no run waiting the words are unchanged, and when a nudge goes is unchanged.

The ladder's next rungs made the same false claim, so they carry the same run: the first mate's `idle-stall` wake and its repeat, and the host's stall card.
With no run waiting their words are unchanged, and so are when each goes and the ways out.

The rule's homes are the `idle-nudge` wake, served to the crewmate, and the `idle-stall` wake, served to the first mate.
The first mate's prompt and tools are unchanged, so the fixed context does not grow.

Served sentences altered, only while a run of the task waits in its line:

1. wake idle-nudge (crewmate), plain, step, answer and stopped kept merge
   - Before: You stopped with nothing running and nothing up for the captain to decide. Either ...
   - After: You stopped while your heavy run <id> (<processors and memory> declared) still waits to start: it has waited <time> in its computer's heavy-run line, with <count> runs ahead. If you are waiting for it, report with check_back for your next look: that stops these reminders until then. If you no longer need it, stop it with `infinitary-load-axi cancel <id>` and say so. Otherwise either ...
   - Mark: altered (the old words were untrue there).
2. wake idle-nudge (crewmate), beside a note
   - Before: You stopped with nothing running, and the note "<title>" (<id>) is up, ...
   - After: (the opening in 1) The note "<title>" (<id>) is up, ...
   - Mark: altered (the same).
3. wake idle-stall (first mate), with no card up or only a note
   - Before: ... has been idle for <time> with nothing running, nothing queued and ...
   - After: ... has been idle for <time> with its heavy run <id> (<processors and memory> declared) still waiting to start in its computer's heavy-run line after <time> with <count> runs ahead, nothing queued and ...
   - Mark: altered (the same).
