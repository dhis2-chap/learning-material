# Recording the guided setup clips

Clips for the deck `material/presentations/guided-setup` ("A guided setup in the Modeling App"). They show the
prototype on the chap-frontend branch `eas/feat/clim-1752-modeling-workflow` (not released). Each clip plays muted
and on loop next to three or four points that the presenter reveals one at a time.

## The local stack

The clips were made against the Modeling App dev server (localhost:3000), DHIS2 at localhost:8090 (demo data for Lao
PDR) and a local chap-core on master at localhost:8000. The app branch calls `/v1/crud/alert-policies` and
`/v1/crud/alerts`, so the chap-core it talks to must serve those (chap-core's `refactor/clim-1560-signal-terminology`
renames them). CHAP-EWARS Model is tagged "Deprecated" in that server's model picker; it is used anyway, with its
details pane kept off camera.

## Prompt

Paste into Codex (or Claude Code) started in `/Users/edvin/devotta/chap/chap-frontend`.

```text
Record short screen videos of a prototype in the DHIS2 Modeling App, the "Guided setup", for a training deck. Each
video plays muted and on loop next to a few bullet points while a presenter talks. Without sound, each one has to be
easy to follow: one thing per clip, a calm pace, and one example that runs through all the clips, from DHIS2 data to
reviewed signals.

THE APP
- The Modeling App dev server runs at http://localhost:3000, from /Users/edvin/devotta/chap/chap-frontend on branch
  eas/feat/clim-1752-modeling-workflow (HEAD 4881c8d0). First read docs/modeling-workflow-proposal.md and
  apps/modeling-app/src/pages/GuidedSetupPage/. The doc is a day behind the code. #/guided now opens an overview,
  "Your setups". Evaluate has an "Evaluation setup" card, a "Hyperparameters" select per model and a box listing
  failed models. On Promote, Signals and DHIS2 output are optional. The sidebar group is called "All tools".
- The flow: overview "Your setups", then 1 Data, 2 Evaluate, 3 Promote and 4 Predict, under a stepper. Exact labels,
  data-test selectors and waits are in the code. apps/modeling-app/e2e/guided-setup.spec.ts walks the whole path.
  apps/modeling-app/e2e/alert-levels.spec.ts clicks through signal policies and signal review.
- Log in on the app's own form ("Please sign in"): Server http://localhost:8090, Username admin, Password district.
  Or use apps/modeling-app/e2e/auth.setup.ts with E2E_DHIS2_BASE_URL=http://localhost:8090 E2E_DHIS2_USERNAME=admin
  E2E_DHIS2_PASSWORD=district. Its default user is "system", which would show as the reviewer.
- DHIS2 (localhost:8090, demo data for Lao PDR) reaches a local chap-core at http://localhost:8000 through its route
  "chap". GET requests to http://localhost:8000 need no login, for example /v1/crud/datasets and /v1/jobs.

GUARDRAILS
- In chap-frontend: do not change tracked files, stash, pull, switch branches or commit. Add only untracked files,
  in apps/modeling-app/e2e/recordings/, with raw videos and frames in apps/modeling-app/e2e/recordings/raw/. Write a
  plain Node script that uses Playwright's chromium.launch and browser.newContext({ viewport: { width: 1280, height: 800
  }, recordVideo: { dir, size: { width: 1280, height: 800 } } }). Do not write a *.spec.ts file: `pnpm e2e` would
  run it.
- Do not start, stop, reset or rebuild any Docker stack (no `pnpm docker:e2e`), switch branches in chap-core, or run
  migrations.
- Do not delete or change anything you did not create. Do not import anything into DHIS2, on camera or off.

FIRST
1. `curl -s -o /dev/null -w '%{http_code}' http://localhost:8000/v1/crud/alert-policies` must print 200. If it
   does not, stop and tell the user. Their chap-core is on a branch that renamed signal policies, so this app
   cannot show signals.
2. Ask the user two things, and do the off-camera preparation while you wait for the answers:
   (a) May you delete the leftover datasets on the overview ("New evaluate page", "Test dataset", "test new", "E2E …")
       for a cleaner overview? If yes, delete them before recording. #/guided then opens the import form directly.
   (b) CHAP-EWARS Model is tagged "Deprecated" in the model picker on this server. May it be the promoted model on
       camera? (Plan below: yes, with its details pane kept off camera.)

THE EXAMPLE
- Dataset, imported on camera: "Dengue monthly 2020-2024", period type Monthly, Jan 2020 to Dec 2024, organisation
  units by level "Province" (18 provinces with data). Keep all four prefilled columns and pick these DHIS2 data items:
  disease_cases: search "NCLE:", pick "NCLE: 7. Dengue cases (any)"
  rainfall: "CCH - Precipitation (CHIRPS)"
  mean_temperature: search "CCH - Air temperature", pick "CCH - Air temperature (ERA5-Land)"
  population: search "LSB: Population", pick "LSB: Population (Estimated-single age)" (not "X_DELETE_…")
  The models below need population. guided-setup.spec.ts removes that column only because its own test instance has
  no population data. There is no dengue data after Dec 2024, so never pick a later period.
- Models, evaluated once with the default evaluation setup (3 periods ahead, 7 splits): CHAP-EWARS Model (about
  1.5 min) and Rwanda SARIMAX Model (about 40 s). Add Rwanda Random Forest Model as well: it failed after about 25 s
  on similar data, which shows the failed-model box. If it succeeds, leave the failure part out. Type in "Search
  models" to find them. Avoid HMC Model (16 to 19 min), Monthly CHAP-EWARS model, Monthly Deep Auto Regressive and
  "Naive model used for testing". Never evaluate the same model twice on this dataset: every run adds a row to the
  results. Baseline models are never picked. Chap runs them itself and compares with "Seasonal shift persistence".
- The model to promote: the one ranked first on the Promote page (tag "Best <metric>") that answers Yes to both
  checks. If none does, stop and ask the user. Setup name "Dengue forecast".
- Signal policy, created off camera before promote-setup: All tools > Signal policies > "New policy". Name it
  "Dengue response", with two levels. Level "Moderate": the percentile strategy, Percentile (%) 50, Min. probability
  50%. Level "High": the percentile strategy, Percentile (%) 90, Min. probability 50%. Give each level an import code
  (1 and 2). Thresholds cannot be edited later.
- Prediction runs, with these last training periods: Sep 2024 (recorded in predict-run), then Oct, Nov and Dec 2024
  off camera. Each run forecasts 3 months. A run is scored against the baseline once a later run brings in the real
  numbers. After the Dec run, expect 3 blue dots in monitoring, at Sep, Oct and Nov 2024. The Dec run gets none.
- Test the signal policy before recording promote-setup. Promote off camera with the policy, make one run with Sep
  2024 and open "Review signals". You need at least two provinces whose highest signal is Moderate, at least one
  whose highest is High, and some with none. The "Select by level" buttons appear only while both levels are pending,
  and predict-review approves one Moderate province first. Then delete that run, the prediction
  setup and, if the mix was wrong, the policy. Recreate the policy with other percentiles if needed, and record
  promote-setup and predict-run on the clean setup.

CLIPS, in the order to record them (file name, length: what it shows). Rehearse each clip up to its irreversible
click (Create dataset, Evaluate N models, Save, Promote model, Run prediction) and click it only once, in the final
take. If a retake needs that click again, first delete what the earlier click created.

1+2. One take, cut into two files at "Selected: 1 level".
  data-import.mp4, 25-35 s: starts on the import form "Import data from DHIS2" (the overview clip ends on "Start a
  new setup"). Type the dataset name, keep Monthly, set "From period" Jan 2020 and "To period" Dec 2024. Click
  "Select organisation units", pick level "Province" and click "Confirm Selection". End on "Selected: 1 level" under
  Organisation units.
  data-columns.mp4, 35-45 s: the four prefilled columns with "Read by N models". Pick the DHIS2 data item for each,
  with "Model support" in view, and point at its count. Click "Create dataset". Cut the import wait. End on the
  Evaluate step, with Data ticked in the stepper.
3. evaluate-models.mp4, 30-40 s: the "Evaluation setup" card in passing. "Select models"; click Rwanda SARIMAX
  Model's name to show what it uses (not CHAP-EWARS Model, whose details say Deprecated). Tick the three models,
  then "Use selected models (3)". The rows show "Hyperparameters: Default hyperparameters". Click "Evaluate 3
  models". End on "3 models running" (cut any spinner).
4. evaluate-results.mp4, 30-40 s, once all jobs are done: "Results for 3 periods ahead · 7 splits", compared with
  the baseline, green and red cells. Hover one metric's info icon. Untick and tick "Compare with baseline". If a
  model failed, point at the "N models failed" box with its name; do not open "View logs". End with the pointer on
  "Promote" in the row of the model you will promote. If the Actions column is off screen, scroll the table's own
  container to the right; the Model column stays put.
5. evaluate-hyperparameters.mp4, 25-35 s: "Select models", tick CHAP-EWARS Model (tagged "Evaluated"), then "Use
  selected models (1)". Open its "Hyperparameters" select: "Default hyperparameters", the disabled "Tune
  hyperparameters automatically (coming soon)" and "Set your own hyperparameters…". Choose the last one. Type a
  "Configuration name" such as "Longer lag", change n_lags, then "Save". End on the new configuration selected in
  the row. Do not evaluate it. Afterwards click "Remove" on the row. (Rwanda SARIMAX and Random Forest have no
  options to change.)
6. evaluate-setup.mp4, 25-35 s: click "New evaluation setup" to open the "Backtest parameters" form. Change
  "Forecast periods" from 3 to 6, then "Use these settings". Show the "New setup · 6 periods ahead · 7 splits" row and
  "No results for the new setup yet", then click "Discard". End on the list of setups.
7+8. One take on the Promote page, cut into two files where "Signals (optional)" comes into view.
  promote-checks.mp4, 35-45 s: click "Promote" in the row. "The model to promote" appears. Zoom on "Does it beat a
  simple baseline?" (answer and bar), then on "Is it right about how sure it is?". Scroll to "What it predicted, and
  what happened". Switch "All locations" to one province where the orange line mostly sits inside the band;
  "All locations" sums every province, and its count can disagree with the check above. Hover the chart. End on
  "What happened was inside the predicted range in X of Y periods".
  promote-setup.mp4, 30-40 s: under "Signals (optional)", pick "Dengue response" in "Signal policy"; its level tags
  appear. Under "DHIS2 output (optional)", switch "Set default import mapping" on, then off. Under "Name and
  promote", select all of "Setup name" (it holds the dataset name) and type "Dengue forecast". Click "Promote
  model". End on the Predict step with Data, Evaluate and Promote ticked (Predict is never ticked).
9+10. One take, cut into two files when the run page has loaded.
  predict-run.mp4, 30-45 s: Predict step with no runs ("No predictions yet", "Go to last run" disabled). Click "Run
  prediction". The box lists the model and "Dengue response (raises pending signals for review)". Pick Sep 2024 as
  the last training period and click "Run prediction". Back on the step, the run is Running, then (cut) Success.
  Click "Go to last run" and end on the forecast tiles per org unit. The sidebar collapses by itself on these
  pages; leave it collapsed.
  predict-review.mp4, 30-40 s: on the run, the "Signal review" notice and "Review signals". Expand one province to
  see the forecast and thresholds behind its signals, then "Approve" a province whose highest signal is Moderate.
  Under "Select by level" click "High", then "Approve selected". End on the review counts.
11. predict-monitoring.mp4, 20-30 s, after the Oct, Nov and Dec runs: on the Predict step, "Model performance
  monitoring" with grey "Evaluation splits", blue "Prediction runs", the "Prediction trend" and the "Better than …"
  and "Worse than …" bands. Hover the Oct or Nov blue dot (the Sep dot sits on a grey one). If fewer than 3 blue
  dots show, report it.
12. overview.mp4, 20-30 s, last: "Your setups" with "Dengue monthly 2020-2024" tagged Predicting. Point at the stage
  tags. Click "Continue" on the example: it lands on Predict, with Data, Evaluate and Promote ticked. Click "All
  setups" to go back, and end with the pointer on "Start a new setup" without clicking it.

RECORDING
- 1280x800 viewport and video, light theme, browser zoom 100%. Below 1100 px, the Data step's "Model support" panel
  drops under the form.
- Show the real app with the DHIS2 header. Dismiss the alpha banner before recording: in an init script, set
  localStorage "chap-modeling-app:hide-reporting-bugs-warning" to {"value":true,"dismissedAt":"<now, ISO>","version":"1"}.
  Hide the React Query Devtools button at the bottom right (dev server only) with injected CSS. Inject nothing else
  besides the pointer and the captions: no fake top bars, step pills or frames.
- The page itself does not scroll. The content scrolls inside the #main-layout element; scroll it smoothly.
- Pace for a viewer, not a test: about 1.5 s between actions and 2 to 3 s on each result. Move the mouse to each
  target over about 400 ms before clicking. Some fields are prefilled ("Setup name", "Forecast periods"): select all
  with Meta+A, then type with pressSequentially(text, { delay: 70 }).
- Headless video has no cursor. Inject a small dark dot with a soft ring that follows the mouse and pulses on click.
- Zoom when typing or when a small detail matters (the two checks, a tag, a count). Animate a CSS transform on the
  app's root: scale about 1.6 around the element's centre over about 500 ms, hold, zoom back out. Never zoom so far
  that the viewer loses their place.
- At most one caption at a time, bottom left, white on dark at 85% opacity, 28 px (the clip shows at about 0.6x on a
  slide), 3 to 6 plain words. Examples:
  "Start a new setup", "Pick the DHIS2 data", "Compared with a simple baseline", "Is it right about how sure it is?",
  "Review the signals". Use Chap's words: Chap (not CHAP, except in model names such as CHAP-EWARS), evaluation (not
  benchmark), signals (not alerts). Captions say what happens on screen and never call a model good. No title
  cards, intro, outro or second line.
- No spinners or job waits in the final cut. Jobs (import, evaluations, prediction runs) take seconds to minutes,
  and pages need a few seconds to settle (Promote with its chart about 5 s, Predict about 8 s). A Playwright video
  cannot pause, so note timestamps and cut the waits out (see OUTPUT).
- Start where the story starts. End on the result, held 2 s, so the loop restarts cleanly.
- Lessons from the first review: hold the unzoomed page 1-1.5 s before the first zoom and whenever a new page opens.
  Centre each zoom on the whole element, so no label, name or button is cut at the edge, and zoom less if it does not
  fit. Animate every zoom in and out, without bouncing out and back in. Zoom out and keep the pointer still before a
  cut. Park the pointer beside text, not on it. Reach a chart point from outside the plot so no other tooltips flash.
  Change years in period pickers with the visible arrow. Type in "Search models" so test models stay out of the list.
  Keep raw technical text out of zooms (error command lines, Version/Commit, the "Outbreak detection" metrics table:
  collapse it).
- Use the example's own names on camera. Keep the leftover test names off screen where you can. The case numbers
  come from a DHIS2 demo database, so never caption them as real.

OUTPUT
- Use /usr/local/bin/ffmpeg (7.1, with libx264). Do not install anything.
- Convert and trim: ffmpeg -i in.webm -ss <start> -to <end> -vf "fps=30,scale=1280:-2" -c:v libx264 -preset slow
  -crf 28 -pix_fmt yuv420p -an -movflags +faststart out.mp4
- To cut a wait out of the middle, join the parts in one pass, for example: ffmpeg -i in.webm -filter_complex
  "[0:v]trim=0:12,setpts=PTS-STARTPTS[a];[0:v]trim=95:118,setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1:a=0,fps=30,scale=1280:-2[v]"
  -map "[v]" -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -an -movflags +faststart out.mp4
- Keep each file under 4 MB and 45 s; the learning-material check fails over 4 MB. If a file is larger, shorten it
  or raise crf to 30.
- Save only the final .mp4 files, named exactly as above, in
  /Users/edvin/devotta/chap/learning-material/material/presentations/guided-setup/src/videos/ if that folder exists.
  Otherwise use apps/modeling-app/e2e/recordings/out/ and say so. Never put .webm files or frames under
  learning-material, and do not commit there.
- Check every clip: extract one frame a second (ffmpeg -i out.mp4 -vf fps=1 frames/%02d.png) and look at them in
  order. Fix anything too fast to follow, any error, spinner or test name on screen, and anything not part of the
  story.
- Report per file: length, size, what it shows, and anything you could not record and why. Also list what you
  created on the server (dataset, configured model, signal policy, prediction setup, runs) so it can be cleaned up.
```
