# A crew stop ends the merge approval given before it

The outside request #4003: a crewmate stopped its task so the change would wait for its live verification, and the approval given before the stop merged it, often while the task still waited in the backlog.
Nothing that runs a kept approval looked at the stop.
A stop now ends every merge approval on the task as it is recorded, and only the captain's new click merges it.
A move to the backlog by the captain or the first mate still keeps the approval, the captain's choice in INF-2114.

What the first mate is now told:

- The wakes that meet a crew stop (`backlog-news` and the crew-stop form of `next-move`) say that any merge approval given before the stop has ended and that a start brings none back. Their shared words are `crewStopRule`'s alone.
- `update_task override` naming `asks-first` is refused when the words it rests on, this turn's included, were given before the stop, saying who stopped the task and that the captain's click or words given now pass it. Its home is that refusal.
- The merge tool's refusal on such a task says who stopped it, until what, and that only the captain merges it while it waits in the backlog.

What a crewmate now reads:

- The report tool's `stop` description says that any merge approval on the task ends. Its home is that description.
- The stop's receipt says when it ended an approval or called off a merge, that the captain's new click is what merges, and when a merge had already gone to the project's host and may still go in. The words are the receipt's alone.
- The receipt and one `task-override-changed` notice say that the captain's earlier words no longer let the task merge without asking first. The notice's home is `crewStopOverrideEndedWords`.

The first mate's fixed context does not grow; the crewmate's grows by about seven tokens in the one `stop` description.

Served sentences altered (`node scripts/served-sentences.ts`), against the base this change builds on: none in the first mate's fixed instructions, and one in the crewmate's.

1. The report tool's `stop`, and `infinitary-task-axi report --stop` with the same words - kept: it says all it did, with "any merge approval on it ends" added between the move to the backlog and the review's hold.
