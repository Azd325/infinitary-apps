# A no-commit answer returns to its reviewer once per findings verdict

Part `review-return-no-commit-answer` of INF-9867's approved plan, route host: a builder's report with no new commit, evidence revision or validation state, made after its open review returned findings, returns to the same reviewer once per verdict as a reread handoff at the same version (`Reviews.answerReturn`). A report naming a check-back, a turn's closing words, or one made while the reviewer's own question card is up does not return; a later report against the same verdict is not returned.

The Firstmate's prompt and tools are unchanged; the fixed context does not grow.

The `report` wake's open-review line now says what the host did with this report (`REVIEW_NEW_HEAD_NEXT`, keyed by `returned`): returned, returned when a mid-turn relay's turn ends, not returned because an answer against that verdict already went, or not returned. Only the last two ask the first mate to steer the reviewer when the report carries something it must read. It no longer says "The host owns routine re-review handoffs" when the host returned nothing. Its one home is that wake.

A builder hears in `REVIEW_HANDOFF_NEXT.fix` and `SETTLED_FINDINGS_RULES` that a no-commit answer or dispute returns to its reviewer once per verdict, with `needs_firstmate` kept for work only the first mate routes. A reviewer hears in `REVIEW_HANDOFF_NEXT.reread` and its brief that a report returned at the same version is the builder's answer and takes a verdict. The proof-read lines (`reviewGap` in `src/shared/liveValidation.ts` and the reviewer supplier in `mergeCardSteps.ts`) say the host returns the report to the open review and the first mate starts one when none is open, instead of "through the first mate".
