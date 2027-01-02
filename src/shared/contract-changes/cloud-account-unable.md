Rows in integration replies and pushes may carry `noSandboxes`, with the provider's words in `said`: an account at a cloud sandbox provider that makes no sandbox for it, which Settings says on the row.
`inf:integrations:cloud` takes `{ ask: "try", id }`, which makes a sandbox at such an account and deletes it again, and answers like its other requests.
A newer home omits `noSandboxes` for views that do not list this change, and the row's `health` is then `unavailable`; an older home never sends it, so a view offers the new request only on a row that carries it.
