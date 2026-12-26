# The words judge on a Claude sign-in

`--judge-claude <model>` names a Claude model for the call replay's words judge (`docs/live-voice.md`,
"The words judge"),
asked through the computer's own Claude sign-in,
on plan allowance,
as the scoring scripts ask it (`scripts/live-voice/claudeJudge.ts`).
The replay scores it first, as any judge model, and holds no call when it is under the floor.
On the 91 labelled cases `claude-sonnet-5-5` met the floor in 14 of 54 scorings.
Every miss was on `promisesWork` precision (0.85 or 0.89, with recall 1.00): it also called a hand-off a promise.
That error can only add a listed fault to a call, and passing does not read it, so a replay that held no call for it is started again, about four times for each one that goes ahead.
