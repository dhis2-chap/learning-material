# A guided setup in the Modeling App: presenter notes

About 25 minutes: 3 for the background, 15 for the walk-through, 7 for feedback. Use the right arrow to reveal each
point. The recordings play muted and on loop, so talk over them; pause one with its controls when people want to look.

| Slides | Time | Cue |
| --- | --- | --- |
| Title, phone, feedback | 3 min | Say that this is a prototype from internal discussions, not a release, and that we want to develop it with them. Ask people to scan the code now. Recap the feedback from 12 November in one sentence per point. |
| Four steps | 1 min | Data, Evaluate, Promote, Predict. The pages that exist today stay, under All tools. |
| Your setups, Data | 3 min | One example runs through all the recordings: monthly dengue data from a DHIS2 demo database, not real cases. The start page shows it already at the last step; the next clips go back to where it began. On the columns slide, ask: would you know which DHIS2 item to pick? |
| Evaluate | 4 min | The two "if you want to" slides are side paths: skip them if time is short. Ask: should Chap suggest which models to try? |
| Promote | 4 min | Read the two questions out loud, not the app's explanation under the baseline check ("such as repeating last year" does not describe the default baseline, which scales the last value by how cases changed in earlier years). Say that the checks inform and do not block, and that whether that is right is one of our questions. The team's position is that a model that does not beat the baselines should not go into a prediction setup. |
| Predict | 3 min | A person approves or declines each signal. The import into DHIS2 does not depend on that review yet: worth asking whether it should. Monitoring scores a run only once a later run brings in the real numbers, so it needs a few runs: the example has four, a month apart. |
| Not yet, questions, phones | 7 min | The main question: would this flow be an improvement, and what else should we look into? Go through the questions one at a time; the last three are the proposal's open questions. Then the two phone questions: keep each up while people answer, and read some answers out loud. |

The recordings were made from the chap-frontend branch `eas/feat/clim-1752-modeling-workflow` against a local Chap
and a DHIS2 demo database (RECORDING.md). Read the answers afterwards on for-trainers/quiz-results ("Guided setup ·
Live").
