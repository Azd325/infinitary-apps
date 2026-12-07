A home's allowance snapshot (`inf:quota`, `QuotaSnapshotView`) carries the optional `spend`: each account's estimated spend this calendar month from the home's usage ledger, with how many records had no price or no token counts.
A custom connection's model in `CustomApiView` carries the optional `unpriced` when neither the person nor the catalog prices its input or output.
A window from an older home reads no `spend` and draws no month line on a pay-per-use row, as before.
A computer without the change sends no `unpriced`, and its connection's month line names no model without a price.
