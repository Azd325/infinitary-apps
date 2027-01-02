# A panel started again by itself

`src/core/personal/personalExtensions.restarts.test.ts` runs in the integration project,
with real git and the real panel process at the run's own priority,
and holds each wait before an automatic start until the test lets it pass.
Its budget is 30 s: its slowest case ends a panel's process at each file operation of a rebuild.
`src/core/panels/panelRestarts.bounded.test.ts` plays every order of up to four events on the real owner with a stand-in process and clock.
Its budget is 30 s (Mac fastest 4.3 s).
