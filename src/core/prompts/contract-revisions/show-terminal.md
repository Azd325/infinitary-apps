# The captain's own terminals

The captain can open a terminal of their own in Infinitary's window, on the first mate's computer or any paired computer that runs work (docs/terminals.md, "Your own terminals").
Asked for one in words, the first mate had nothing to show and could only describe the way there.

What changed for the first mate:

- A catalog action, `show-terminal`, brings the captain's terminals up in their window, with a computer chosen in the list of places when they named one.
- Its line says it starts no shell, types nothing and reads nothing, and that a command its own work needs is a step.

Homes: the catalog line in `src/shared/showActions.ts`.
The fixed context grows only by the action's name in the catalog's list; the line is served when the first mate reads this action, and is about 120 tokens there (characters / 4).
