# Session 1 rewrite: status

Last updated 2026-11-10 (evening). Session 1 was rebuilt from scratch to follow the webinar flow in the team's
"Chap platform work session running notes" (Google Doc `1Q7WI7xVJgRYTY1nv_vruCrQuCnvqwiqRShTi6s4-UjE`,
section "Suggested flow in the webinar, first thursday", Nov 9 entry). Everything below is committed and pushed on
`main` (the rewrite is `6091dd7`; later commits are listed under "Latest changes").

## Decisions this work rests on

- Terminology from the Nov 9 meeting: **modeling package** (was "model template"), **configured model**,
  **trained model**. Slides use these; one note says Chap's screens still say "model template".
  `chap-first-brain/Vault-overviews/terminology.md` has not been updated yet and still lists "model template"
  with "trained model" as unconfirmed. Worth flagging to whoever maintains the vault.
- Part 2 is called "Baseline models" (user's choice), so the deck names the baselines from the start rather than
  revealing the term afterwards as the doc suggested.
- Comparison with the baseline is taught the way chap-core does it (`chap_core/assessment/metrics/comparison.py`):
  skill ratio `1 − score / reference` for error scores; coverage uses a target (0.8 for the 10–90% band) and
  reports the distance to it.
- The hosted site stays at `/presentations/`; the repo folder is `material/`. In dev,
  `config/vite.all.config.ts` rewrites `/presentations/…` to `material/…`.

## Latest changes (2026-11-11)

- The backtest slides ("How a backtest works", "Reading the evaluation plot", "Good and bad") moved from Part 2 to
  the end of Part 1, before its questions, so the deck shows how a model is tested before the baselines. The goals on
  slide 2 follow the new order, and the evaluation plot's lede names seasonal shift persistence as a baseline model.
  The practice set moved "Try it: good and bad forecasts" and its two questions to Part 1 the same way.
- Slide 5 and the practice no longer say a configured model "looks N months back": how far back the data goes is
  not part of the configured model.

## Latest changes (2026-11-10, after the rewrite)

Newest first. `git log --oneline 6091dd7..main -- material/presentations/session-1 packages/deck packages/teaching` shows them all.

- Webinar feedback (`845a7ea`): slide 5 starts from the trained model and steps back to the configured model and
  the modeling package; the stages demo uses `ewars_template`'s real options (n_lags, precision, region_seasonal)
  with chap-core's default configuration; baseline quiz question 2 is concrete (35 vs 30 cases, id `s1-base-4`);
  the RMSE demo keeps a fixed bar scale; the log-scale slide shows a small and a large district side by side;
  "The best of many" and its take-home point are removed.
- Live responses (`2f03c6c` … `08d1fc9`, merged as PR #3 and #5): the quizzes run live. `LivePoll` shows a question
  with live totals and a QR code, phones follow the presenter, `LiveJoin` opens the session, and it ends with two
  feedback questions. Answers go through the answers service (live codes `LIVE-…`) and show on
  `for-trainers/quiz-results` per live code. See `.claude/skills/live-responses`. `pnpm dev --host` puts the wifi
  address in the QR codes.
- Vercel hosting is removed (`df27527`); the site deploys to NREC only.

- Slide 2 (goals) and slide 3 (how the sessions work) now reveal one point per "Next point". Slide 3 became
  bullet points (`Points`) instead of three cards. `Goals` in `packages/deck` got an optional `step` prop; without
  it, it behaves as before (used that way in `metrics-together`).
- Slide 5: configuring a model is now described as choosing covariates and hyperparameters (examples match the
  slide 6 demo: rainfall and temperature, lasso penalty). "How many months back to look" was dropped, since
  training history is a property of the dataset, not the model. A definition box saying so appears as a fifth
  step. Fits at 1280×720 with the box ending at the fold; shorten if anything is added.
- Slide 13 ("How do they actually predict?"): bigger chart. The rule list column is narrower (`.split-rules` in
  `packages/teaching/src/evaluation.css`), the chart takes 1.8 of 2.8 parts of the middle, and its height is 340px
  (was 280). The slide still scrolls slightly at 720px, as before, because the forecast box in the right column
  sits at the fold.
- Vault check (2026-11-10, branch `fix/persistence-baseline`): the fourth baseline was wrong. chap-core's built-in
  baselines are seasonal shift persistence, seasonal median, global median and **persistence**; the "naive model"
  (`chap_core/predictor/naive_estimator.py`) is a legacy estimator, not a baseline. `baselines.ts` now implements
  persistence after `chap_core/models/builtin/persistence.py` (last value as median, spread from centred log
  differences over the same horizon, widening with the horizon) and the naive model is gone everywhere: the worked
  example, the "Good and bad" gallery (tile "A step behind", persistence on 2025), quiz `s1-base-3`, the RMSE
  presentation's trap slide (now global median vs persistence on 2024: MAE 52 vs 67, RMSE 88 vs 90) and the
  metrics-together coverage sentence (persistence ties global median on 2025 coverage, 83%).
- Same branch: the trained model is what makes the forecast (slide 5, stages demo, new quiz `s1-term-4`); the
  mechanistic / "calibration" point on slide 7 and quiz `s1-term-2` are removed (the word came from the Nov 9 running
  notes: "calibration is training"); "See it in Chap" is gone from the last slide. Still mentioning mechanistic
  models: the "Transmission model" example package in the stages demo (`stages.ts`), and the practice set's question
  about calibrating a mechanistic model. Decide whether those go too.
- Baselines: persistence (seasonal shift persistence) is the fourth baseline, not the naive model (commit `d0de7f8`).
- Terminology: the deck deliberately proposes "modeling package" even though the vault still says "model template".
  No need to flag it again.

## What exists now

Layout: `material/presentations/session-1/` (collection "Presentations", slug `session-1`, 36 slides, 45 min).

- `src/slides.tsx`: the deck. Parts: What is a model? · Baseline models · Metrics. Intro has goals and a
  "How these sessions work" slide (weekly, site, practice set).
- `src/questions.ts` + test: three quiz sets (`TERMINOLOGY_QUESTIONS`, `BASELINE_QUESTIONS`, `METRIC_QUESTIONS`,
  ids `s1-term-1` …) plus `FEEDBACK_QUESTIONS`. One question per slide, via `LivePoll`.
- Reused from `material/metrics/metrics-together`: "Better than the baseline?" (SkillTable).
- "Take home" keeps that exact title: `material/for-trainers/your-data` reuses it by title.

New views in `packages/teaching` (each with a pure `.ts` module and vitest tests):

| View | File | What it shows |
| --- | --- | --- |
| `ModelStages` | `ModelStages.tsx`, `stages.ts` | Package → configured → trained → forecast, three example packages; regression choices are clickable and rename the configured model as chap-core would |
| `HowSamplesAreMade` | `SamplingViews.tsx`, `sampling.ts` | How seasonal shift persistence turns the last month into 100 samples and a band, following chap-core's built-in exactly (ratios, `SAMPLE_LEVELS`, clamp at 0) |
| `ChapEvaluationPlot` | `ChapEvaluationPlot.tsx`, `chapEvaluation.ts` | The modeling app's own `ComparisonPlot` (chap-blocks) on the synthetic backtest, with a plain-English legend. Chart height is forced to 250px in `chap-evaluation.css` to fit a slide |

`packages/teaching/src/baselines.ts` follows chap-core's four built-in baselines (only quantile-interpolation and
single-location simplifications). The numbers quoted in the metrics presentations are checked by
`packages/teaching/src/__tests__/metrics.test.ts`.

Deck features added in `packages/deck`:

- Reveal steps: a slide sets `steps: n`; `content` receives `{ step }`; `Points` (bullets) and `Reveal` (any
  children) show items one by one. Arrows, page keys and space walk through steps before changing slide;
  the URL is `#/<slide>/<step>`; the footer shows step dots. Used on slides 2, 3, 5 and 7.
- Arrow up / down move between slides like left / right.

## Verified

- `pnpm check` green (typecheck, lint, 115 tests, all builds, site assembly).
- Slides screenshotted at 1280×720 with headless Chrome (title, goals, format, stages demo, points slides,
  quiz, evaluation plot, sampling demo, RMSE, how Chap compares): all fit or scroll only slightly.
  Not yet checked at phone width.

## Open items, in rough priority

1. ~~Save the quiz answers.~~ Done: the live quizzes save through the answers service and show on
   `for-trainers/quiz-results`. The service must run next to the site for that (see `server/quiz-api/README.md`).
2. ~~**Practice set.**~~ Done 2026-11-10: `session-1-practice` now follows the deck's three parts with its demos
   (`ModelStages`, `HowRulesPredict`, `HowSamplesAreMade`, `BacktestGallery`, `MetricPlayground`) and twelve
   questions; the retired questions keep their text in `RETIRED_QUESTIONS` so saved answers still read.
3. **Doc's own todos** that the slides answer with our wording, to confirm with the team: why packages exist
   (slide "The steps you do not see", last point), why samples are needed (slide "A baseline still has to give a
   band", lede), why metrics rather than plots (slide "What a metric is").
4. **Slide 15 legend**: the last "how to judge" line sits just below the fold at 720px. Shorten or move into the lede.
5. **Reused SkillTable slide** says "Pick the reference" in its lede; fine for a demo, but check it reads well in
   the Session 1 context. ("The best of many" is no longer reused.)
6. **Phone width** (≤760px) pass on the new views.
7. **Next session** idea from the doc: the full evaluation flow and what can go wrong (a bad model can beat the
   best baseline by chance; what to do when results are bad; can you know one model is better?).
8. The site URL doubles up as `/presentations/presentations/session-1/` because the host serves the site under
   `/presentations/`. Changing it means changing the server directory in `climate-sre`.

## How to run

```sh
nix-shell --run 'pnpm dev'        # shell.nix is local (gitignored): node 22, pnpm, git
# http://127.0.0.1:5190/presentations/presentations/session-1/
nix-shell --run 'pnpm check'
```

Screenshot a slide (step 2 of slide 5 shown):

```sh
google-chrome --headless=new --disable-gpu --hide-scrollbars --window-size=1280,720 --virtual-time-budget=6000 --screenshot=/tmp/s5.png 'http://127.0.0.1:5190/presentations/presentations/session-1/#/5/2'
```

Fetch the latest notes as text:

```sh
curl -sL 'https://docs.google.com/document/d/1Q7WI7xVJgRYTY1nv_vruCrQuCnvqwiqRShTi6s4-UjE/export?format=txt' -o notes.txt
```
