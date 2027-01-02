# The panel process's Windows test

`src/main/host/panelProcess.windows.integration.test.ts` bundles the panel process and its spawner with Vite and runs them in a real Electron, where five panels end by their own code or from outside.
It runs in the integration project, only on Windows, in the Windows check's tests job (`.github/workflows/windows.yml`).
Its budget is 30 s for the run and 60 s for its set-up.
