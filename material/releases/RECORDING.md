# Recording clips for release notes

Each release deck plays short screen recordings from the Modeling app. They live in git next to the slides, in
`material/releases/<release>/src/videos/<name>.mp4`; a slide picks its clip up by name and shows "Recording to come"
until it is there. `pnpm check` fails on a video over 4 MB.

To make them, copy the prompt below into Codex (or Claude Code) started in `chap-frontend`, after filling in the
clip list for the release.

## Clips for 7 December 2026 (Modeling App 7.7, chap-core 2.9)

Recorded with Playwright against a local stack: chap-core built from origin/master, and the Modeling App built from
chap-frontend origin/main with its changesets applied (7.7.0), on the chap-frontend e2e DHIS2. Screenshots go in
`src/screenshots/<name>.png` (under 1.5 MB).

| File | Shows | Length |
| --- | --- | --- |
| `decision-support-overview.mp4` | Settings, Experimental features: turn on the decision support setup. Open it from the menu: the overview with three setups at different stages | 25–35 s |
| `decision-and-data.mp4` | Start a new setup: name the decision, target data, periods, organisation units, covariates, import; the data and where values are missing | 35–45 s |
| `evaluate-step.mp4` | The Evaluate step of an evaluated setup: the evaluation table, Compare forecasts, the selection bias box | 35–45 s |
| `create-prediction-setup.mp4` | Step 3: choose the best model, "Is it good enough?", name and create the prediction setup | 35–45 s |
| `new-evaluation.mp4` | New evaluation: dataset, modeling packages, the Model configuration menu (Tune automatically), a second configuration | 30–40 s |
| `masked-ranges.mp4` | New dataset with a masked range, then the dataset page listing it | 35–45 s |
| `selection-bias.png` | A benchmark with the selection bias box under the table | still |
| `import-progress.png` | Check data at facility level: "Fetching data for locations … of …" | still |
| `marketplace.png` | The model list of chap-marketplace.dhis2.org | still |

## Clips for 17 November 2026 (Modeling app 7.6, chap-core 2.8)

| File | Shows | Length |
| --- | --- | --- |
| `signal-review.mp4` | A prediction run with signals: the Signal review notice, Review signals, open one organisation unit to see the forecast with thresholds, approve it, then select by level and approve the rest. End on the counts on the run page | 30–45 s |
| `response-actions.mp4` | Edit a signal policy, type a response action for the highest level, save. Open the run's signal review and an organisation unit that reached that level: the action shows above the forecast | 20–30 s |

## Clips for "since September 2026" (Modeling App 7.1 to 7.6, chap-core 2.4 to 2.8)

Save in `material/releases/since-september-2026/src/videos/`. Signal review and response actions come from the 17
November deck and are not recorded again.

| File | Shows | Length |
| --- | --- | --- |
| `datasets.mp4` | Datasets page, New dataset: pick the target and two covariates and name them, run Check data and show the organisation units it would leave out, create it. Open the dataset: completeness per period. End on starting a backtest from it | 30–45 s |
| `benchmark.mp4` | Evaluate, Benchmarks, New benchmark on that dataset with three models (results run off camera). Open the finished benchmark, sort by a metric, download the CSV | 30–40 s |
| `baseline-comparison.mp4` | A finished backtest: metrics shown as improvement over the baseline model, then the forecast next to the baseline model's. End in Settings, Modeling defaults, picking the baseline model | 30–40 s |
| `signal-policies.mp4` | Create a signal policy with two levels and their colours, attach it to a prediction setup. Open a prediction run: signals and threshold lines on the charts, filter by signal level | 30–45 s |
| `monitoring.mp4` | A prediction setup with several runs: monitoring against the baseline model, completeness of the latest input data, a failed run and its logs | 30–40 s |
| `marketplace.mp4` | https://chap-marketplace.dhis2.org: models list, one model page (authors, version, Verified), benchmarks against the baseline model, the page that explains Verified. No local stack needed | 25–35 s |
| `blocks-gallery.mp4` | https://chap-sandbox.dhis2.org/blocks/: scroll the gallery, open one chart block and hover it. No local stack needed | 20–30 s |

## Prompt

```text
Record short demo videos of the DHIS2 Modeling app for release-notes slides. They play muted and on loop next to a few
bullet points, so they must explain themselves without sound.

Clips to make (file name: what it shows):
<paste the table rows for this release>

Setup
- Work in this repository (chap-frontend). Start a clean stack with `pnpm docker:e2e up --wait` (see docker/README.md),
  with a Chap Core image built from chap-core master so the new features are there. If an earlier stack is running,
  `pnpm docker:e2e reset` first: no leftover datasets, models, policies or jobs from other tests.
- Create only what the clips need, through the app or the Chap API: one small dataset (3 to 5 organisation units, a
  few years of data), one model, one signal policy with two levels (for example "Moderate" and "High"), one prediction
  setup, and one prediction run that raises signals in some organisation units and not in others. Clear, round names;
  no test names like "e2e-policy-123". Nothing else in the lists, so the viewer sees only what matters.
- Reuse the login and helpers from apps/modeling-app/e2e (auth.setup.ts, helpers/, alert-levels.spec.ts already clicks
  through signal policies and signal review). Put the recording script in apps/modeling-app/e2e/recordings/ and do not
  commit it unless asked; it is meant to be run again for the next release.

Recording (Playwright, Chromium)
- Viewport and video size 1280x800, light theme, browser zoom 100%. Hide DHIS2 header bars or banners that are not
  part of the app if they take space.
- Pace for a viewer, not a test: about 1.5 s between actions, 2 to 3 s on each result. Type with
  `pressSequentially(text, { delay: 70 })`. Scroll smoothly. No waiting on spinners in the final cut: wait off camera
  (start recording once the data is loaded) or trim.
- Show a pointer: headless video has no cursor, so inject a small dark dot with a soft ring that follows the mouse and
  briefly pulses on click. Move the mouse to each target over ~400 ms before clicking.
- Zoom in when typing or reading a detail: animate a CSS transform (scale about 1.6, origin at the element's centre,
  ~500 ms ease) on the app's root before typing into an input or when a small detail matters, hold, then zoom back
  out. Never zoom so far that the viewer loses where they are.
- Very little text: at most one short caption at a time, bottom left, white on dark at 85% opacity, 18 px, 3 to 6
  words in plain English ("Open the prediction run", "Approve one organisation unit", "Add a response action").
  Show each for its step only. No title cards, no intro or outro.
- Start on the page where the story starts and end on the result, held for 2 s, so the loop restarts cleanly.

Output
- Convert each recording to MP4: `ffmpeg -i in.webm -vf "fps=30,scale=1280:-2" -c:v libx264 -preset slow -crf 28
  -pix_fmt yuv420p -an -movflags +faststart out.mp4`. Trim dead time at the start and end (`-ss`/`-to`).
- Each file under 4 MB and under 45 s; if larger, shorten the clip or raise crf to 30.
- Save them under exactly the names above in
  ../learning-material/material/releases/<release>/src/videos/
- Watch each clip once at the end and fix anything that is too fast to follow, shows an error or a spinner, or shows
  data that is not part of the story. Report each file's length and size.
```
