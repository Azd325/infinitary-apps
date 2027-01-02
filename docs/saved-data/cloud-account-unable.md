# A cloud account that makes no sandbox

The migration `src/core/storage/migration-steps/cloud-account-unable.ts` adds the column `unable` to `cloud_connections` (`cloud-sandboxes.md`).
It holds why the provider last made no sandbox for the account (`docs/integrations.md`, "Cloud sandboxes"):

- null while it makes them, or while nobody knows better;
- the provider's own words, on one line and at most 300 characters;
- an empty text where the provider gave no words.

Only `CloudConnectionStore` writes it, and no published view reads it.
It is null on every account connected before, which takes tasks as it did until its provider next refuses it.

An older build refuses the profile, because its migration history names a migration it does not know (`docs/saved-data-compatibility.md`, "Before services start").
Dropping the column and the migration's history row undoes it.
The format revision therefore stays at 1.
