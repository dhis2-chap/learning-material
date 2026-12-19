# Chap presentations

Interactive training and capacity-building presentations for Chap, built as small React apps from the
chap-blocks UI. Presentations are grouped in collections (presentations, guides, quizzes, ...): one presentation is one
folder in `material/<collection>/`. The public site shows collections as folders, with search and audience and
level filters. It is mainly where the team finds material; everything on it is public.

## Layout

| Path | What it is |
| --- | --- |
| `material/vocabulary.yaml` | The allowed audiences, levels, kinds (slides, practice, guide, tool), delivery modes and data sources. Add a value here before using it |
| `material/<collection>/collection.yaml` | A collection's title, description and `order` on the site |
| `material/<collection>/<slug>/` | One presentation: `presentation.yaml` (who it is for, level, duration, `kind`, `topics`, ...), `src/slides.tsx` (the content), `src/main.tsx`, `src/chap-data.ts` and `src/data/chap.json` (what it takes from Chap) |
| `material/research/<slug>/` | One research note: early results of the team's research, laid out as a short paper. `kind: research-note`, `data: research`, and a `research` block in `presentation.yaml` that pins the code commit and the data version it shows; see "Research notes" |
| `material/topics/<slug>/` | One topic, a hub for one thing the team works on: `topic.yaml` (summary, status, links to Jira epics, slides, documents, code), `topic.md` (a short text: what it is, where we are, how to contribute) and `assets/` (images for the text). Served at `/topics/<slug>/`, links first, with the presentations whose `topics` name it |
| `material/series/<slug>/` | One series, material taken together (a webinar series, a workshop): `series.yaml` (title, summary, `when`, links) and `series.md`, the page, written by hand: a heading per session with its date, a few lines, what to do first, `{{material <slug>, <slug>}}` where its cards go, and `{{recording <url>, <title>}}` for a recording kept elsewhere. Served at `/series/<slug>/` |
| `packages/deck` | The common look: `Deck`, slide blocks (`TitleSlide`, `SectionSlide`, `Heading`, `Cards`, `Goals`, `Takeaways`, `Quiz`, `LivePoll`, `LiveJoin`, `LiveJoinedCount`, `LiveLeaderboard`, ...), `theme.css`, `takeSlides` and `reuseSlides`, `createSharedState`, and the export to PDF and PowerPoint (`Export.tsx`, `exporting.ts`, `?export`) |
| `packages/data` | One data format for synthetic and Chap Core data, the synthetic example, the Chap loader, saved Chap data (`defineChapData`, `readChapData`), the shared Chap dataset (`CHAP_REQUESTS`, its snapshot in `src/data/chap.json`, `ChapDataProvider`, `useChapData`) and the data switch (`DataSourceProvider`, `DataSourceButton`, `useCaseSeries`, `useDataset`) |
| `packages/slides` | The slide library: stand-alone slides (`latestForecast`, `backtestAgainstActual`, `modelsByCrps`, `alertsRaised`, ...) that show the Chap data saved with the presentation they are in. Browse them at `for-trainers/slide-library` |
| `packages/teaching` | Teaching logic and views reused across sessions: the four baselines, backtest and metrics, template playground |
| `server/quiz-api` | The answers service behind `/quiz-api`: saved `Quiz` picks (a `Quiz` with an `id`), read on `for-trainers/quiz-results`, the thumbs and comments readers leave under each slide (read there too), and live answers from phones (`LivePoll`, codes `LIVE-…`) with the live quiz leaderboard. Node + SQLite, insert-only, deployed next to the site |
| `vendor/chap-blocks` | Git submodule, pinned. Its `packages/*` are workspace packages (`@chap-blocks/ui`, `api`, `core`, `runtime`, `modeling`) |
| `templates/presentation` | What `pnpm new` copies |
| `i18n/` | `en.pot`, the text to translate of all learning material (written by `pnpm i18n`), and `<lang>.po`, the translations, kept in step with Transifex by `pnpm translations:sync`; see "Translations" |
| `templates/topic` | What `pnpm new:topic` copies |
| `.claude/skills/new-presentation` | The skill for writing a tailored presentation |
| `.claude/skills/live-responses` | The skill for live quizzes, polls and feedback answered from phones through a QR code |
| `.claude/skills/translate` | The skill for translating the material into a language with agents (`scripts/translate.mjs`, a glossary a language), uploaded to Transifex unreviewed |

## Rules

- Never edit `vendor/chap-blocks`. Change chap-blocks in its own repository, push, then `pnpm blocks:update`.
- Every presentation has a `presentation.yaml` that uses only values from `material/vocabulary.yaml`; `pnpm check`
  fails otherwise. Slugs are unique across collections. To tailor material to a new group of people, add the
  audience to the vocabulary, then tag the presentations that fit it.
- A topic owns only its own short text, links and `assets/`. Never list presentations in `topic.md`: set
  `topics: [<slug>]` on the presentation instead, and the topic page lists it. A series is the
  opposite: its `series.md` lists its material with `{{material <slug>}}` lines, in order, and a presentation does
  not name its series. Write session headings as "Session 1, 12 November 2026" and use only dates and times the user
  gave; "Topic to be announced" until a session is decided. Link what lives elsewhere (Jira epics,
  slides, documents, user stories, code) from `topic.yaml`, Jira by key, the rest by url, each with a `kind` from
  `material/vocabulary.yaml`. Keep `topic.md` under about 150 words and date "Where we are": status, decisions and
  open questions belong in the Jira epic, so the page does not go stale. Links go only to places the site's readers can
  open; `pnpm check` rejects the `private-links` in the vocabulary (chap-first-brain among them). What a topic needs
  from the vault is copied into `assets/` if it can be public, with no personal names, else left out.
- Build on what exists. Use the deck blocks and `theme.css` classes before writing new markup or CSS. Put slides from
  the library in with `reuseSlides([latestForecast], part)` (import `@learning-material/slides`), and slides from
  earlier presentations by title with `takeSlides(session1, ['Take home'], part)` (import `{ presentation as
  session1 }` from `@learning-material/<slug>/slides` and add `"@learning-material/<slug>": "workspace:*"` to
  `package.json`), instead of copying. Copy each title exactly from the `title:` of the slide object in that
  `slides.tsx`; a wrong one fails with the list of titles it has. Every `slides.tsx` exports `presentation`; a slide with a `LivePoll` lists its question in
  its own `live`, so the question comes with it. `takeSlides` fails on a title that is gone, and `pnpm check` names a
  `@learning-material/<slug>` import missing from `package.json`. A slide that more
  than one presentation wants goes into `packages/slides`: it reads its data with `useChapData()`, never from a closure
  or `SYNTHETIC_*`, so it shows the snapshot of the presentation it is in. A view (no title, no slide text) used by
  more than one presentation goes into `packages/teaching`.
- Data in new material comes from an actual Chap Core server, fetched with the generated client and saved per
  presentation, never made up; see "Chap data" below. Research notes are the one exception: they show the results of a
  published study, pinned to its code and data (see "Research notes"). It is either the shared dataset (`CHAP_REQUESTS` from
  `packages/data`), the presentation's own requests, or both, and always saved in the presentation's own
  `src/data/chap.json`, so a later change to the shared data or the server never changes material already made.
  Synthetic, invented or outside data only when the user explicitly asks for it and clears it: then add
  `custom-data: "<what data, why, who cleared it>"` to `presentation.yaml`. `pnpm check` fails for new material that
  has no `src/chap-data.ts`, no snapshot saved from Chap, says `data: synthetic` or imports `SYNTHETIC_*` without it,
  and reviewers check that line before approving. Never write `custom-data` without the user's go-ahead.
  Material made before this rule is listed under `before-chap-data` in `material/vocabulary.yaml` and keeps its
  synthetic data (`SYNTHETIC_DISTRICT`); do not add new material to that list. Slides that read
  `useCaseSeries()` / `useDataset()` must work for any dataset: guard for too little data and non-monthly periods.
- Slide `content` is a render function called by the deck, not a component: never call hooks in it directly.
  Put hooks in a component and render `<MySlide />`.
- Every view imports its own CSS (packages declare `sideEffects`, so a CSS import in a barrel `index.ts` is dropped).
- On export (PDF, PowerPoint) every slide is drawn at once, at its last step, on a 1280 × 720 page. A block that talks
  to a service when shown, plays, or shows what this browser saved checks `useExporting()` and shows a still version
  then, as `LivePoll`, `Quiz` and `Video` do. Check a new kind of slide with `pnpm export <slug>`.
- Never put tokens in code, `.env` files that get committed, or `VITE_*` variables. The Chap token lives in each
  person's uncommitted `.env` (`CHAP_TOKEN`), read only by `pnpm snapshot` and the dev proxy. In the browser, tokens are typed into the
  data switch (session storage) and live only in the browser session.
- Facts about real Chap software come from its code, never from memory: a package's options and defaults from its
  `MLproject` and `../chap-core/config/configured_models/`; how a baseline forecasts or makes samples from
  `chap_core/models/builtin/`. When the deck reimplements a baseline, compare its output with chap-core's on the same data.
- Slides say one thing each. Cut what does not carry the idea: no "what it is today / where it is used" filler,
  no extra discussion questions, no cards or notes about work done in this repo ("already used in these learning
  materials"). When in doubt, leave it out; the user cuts such things every time.
- Titles are plain and descriptive, the way a colleague would say them: "Mockups of a possible flow", "Overview of
  changes and questions to you". Not rhetorical pairs ("What would change, and what we ask you") or teasers ("How it
  could look"). Do not overstate feedback ("quite advanced", not "very advanced").
- A proposal deck presents ideas, not decisions: say that they come from internal discussions and that the team wants
  feedback and to develop the changes together with the audience. Mockups are called mockups, not designs.
- Lists and cards in a live deck appear one item at a time (`steps` with `Points` or `Reveal`); the presenter steps
  through them with the arrow keys. Make this the default, not something to add on request.
- All text on a slide is large enough to read when the deck is presented, on a projector or a shared screen: also
  axis labels, legends, captions, table cells and notes. If the text does not fit at that size, cut text or split the
  slide; do not shrink it.
- Before a deck is shown, have a fresh subagent that sees only the slides and chap-first-brain review it for wrong or
  disputable statements, terminology and tone (the "Check against chap-first-brain" step in the `new-presentation`
  skill). The first such review found a wrong baseline, a word the team does not use and an inconsistent claim about
  which model makes the forecast.
- Use Chap's terminology (see "Knowledge" below). Plain English, short sentences, no jargon a district health
  officer would not know without explaining it.
- Run `pnpm check` after a functional change. Test logic (data conversion, metrics, scripts), not markup.
- The repository is public, and so is everything committed to it: no tokens, personal details, private links or
  material from chap-first-brain. Do not change visibility, publish packages or add domains without the user's
  go-ahead.
- Two licenses: the material (text, figures, images and videos in `material/`) is CC BY 4.0
  (`LICENSE-CC-BY-4.0`), and the code is GPL-3.0 (`LICENSE`), including the code that draws the slides. Only put in
  material that can be shared under CC BY 4.0. Say where a screenshot of other software or data from another source
  comes from; it keeps its own terms.

## Research notes

`material/research/` holds research notes: early results of the team's research, shown as they come, for the team
and anyone following the work. A note is not a lesson. It reads like a short paper: the question, findings in brief
(with numbers and intervals), the method, one slide per result, threats to validity, next steps, data and code, and
versions. It says on its title slide that it is an early result, not peer reviewed. Readers comment under each slide.

- **Its numbers come from the study, not from Chap.** The study's own repository exports what the slides draw into
  `src/data/results.json`; the slides only draw it, never recompute it, and every number in the text is read from it.
  Keep the export small (under about 100 KB).
- **It is pinned.** `presentation.yaml` has `kind: research-note`, `data: research` and a `research` block: `status`
  (from `research-status` in the vocabulary), `version`, `date`, `code` (the study's repository at the commit the
  results came from, a GitHub tree url with the full hash) and `data`
  (`https://chap-sandbox.dhis2.org/research-data/<slug>/v<version>/`). `pnpm check` enforces all of it, and that
  nothing outside `material/research/` says `data: research`.
- **New results are a new version.** Bump `version`, add a row to the note's versions slide, export again from the new
  commit and publish the data under the new version's folder. Older data folders stay, so an old link keeps working.
- **Its data is public and stays.** The data behind a version (the study's inputs to its figures, small enough to
  download) is attached to a GitHub release of the study's repository and copied to the host, at
  `/mnt/data/www/research-data/<slug>/v<version>/`, by someone with SSH access (as for static files in the
  chap-sandbox README). Only data that may be public, and code that is public.
- A note can reuse the method slides of other presentations with `takeSlides`, like any presentation.

## Chap data

Slides show data from Chap Core master (https://climate-demo.dhis2.org/chap/master) unless the user picks stable
(`--server stable`), a local Chap (`--server local`) or a url. The repository's `.env` (see `.env.example`) picks the
server for both `pnpm snapshot` and `pnpm dev` (`CHAP_PROXY_TARGET`) and holds its token (`CHAP_TOKEN`; each server
has its own). If the token is missing or refused, ask the user to add it; never write it yourself. The team's tokens
are for team members. Someone contributing from outside the team uses their own Chap Core (`--server local` or a
url) and writes requests for the datasets and backtests that server has: the ids below are those of master.

1. **Find data that fits.** `pnpm snapshot` (no slug) prints what the server has: every dataset (period type, org
   units, range, features), the backtests on it (model, splits, CRPS), and the prediction setups with their predictions
   and alerts. Pick what shows the slide's point best: a dataset with several backtests to compare models, a setup
   with predictions and alerts for a forecast or alert slide. Default to the shared dataset, `CHAP_REQUESTS` in
   `packages/data/src/chapRequests.ts`, so material uses the same data: prediction setup 2 ("Weekly simulated dengue":
   dataset 5, its own backtest 4, 8 backtests on dataset 5 including the `configurable_baseline_model` variants, its
   latest prediction, which changes every week, and its alert policy) and province `XKGgynPS1WZ`. `pnpm new` copies
   its snapshot (`packages/data/src/data/chap.json`) into the new presentation, and the template's `chap-data.ts`
   spreads `...CHAP_REQUESTS`. `pnpm snapshot data` refreshes the shared snapshot; that changes only the slide library
   and presentations made after it. Everything on master is weekly, and the case numbers in setup 2 are simulated: never present them as
   real dengue cases. Chap knows org units by id only; do not invent province names.
2. **Ask for it in `src/chap-data.ts`.** One named request per thing a slide shows, made with the generated client
   (`chap.<service>.<operation>`, see `vendor/chap-blocks/packages/api/src/generated/services/`), returning only what
   the slide uses: one province, one split, the fields it draws. `CHAP_REQUESTS` already has `setup`, `dataset`,
   `models`, `evaluation`, `forecast` and `alerts`; add your own next to them. Recipes, all checked against master:

   | Slide shows | Request |
   | --- | --- |
   | Cases over time (and the data switch default) | `toPresentationDataset(await chap.datasets.getDatasetV1CrudDatasetsDatasetIdGet(5))`, filtered to one org unit and the features used |
   | Models compared on one metric | `(await chap.backtests.getBacktestsV1CrudBacktestsGet(null, 5)).map(b => ({ model: b.configuredModel?.name ?? b.modelId, crps: b.aggregateMetrics.crps }))` |
   | A backtest forecast against what happened | `chap.backtests.getEvaluationEntriesV1AnalyticsEvaluationEntryGet(4, [0.1, 0.5, 0.9], '2026W08', [orgUnit])` and `chap.backtests.getActualCasesAliasV1AnalyticsActualCasesBacktestIdGet(4, [orgUnit])` |
   | The latest forecast | `(await chap.predictions.getPredictionEntriesV1AnalyticsPredictionEntryPredictionIdGet(16, [0.1, 0.5, 0.9])).filter(e => e.orgUnit === orgUnit)` |
   | Alerts | `(await chap.alerts.listAlertsV1CrudAlertsGet(1)).map(({ orgUnit, timePeriod, level, predictionId }) => ({ orgUnit, timePeriod, level, predictionId }))` |
   | The setup's model and policy | `chap.predictionSetups.getPredictionSetupV1CrudPredictionSetupsPredictionSetupIdGet(2)`, keeping the names |

   `aggregateMetrics` also has `mae`, `rmse`, `mape`, `coverage_10_90`, `coverage_25_75`, `winkler_score_10_90` and more.
3. **Save it.** `pnpm snapshot <collection>/<slug>` runs the requests and writes `src/data/chap.json` with the
   server, Chap Core version and date. Commit that file. Run it again after changing a request; never edit the
   JSON by hand. Keep it small: a request that saves more than about 50 KB is saving more than one slide needs.
4. **Use it.** `import { chap } from './chap-data'` and read `chap.data.<name>`, typed by its request. Numbers named in
   slide text come from there. `main.tsx` passes `chap.data` to `ChapDataProvider`, which library slides read
   (`useChapData()`), and `chap.data.dataset` to `DataSourceProvider` as `fallback`.

## Knowledge: chap-first-brain

The team's knowledge base is `dhis2-chap/chap-first-brain`, expected as a sibling clone at `../chap-first-brain`
(override with `CHAP_FIRST_BRAIN`). It is a private repository: use it only when the clone is there. When it is not,
do not ask for access or try to fetch it; say that the check against it was skipped, take the terminology from
`terminology.yaml` in dhis2-chap/user-stories, and continue from the code and the user. Read it, never write to it
from here. Useful entry points:

- `Vault-overviews/terminology.md`: names for Chap and its parts, working definitions ("model", "configured model", ...).
  It is a copy: the terms' one source is `terminology.yaml` in the public repo dhis2-chap/user-stories (see
  "Terminology and the glossary" below)
- `Human-input/principles.md`: how the team writes
- `Vault-overviews/approved-sources.md`: what may be used, and how
- `Human-AI-collaboration/Reports/`, `Human-AI-collaboration/modelling-app-flow/`: material to draw on
- `Archive/files/gdrive/meeting-notes/` (DVC, see its AGENTS.md): meeting notes, e.g. capacity-building plans

Do not copy private material (names, partner details, unpublished results) into slides; the site is public.

## Terminology and the glossary

The team's terms have one source, `terminology.yaml` in the public repo
[dhis2-chap/user-stories](https://github.com/dhis2-chap/user-stories). The glossary page (`material/guides/glossary`)
shows a synced copy of it, `src/data/terminology.json`; its `src/terms.ts` only lists which terms the page shows, by
`id`, and in which order.

- Never write or change a definition here, and never edit `terminology.json` by hand. To change what a term says, or
  to add a term, change `terminology.yaml` in user-stories (its README, "Proposing a change to a term"), then run
  `pnpm sync:terminology` and commit the copy, or wait: `.github/workflows/sync-terminology.yml` does the same once
  a day and starts the deploy.
- To show another term on the page, add its `id` to `GLOSSARY_IDS` in `terms.ts`. An `id` the terminology does not
  have fails the build and the tests.
- Slides use the terms as the terminology defines them. When a slide needs a word in a sense the terminology does not
  have, say so to the user and propose the term in user-stories; do not define it in the slide.
- A failed run of the sync workflow means the glossary no longer follows the source: the source is broken, or a term
  the glossary shows was removed there. Fix it at the source, or take the `id` out of `GLOSSARY_IDS`.

## Translations

Slide text is translated as in the modeling app and Chap Core: in the Transifex project `modeling-app` of `hisp-uio`,
one resource for all learning material, `learning-material-en-pot` (`i18n/en.pot`, `.tx/config`), so text used in
several presentations is translated once. Its texts come in the order of the site, each with the files it is in (`#:`),
so translators can work presentation by presentation. The English text is the key (`@dhis2/d2-i18n`, shared with
chap-blocks), and a missing translation shows the English. `?lang=fr` shows a presentation in French and the top bar
offers every language in `i18n/`, so add only the languages in use; export, `pnpm export --lang fr` and live QR codes
keep the language. Bring translations in with `pnpm translations:sync`, never a plain `tx pull`: that replaces
`i18n/<lang>.po` with Transifex's copy and drops the translations made here that are not uploaded yet.

- Mark all text that is shown, also in new material: `i18n.t('…')` where it is rendered, `N_('…')` where it is set
  when the module loads (slide `title:`, parts, constants, `questions.ts`), and `i18n.t(value)` where such a value is
  shown. Slide titles stay English in the code: `takeSlides` and the slide feedback find slides by them. The deck
  translates titles, parts and question text itself. Import `i18n`, `N_` and `rich` from `@learning-material/deck`;
  a module of logic or data (and its tests) takes `i18n` and `N_` from `@learning-material/deck/i18n`, without the views.
- A sentence is one text, never pieces: bold words and links go in with `rich(i18n.t('Read the <strong>bands</strong>,
  see <link>the guide</link>.'), { link: <a href={GUIDE} /> })`, values with `{{name}}`, plurals with `count` and
  `defaultValue_plural` as in the modeling app. Only a plain string literal in `i18n.t` and `N_` is extracted. Text that is
  the same in every language (a product name alone, code) is written `{'DHIS2'}`.
- `pnpm i18n` writes `i18n/en.pot`; commit it with the change. `pnpm check` fails when it is behind the code or when text is written straight into JSX. `?lang=pseudo` (development only) puts ⟦ ⟧ around
  every translated text, so text that was missed stands out.
- To have a new presentation in French or Portuguese, use the `translate` skill once the English is final; it needs
  no Transifex access. Agents translate only the texts that have no translation yet, with one glossary a language
  (`.claude/skills/translate/glossary-<lang>.md`), each batch checked by a second agent and the slides compared with
  English, into `i18n/<lang>.po`, committed with the presentation. `pnpm i18n --check` fails on a translation that
  loses or misspells a `{{value}}` or a tag.
- `pnpm translations:sync` keeps `i18n/` and Transifex in step: it uploads `en.pot` and the translations Transifex has
  none for (unreviewed, for people to review there), then downloads every language in `i18n/` without the
  translators' names. It never overwrites a translation Transifex has: those are changed in Transifex. The workflow
  `sync-translations.yml` runs it after a push that changes `i18n/` and once a day, with the `TX_TOKEN` secret.
- Never edit `en.pot` or a `.po` file by hand: `en.pot` is written by `pnpm i18n`, translations come from the
  `translate` skill (`scripts/translate.mjs`) or from Transifex.
- "Edit text" changes the English source, so it shows only on the English slides. A text with a value in it
  (`{{name}}`) is changed in the source.
- What is not translated: the overview pages, `presentation.yaml`, topics and series, the glossary (its terms come
  from user-stories), data from Chap, and the labels of chap-blocks charts until chap-blocks ships its translations.
  The overview pages stay in English but offer the languages in `i18n/`: the choice is kept in the browser
  (`LANGUAGE_KEY`, shared with the deck's switch) and added as `?lang=` to the links to presentations.

## Working with the user

- Several sessions and people work on one checkout. `git status` may show commits not yet pushed and edits made in the
  browser with "Edit text" during `pnpm dev`. Keep them: never stash, reset or regenerate over them, and commit only
  the files you changed.
- When asked to show something, serve the whole site (`pnpm dev`, port 5190) and give the URL under
  `/learning-material/<collection>/<slug>/`, not a single presentation's server. If the port is taken, say so and offer to
  stop the old server and start a new one; do not start a second one elsewhere.
- `pnpm` may not be on PATH. `corepack pnpm …` works with no install (`packageManager` in package.json pins the version).

## Commands

```sh
pnpm install                 # also links vendor/chap-blocks packages
pnpm dev                     # every presentation with the overview, at :5190; pnpm dev <slug> starts one
                             # ("Edit text" in the deck saves slide text to the source)
pnpm preview                 # build the whole site and serve it, with the overview page
pnpm new <collection>/<slug> --title "…" --audience a,b   # scaffold; a new collection is created
pnpm new:topic <slug> --title "…"                        # scaffold a topic in material/topics/
pnpm new:series <slug> --title "…" [--when "…"]        # scaffold a series in material/series/
pnpm snapshot <collection>/<slug> [--server master|stable|local|<url>]
                             # run src/chap-data.ts against Chap and save src/data/chap.json
pnpm snapshot data           # refresh the shared snapshot in packages/data (not material already made)
pnpm snapshot                # what the Chap server has: datasets, backtests, setups, predictions, alerts
pnpm export <slug>|<collection>|--all [--pdf] [--pptx] [--every-step] [--answers] [--lang fr]
                             # save presentations as PDF and PowerPoint in exports/ (the deck's Export button does
                             # the same in the browser); --answers shows each quiz question with its right answer
pnpm sync:terminology        # bring in the team's terms from dhis2-chap/user-stories for the glossary page
                             # (--check: fail if the saved copy is behind; a workflow runs the sync on a schedule)
pnpm translations:sync [--dry-run]  # upload new texts and translations to Transifex, download every language
                             # (needs a Transifex token; sync-translations.yml runs it with TX_TOKEN)
pnpm i18n [--check] [<folder>]  # extract the text to translate to i18n/en.pot
                             # (--check: fail if it is behind, or if text is not marked)
pnpm check                   # typecheck, lint, tests, translations, build every presentation and the site
pnpm blocks:update           # move chap-blocks to the tip of its tracked branch, then check
                             # a push to main deploys the site to chap-sandbox (.github/workflows/deploy.yml)
```
