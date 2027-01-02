# The full Linux run's second try: its test's budget

| File | Depends on | Budget |
| --- | --- | --- |
| `tests/stale-version-full-run.test.ts` | real git, bash and Node: the steps of `verify.yml`'s code checks and test groups, and of the actions they use, in a one-commit checkout of a scratch origin, with a stand-in for pnpm and for GitHub's lists (`docs/testing/stale-generated-files.md`) | 60 s |
