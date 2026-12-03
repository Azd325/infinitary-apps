# A step left to the first mate stays listed until the first mate closes it

INF-8221's approved plan, part 1, with the captain's answer "Keep it listed for the first mate, and on Heartbeat's list".
A merged change's story can leave an after-merge step to the first mate, such as deleting an Automation rule that no crewmate can reach.
Until now the merge filed nothing for it: the settled wake named the step once, and a step the first mate did not do in that turn was forgotten.

What the first mate is now told:

- The settled wake, and the first mate's own `settle_task` result, name each such step by the key of the first mate's own open row the merge filed for it, and say how to close it: `settle_task` done, why finished, with evidence of what it changed and what shows it and a closing sentence naming it, or `update_task` drop with a reason when other work covers it.
- A new saved context section, `firstmate_steps`, lists each open row by task id: its key, title, goal, why, its origin's key, since when it stood and how it closes. It goes whole in each new conversation and after a fold, then as a row joins or closes. The `backlog` count leaves those rows out.
- Heartbeat's standing list has a sixth row kind, `firstmate-step`, with its origin and goal, new when it joins and at 1, 3 and 7 days, then weekly; its note names it.
- The Heartbeat guide each beat serves names the `firstmate-step` row and says under Act that such a row is always the first mate's: do the step, then close it with evidence or drop it with a reason, never leave it.
- `start_now` on such a row is refused, naming the first mate's own tools and how to close it; `settle_task` done on it refuses every why but finished, and finished with no evidence.
- A crewmate's `prepare_change` description, and its refusal of a first-mate step that names a task, project or wait, say such a step files no crewmate task, where they said no task.

Homes: the closing rule is the settled wake (and the `settle_task` result that carries the same words); the list is the `firstmate_steps` section; what a beat does with the row is the Heartbeat guide; the start and close refusals answer the calls that break them.
No sentence of the first mate's prompt or tool descriptions changed, so its fixed context does not grow; the Heartbeat guide, served only with a beat, grows by about sixty tokens; the crewmate's `prepare_change` description grows by one word.
