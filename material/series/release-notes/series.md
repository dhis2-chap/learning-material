## Modeling App 7.7 and chap-core 2.9, 7 December 2026

A new, experimental decision support setup takes you from DHIS2 data to a prediction setup in three steps. The
Modeling App now says how much of the best model's lead in an evaluation is expected to be luck, an evaluation can run
several configurations of a modeling package, and a dataset can have masked ranges, periods whose cases models do not
learn from. chap-core can give each client its own API token, with a tier that sets what it may do.

Evaluations now start from a saved dataset: create the dataset first, then evaluate on it. If you run Chap with Docker
Compose: a registration key set in .env (SERVICEKIT_REGISTRATION_KEY) now reaches chap-core and is enforced, so every
model service must send the same key. Without one any service can register, so set one on every install.

{{material release-2026-12-07}}

## Everything since September, 17 November 2026

All the changes since the last release post on 15 September (Modeling App 7.0 and chap-core 2.3), up to Modeling App
7.6 and chap-core 2.8: datasets, benchmarks, baseline models, signals, the model marketplace and the tools around Chap.
Start here if you last upgraded in September.

{{material since-september-2026}}

## Modeling app 7.6 and chap-core 2.8, 17 November 2026

A prediction run's signals can now be approved or declined per organisation unit, and each level of a signal policy
can say what to do when it is reached. The built-in baseline models have a new spread around the same median
forecast, and a new metric checks whether a model ranks organisation units right.

If you compare backtests: the baseline models' spread has changed, so compare backtests run after the update with
each other.

{{material release-2026-11-17}}
