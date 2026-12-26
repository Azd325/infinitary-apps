# The repair base check's cohort

`src/core/orchestrator/repairBase.bounded.test.ts` runs in the integration cohort with a budget of 60 s.
It declares 972 repairs through the check service in one database, each with one read of a scratch folder by git that finds nothing, at the run's own priority (about 17 ms each on hosted Linux).
A stand-in answers the branch each change's work goes into, which git would look for in that folder with seven more reads per declaration.
