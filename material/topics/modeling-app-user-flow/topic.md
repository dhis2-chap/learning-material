## What it is

A proposal to replace the Modeling App's chain of one form per chap-core table with two jobs: one setup screen (what
to predict, which covariates from which source, which modeling packages to try), an automatic job that configures,
tunes and backtests every model, and a review screen where someone promotes the best model to a prediction setup.
Status, decisions and open questions live in the main epic, [CLIM-1752](https://dhis2.atlassian.net/browse/CLIM-1752).

## Where we are

As of 25 November 2026 this is a proposal, not a decision. Mockups were shown on 12 November 2026. A first
prototype, a guided setup in four steps (data, evaluate, promote, predict), runs on a chap-frontend branch, and the
walk-through under Material asks for feedback on it. The next step is a spike meeting to agree the flow and file the
tasks.

## How to contribute

- Feedback on the flow: comment on [CLIM-1752](https://dhis2.atlassian.net/browse/CLIM-1752). Questions about the
  boundary with OCS, CAPS or chap-core go to [CLIM-1619](https://dhis2.atlassian.net/browse/CLIM-1619).
- User stories for setting up and judging evaluations: the user-stories repo, linked above.
- Code: chap-frontend, linked above.
