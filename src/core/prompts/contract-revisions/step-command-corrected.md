# A step's command is corrected in place, and a new one says where it runs

Outside issue #974: a step only the captain could do carried a wrong command, and nothing short of a new step could change it, since a correction took words alone.
This is part 2 of 2 of INF-19812's plan (INF-25975), on which the captain chose that the first mate and any crewmate may correct a command.
Part 1 made the card say what became of a run.

What the first mate and the crew are now told:

- A correction's patch takes `terminal`, the step's whole new command, as a step declares it, for every filing of the step; none changes while it runs.
- The reason of a command's correction is shown on the card.
- A step's `terminal` names its folder, or `anywhere: true` when it runs the same from any folder, always one of the two.

The host holds the rest and its answers say it: a new or corrected command with neither or both is refused, naming both fields; a correction while the command runs is refused, naming the computer; a filing that disagrees with a shared step's command is refused with the command in force and the ways out; and the tasks card read lists the command in force and the computer it is running on.
Steps and plan cards saved before this keep working without a folder.

Homes: the command's shape is the step's `terminal` field (the card contract for a crewmate, the required-actions guide for the first mate), the correction's shape is that guide and `revise_required_action`'s own parameter, and each refusal answers the call that breaks it.

The words cost the first mate's fixed context 4 tokens (29,380 to 29,384) and the tool list one client is served whole 52 (15,878 to 15,930); every other crewmate reads them in a command's help or a guide, outside its fixed context.
The first mate's context was already past its budget by 76 tokens, and the trim that brings it back is a task of its own.

Served sentences altered (`node scripts/served-sentences.ts`):

1. crewmate's command emit · required-actions: "folder?: absolute; version?: …" now reads "folder: absolute, or anywhere: true when it runs the same from any folder, always one of the two; version?: …". Mark: kept, with the folder asked for or said not to matter.
2. crewmate's command revise-action: "Correct a required action's wrong words once you verified the right ones on its target yourself." now reads "wrong words or command". Mark: kept, widened to the command.
3. tool update_task · revise_required_action: "Correct a required action's verified-wrong words, …" now reads "verified-wrong words or command, …". Mark: kept, widened to the command.
4. first mate's required-actions guide, which the list does not read: the step's terminal as in 1; the correction's patch gains "terminal? (the whole new command, as a step declares it, for every filing of the step; none changes while it runs)"; and "why the old words were wrong" now reads "why the old ones were wrong, which the card shows for a command". Mark: kept, widened to the command.

Added: the revise-action command's `patch.terminal` reads "The step's whole new command, as the card tool declares one; never while it runs".
