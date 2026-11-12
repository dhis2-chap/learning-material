## What it is

Some modelers want to use the Chap command line and combine it with the Modeling App, but it is unclear how to do
that correctly. A chap-core design sketch proposes one path: the Modeling App defines a backtest split and exports its
training part, the modeler tunes on it with `chap eval`, and the tuned configuration goes back to the app with a record
of what it was tuned on. The app can then check that an evaluation does not overlap with the tuning data.

## Where we are

As of November 2026 this is a sketch, not a decision, made for a meeting on 12 November 2026. An exploratory spike,
[CLIM-1873](https://dhis2.atlassian.net/browse/CLIM-1873), looks at this and other possible paths and keeps the
options open.

## How to contribute

- Does this path serve the modelers you know? Comment on [CLIM-1873](https://dhis2.atlassian.net/browse/CLIM-1873).
- Code: chap-core, linked above.
