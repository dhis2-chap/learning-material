## What it is

The Modeling App today walks a user through one form per chap-core table: model templates, covariates, datasets,
configured models, evaluations and prediction setups. To use a covariate such as rainfall, a user first configures
every model template to accept it, then creates a dataset with rainfall mapped to a DHIS2 data element, which was
itself set up through the Open Climate Service (OCS) or CAPS. The same link is kept in several places by hand.

The proposal is two jobs instead of one long chain:

1. **Set up a forecast.** One screen: the data element to predict, each covariate with its source, and the model
   templates to try, with the naive baseline always included. One choice between tuning every template
   automatically and using the defaults. Then a long-running job configures the templates, tunes or uses the
   defaults, and backtests every model.
2. **Review and promote.** When the evaluations are ready, a notification, possibly to a different person. Models
   are ranked against the naive baseline. Promoting one turns it into a prediction that runs every month. No
   dataset, template or covariate settings appear on this screen.

Steps a person does not need to do are done automatically. Model configuration in particular should not be a
manual step.

## Why it matters

The feedback the team has heard in autumn 2026 is that the Modeling App has become advanced and hard to use and
understand, and that some modelers would rather use the Chap command line but do not know how to do that
efficiently and correctly today. The two-job flow gives the person who sets up data and the person who judges
models two separate, simpler experiences, and removes the manual bookkeeping between model templates, datasets
and DHIS2 data elements.

## Where we are

As of November 2026 this is a proposal, not a decision. At a capacity-building meeting on 4 November 2026 the team
concluded that many of today's steps are not needed or can be done automatically, and sketched the two-job flow.
The proposal deck listed under Material was made for a meeting on 12 November 2026 to collect feedback on four
threads: the simpler user flow, building blocks for the Modeling App and other apps, refined user stories, and a
command-line path that tunes on a train split and evaluates without overlap.

Open: who the two users are and whether there should be more than two parts; what the app needs from OCS and CAPS
for the setup screen; which backend changes are needed (automatic template configuration, tuning, the long-running
job and the notification) and where they are tracked. The next step in the main epic is a spike meeting to agree
the target flow and file the implementation tasks. Cross-component questions (which component owns which concept,
naming, shared terminology) are decided in the ecosystem review epic, not here.

## How to contribute

- Comment on the main epic, [CLIM-1752](https://dhis2.atlassian.net/browse/CLIM-1752), with feedback on the flow, or on
  [CLIM-1619](https://dhis2.atlassian.net/browse/CLIM-1619) when the question is about the
  boundary between the Modeling App and OCS, CAPS or chap-core.
- Open the proposal deck under Material and react to its last slide: what would change for you, and what we ask you.
- The mockups in the deck are mockups, not designs. Say what is missing from the two screens, not how they look.
- Add or sharpen user stories for setting up and judging evaluations in the user-stories repo (`modeling-app.yaml`).
- Code for the app is in chap-frontend; the backend pieces the flow needs are in chap-core.

## Open questions

- Who the users are for the setup part and the evaluation part, and whether there should be more than two parts.
- What the Modeling App needs from OCS and CAPS for the setup screen to work.
- Which backend changes are needed, and whether they are tracked under the main epic or in chap-core epics.
- Who to show the result to for feedback, and when the spike meeting is.
