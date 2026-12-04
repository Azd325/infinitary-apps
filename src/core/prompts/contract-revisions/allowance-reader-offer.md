# The first mate offers to have a crewmate write an allowance reader

INF-8894's approved plan, part reader-firstmate-offer, with the captain's offer answer left at its default: "On the first refusal for the limit, and when asked about limits".

- The allowance line (`quotaContextLine`) now lists each account on Claude Code access with no allowance reader, by its account id, with its last refusal for the limit on the home and the first mate's reader offer: `claude/Hub not measured (account <id>: Claude Code access with no allowance reader, refused for its limit at 2026-12-04T18:00:00.000Z, reader offer none; app_state's allowance-reader-offer line says when to offer)`, the last clause pointing to the catalog line that holds when to offer.
  Its home is the context block; it adds about 55 tokens per such account and nothing for anyone without one.
- The catalog line `allowance-reader-offer` (`judgment`) keeps the offer per account as offered, started or declined, and is the one home of when to offer (once per account, at a refusal for the limit or when the captain asks about limits, allowance or routing; again only when asked for a reader, with no button or draft inviting the ask), the card's shape (the account as Settings names it, Start beside Not now) and what the crewmate's brief asks, including the whole command in its card body and the key kept where the token command keeps its own.
  It names no hub.
- `show-settings` gains the item `reader:<account id>` in subscriptions, which opens that account's allowance reader sheet.
- The crewmate's `emit_card` actions description gains `reader_account` and `reader_command` on an open subscriptions effect, which open the account's reader sheet filled in; only the captain's Save sets it.
