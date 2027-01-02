# Terminals

A terminal inside the app: a real shell on one of the person's own computers, drawn in the window they sit at.
It has two uses: a terminal the person opens for themselves ("Your own terminals"), and a step only the captain can do, run in that step's own card ("A step in its card").

| Piece | Where |
| --- | --- |
| The shapes, limits and orders | `src/shared/terminals.ts` |
| The shells this computer's service runs, each with its kept screen | `src/core/terminals/terminals.ts` (`Terminals`) |
| The characters kept to read again, cut only between escape sequences | `src/core/terminals/terminalLog.ts` (`TerminalLog`, `WholeSequences`) |
| The pseudoterminal | `src/core/terminals/pty.ts` (`spawnPty`, node-pty) |
| A step's shell, its account and folder | `src/core/terminals/stepTerminal.ts` (`startStepTerminal`) |
| The way from the home to each terminal | `src/core/terminals/terminalRoutes.ts` (`TerminalRoutes`, `answerTerminalOrder`) |
| What a window reads next | `src/shared/terminalReader.ts` (`TerminalReader`) |
| One terminal as a window follows it, its link and its keys | `src/renderer/src/terminals/terminalSession.ts` (`TerminalSession`) |
| The drawing | `src/renderer/src/terminals/TerminalView.tsx` (xterm.js) |
| The person's own shells on one computer, at most 8 | `src/core/terminals/personTerminals.ts` (`PersonTerminals`), its shapes and orders `src/shared/personTerminals.ts` |
| The person's terminals on every computer, and who may use one | `src/core/terminals/homeTerminals.ts` (`HomeTerminals`), its file `terminalFile.ts` |
| The ones a computer that only controls runs itself | `src/main/view/ownTerminals.ts` (`OwnTerminals`) |
| The terminals view | `src/renderer/src/terminals/TerminalsCard.tsx`, the places `TerminalPlaces.tsx`, its state and actions `personTerminals.ts` |
| The pane in a step's card | `src/renderer/src/terminals/StepTerminalPane.tsx`, its state `stepTerminals.ts` |

## Where a terminal lives

The shell and its screen live in the long-lived service of the computer the command runs on: the first mate's own, or a computer that runs work.
So a window that closes, reloads or loses its link ends nothing, and another window can go on with the same terminal.
The shell runs as the account that service runs as and raises no rights itself; a command that needs an administrator asks for the password in the terminal, as `sudo` does.
Quitting or updating Infinitary on that computer ends its terminals, as closing a terminal window does.
So every place that asks before an update or restart of it,
its button in Settings or on a card,
names what it ends there:
the steps whose terminals are open,
and the person's own by where each started (`src/renderer/src/terminals/openTerminals.ts`).
For its own update the first mate's computer sends those names with the rest the update stops (`stops.terminals`, `src/shared/homeUpdate.ts`), which a window that controls it and both phone apps show.

The home passes each ask on to that computer and keeps none of it (`TerminalRoutes`):
the `inf:computer-terminal:*` orders start a shell,
read,
type,
set the size and hear how it ended (`src/shared/contract-changes/step-terminal-here.md`).
A window reaches them only through the home's `inf:terminal:*` channels, which answer a window acting as the captain and nothing else.
They are no command of the first mate's or a crewmate's, so neither can open, read or type in a terminal.
A policy or switch that keeps a device from controlling the first mate keeps it from these channels too, as from every other.

## Your own terminals

Open terminal (⌃`) and New terminal (⇧⌃`) open a shell on any computer the person paired that runs work, on the first mate's computer, or on the computer whose window they sit at.
The view is the stage's own entry, as wide as a card, with the card's Maximize and Hide and the message box under it; nothing keeps it across a restart of the window, and the shells run on without it.

- **Where one can open.**
  The first press,
  and every New terminal,
  lists the places:
  this window's computer first,
  then each other one in reach that runs work,
  each with its home folder and the projects it has a working folder of.
  Return takes the lit row; a list of 9 rows or more gets a field that narrows it.
  A computer that cannot answer within 3 seconds is listed with its home folder alone,
  one out of reach is left out,
  this window's own is listed also while its link to the first mate is lost,
  and one whose terminal is closed to this window says why in its row.
- **Later presses** of Open terminal bring the last terminal back, and the same key in the terminal puts the view away.
- **Tabs.**
  Each terminal is a tab, named by the project it started in or else its computer; + opens another.
  The line under it says the computer, that it runs as the person, the shell, the command running and, once a key takes 150 ms or more to show, how long.
- **The shell** is the account's login shell (`/bin/sh` where the system names none), or Windows PowerShell, started in the folder picked with `hostEnv()`'s environment.
  It asks for no administrator rights; an administrator prompt a program opens on Windows shows on that PC.
- **Every window** paired with the first mate shows the same tabs, and a window that comes back catches up as "Nothing lost, nothing twice" says.
  The view reads which are open each time it comes back, and shows the tabs it knew when a slow link keeps that answer.
- **At most 8** run on one computer at once, the ones still starting among them (`TERMINALS_PER_COMPUTER`); a ninth is refused in words.
  A press whose answer a drop lost is asked again under the same name and opens one shell.
- **Ending one.**
  End terminal, or End this terminal in command search, ends one at its prompt at once and asks first while a command runs, naming it.
  Windows cannot say what runs, so a PC always asks.
  `exit` ends one too; its tab goes, and the last one's leaves the places.
- **Find** (⌘F) looks through the terminal's own kept lines.
- **Send selection to first mate** attaches the selected lines to the person's message,
  where they read them before sending,
  with secrets taken out as the Crewmate tab takes them out (`redactObserveText`,
  `src/shared/redact.ts`).
- **Asked in words**, the first mate shows the view with the `show-terminal` action (`primitives/app-actions.md`): the computer's terminal if one is open, else its place lit in the list.
  It opens no shell and types nothing.
  A computer's row in Settings → Devices has Open terminal, which starts in its home folder.
  Until that terminal is up no other has the keyboard, so what the person types meanwhile reaches no other computer.
- **The keyboard** goes to a terminal or the list of places only if the person began no press elsewhere since they asked, or it was in the terminals already (`docs/keyboard.md`, "Cards and frames").
  A shell that starts late, one the first mate shows and one that follows an ended terminal still show, and the caret stays where the person put it.
  The first mate's takes no keyboard from a message half written either.
  While a terminal is on its way the card area holds the keyboard, and letters and Return typed ahead reach nothing.
  With none on its way, as after a press on a tab or with a covered or closed terminal shown, they are the window's own keys there.

`src/core/terminals/personTerminals.bounded.test.ts` checks the limit, one shell per ask and a policy's end over every order of five steps.

## Who may use one

A paired device is the person, as for everything else, so nothing asks who they are before a terminal opens, in an app window or a paired browser.
What closes one:

- **Terminal from your other devices**, a switch on each computer's row in Settings → Devices, on unless turned off.
  Off, only a window on that very computer opens, reads or types in a terminal there.
  The first mate's computer keeps it ("What is kept"), and Activity names each change and the device it was made on.
- **`disableTerminal`** in an administrator's policy (`docs/managed-policy.md`).
  The first mate's computer's policy closes every terminal reached through it and ends the ones open; another computer's own policy closes and ends that computer's.
  Activity says the organization ended it, not the person.
- **The policy's other gates hold as for every order**:
  `disableRemoteAccess`,
  and `requireLocalApproval`,
  under which the computer's person says yes there before one opens,
  and a yes that ends stops every use of one left open: its pane says it waits for a yes on that computer, drops keys as for a lost link, and goes on once the yes is there.
- **A computer that only controls** opens no terminal for another device.
- **The first mate and its crew** have no command, tool or channel that opens, reads or types in one.

A window names the run it opens, so the home refuses one another computer already holds: its reads and keys would otherwise pass that computer's gate.
`HomeTerminals` asks again when a read answers, so a switch or a policy turned off while the read waited shows nothing more.
A window closed out still sees that the terminal is open and may end it, told that something may run and never what.
`src/core/terminals/homeTerminals.bounded.test.ts` checks this over every computer, window, use and way of closing it.

## A computer that only controls

Its own window opens terminals on that computer too, listed first among the places as this computer.
They live in that app, so they end when Infinitary quits there; the first mate's computer neither runs, lists nor records them, and no other device sees them.
With the first mate's computer out of reach they work on, and the tabs of the others stay, dimmed.

## The pseudoterminal

node-pty opens it, and its native files stay outside the app's archive, where the system can load and start them.
Its package carries builds for macOS and Windows; `scripts/ready-node-pty.ts` fills its two gaps at install and at each app build.
It gives the Mac's `spawn-helper`,
the small program that starts the shell,
its execute permission,
and it compiles the Linux addon from the package's own source against the Node-API headers npm carries.
A Linux computer with no C++ compiler gets a warning at install and a refusal at the app build.

## Nothing lost, nothing twice

Every window shows what the shell wrote, in order, with nothing lost or repeated up to the 10,000 kept lines (`TERMINAL_KEPT_LINES`), across any drops and reconnects.

- The service numbers every character the shell writes and keeps the newest 4 million; a headless xterm.js draws them all and keeps the screen and its lines.
- A window asks for what comes after the last character it drew, one ask at a time, and the ask waits up to 10 seconds for something new.
  After a drop it asks again from the same character, so an answer lost on the way is read again and an answer that comes twice does not fit and is ignored (`TerminalReader`).
- A window further back than the kept characters gets the kept screen whole as a snapshot, which starts by clearing its own.
- The service passes on output only up to the end of a whole escape sequence, so a snapshot never ends inside one.
- Output that comes faster than the kept screen draws pauses the shell, as a slow terminal does.

`src/core/terminals/inOrder.test.ts` checks the rule on the real log, screen and reader, over every order of writes, reads, lost answers and reconnects up to its bound.
A snapshot redraws the text, its colors and the cursor; it does not carry a changed character set, a saved cursor place or changed tab stops.

## What is kept

What is typed and shown stays in the memory of the service, the home passing it on and the window: nothing writes it to a file, a log or a report, and no model reads it.
Orders between computers are framed only as they are sent (`secret`), and the window's record of its own asks names a terminal ask without its words (`src/preload/readableRequest.ts`).
Of the person's own terminals the first mate's computer keeps,
in `terminals.json` (`docs/saved-data/terminals.md`),
each computer's switch and,
while one is open,
where,
when and from which device it opened.
Activity says when each opened and how it ended, by computer, folder and device; neither holds anything typed or shown.
The screen of a step's ended terminal stays 10 minutes for a window still reading it.
The person's own goes with its shell, and a window that asks later hears only that it ended.
Of a step's terminal only its result leaves: its exit status and its last 200 lines go to the step's thread, as from a terminal of the person's own.
A password typed at a prompt that does not echo is never shown,
so it is not in those lines;
words the shell does echo while the person types are left out of them where the service can tell them from the command's own (`src/core/terminals/typedText.ts`),
which is a best effort.

## A step in its card

Run here leads a step that names a command, with Run in Terminal beside it where that shows (`docs/required-actions.md`, "The card").
It opens the terminal in the card, and the card stays up.

1. **Before Return.**
   The pane names the computer and the folder, shows the exact command at a prompt and takes the keyboard.
   Only this window knows of it, and nothing typed goes anywhere: an unheld Return, alone, starts the command.
   A command corrected meanwhile does not take its place:
   the prompt keeps the one it showed,
   its Return is refused as changed,
   and Run here opens the new one (`docs/required-actions.md`,
   "Correcting the command").
   With several computers named, a choice stands in place of the name and starts on the one the window is on, or the first the step names.
2. **Starting.**
   The window sends the command it showed, the step's generation and the computer.
   The home refuses when the step changed meanwhile, already runs, or the computer is out of reach or too old, and the pane says so (`TerminalSteps.here`).
   That computer checks the folder and version at that moment and runs the command in the person's login shell, or Windows PowerShell on a PC.
   A start whose answer a drop lost counts as started; how it ended then says what became of it, so nothing runs twice.
   The service holds a run from the moment it is asked to start it, so an ask for how it ended waits for that start and says why when nothing ran.
3. **While it runs.**
   Prompts are answered in place, and Control+C stops a command.
   Every window that reaches the step shows the same terminal; the one the person types in sets its size.
   The card's Run buttons are off until it ends, and say where it runs.
4. **Ended.**
   The exit status and last lines reach the step as from Run in Terminal: 0 completes a step that completes by its command, and anything else offers the step again.
   After a failure the output stays in the terminal until Close terminal, and the card keeps its last lines (`docs/required-actions.md`, "The last run").

A computer whose link drops mid-run is asked again until it answers, also after the home restarts; a terminal its service no longer holds reads as an unknown outcome.

## The installed app

An installed app starts the shell from native files and a helper program its archive cannot hold, which a build from source never shows.
`tests/installed/stepInCard.ts` opens a terminal of the person's own there from the computer's row in Devices,
runs a line in it and ends it,
then runs a step as a person does:
one command ends with a failing status,
and quitting the app ends another.
Each Linux package's check and the packaged Mac app's run it (`tests/installed/installed-terminal.spec.ts`),
and so does the Windows installer's journey.
When the packaged Mac app's check fails,
its job keeps the trace,
a picture of the window where it stopped,
the app's output and,
if the app stopped answering,
a sample of its main process for 7 days as the `installed-terminal-failure` artifact.

## A lost link

When the window's link drops, or a read goes 5 seconds past its wait unanswered, the pane dims, says since when, and refuses keys.
A key pressed meanwhile is dropped and never sent later: a word meant for one prompt must not answer another.
A key whose own send failed is not sent again either.
The pane asks once a second and goes on by itself once the link is back.

## What a window draws

Keys go to the shell while the terminal holds the keyboard, except the window's own (`docs/keyboard.md`, "In a terminal").
Only the service's kept screen answers what a program asks a terminal, such as where the cursor is; a window's drawing answers nothing (`quietTerminal.ts`), or each open window would answer too.
A link a program prints opens nothing, and a program cannot write to the clipboard.
With personal details hidden (`docs/private-details.md`),
a terminal this window did not open is covered until Show terminal is pressed;
Run here,
and opening a terminal of one's own,
is itself that press in the window it is pressed in.

Both uses need a window that can draw a terminal: the phones, the card overlay and an older Infinitary do not offer one or point to the window, and every other way to run a step stays.
The card overlay leaves Run here out where the step also offers Run in Terminal, which leads there in its place, and keeps that one as Run again after a success (`drawnRuns`).
