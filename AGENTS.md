# Chap presentations

Interactive training and capacity-building presentations for Chap, built as small React apps from the
chap-blocks UI. Presentations are grouped in collections (presentations, guides, quizzes, ...): one presentation is one
folder in `material/<collection>/`. The public site shows collections as folders, with search and audience and
level filters. It is mainly where the team finds material; everything on it is public.

## Layout

| Path | What it is |
| --- | --- |
| `material/vocabulary.yaml` | The allowed audiences, levels, delivery modes and data sources. Add a value here before using it |
| `material/<collection>/collection.yaml` | A collection's title, description and `order` on the site |
| `material/<collection>/<slug>/` | One presentation: `presentation.yaml` (who it is for, level, duration, `topics`, `series`, ...), `src/slides.tsx` (the content), `src/main.tsx` |
| `material/topics/<slug>/` | One topic, a hub for one thing the team works on: `topic.yaml` (summary, status, links to Jira epics, slides, documents, code), `topic.md` (a short text: what it is, where we are, how to contribute) and `assets/` (images for the text). Served at `/topics/<slug>/`, links first, with the presentations whose `topics` name it |
| `material/series/<slug>/` | One series, a group of material taken together (a webinar series, a workshop): `series.yaml` (title, summary, `when`, links, `items` for material not built here). Served at `/series/<slug>/`, listing the presentations whose `series` name it and the items, in label order |
| `packages/deck` | The common look: `Deck`, slide blocks (`TitleSlide`, `SectionSlide`, `Heading`, `Cards`, `Goals`, `Takeaways`, `Quiz`, `LivePoll`, `LiveJoin`, ...), `theme.css`, `reuseSlides`, `createSharedState` |
| `packages/data` | One data format for synthetic and Chap Core data, the synthetic example, the Chap loader, the saved Chap snapshot (`snapshots/`, `CHAP_SNAPSHOT`, `useChapSnapshot`) and the data switch (`DataSourceProvider`, `DataSourceButton`, `useCaseSeries`, `useDataset`) |
| `packages/teaching` | Teaching logic and views reused across sessions: the four baselines, backtest and metrics, template playground |
| `server/quiz-api` | The answers service behind `/quiz-api`: saved `Quiz` picks (a `Quiz` with an `id`), read on `for-trainers/quiz-results`, and live answers from phones (`LivePoll`, codes `LIVE-…`). Node + SQLite, insert-only, deployed next to the site |
| `vendor/chap-blocks` | Git submodule, pinned. Its `packages/*` are workspace packages (`@chap-blocks/ui`, `api`, `core`, `runtime`, `modeling`) |
| `templates/presentation` | What `pnpm new` copies |
| `templates/topic` | What `pnpm new:topic` copies |
| `.claude/skills/new-presentation` | The skill for writing a tailored presentation |
| `.claude/skills/live-responses` | The skill for live quizzes, polls and feedback answered from phones through a QR code |

## Rules

- Never edit `vendor/chap-blocks`. Change chap-blocks in its own repository, push, then `pnpm blocks:update`.
- Every presentation has a `presentation.yaml` that uses only values from `material/vocabulary.yaml`; `pnpm check`
  fails otherwise. Slugs are unique across collections. To tailor material to a new group of people, add the
  audience to the vocabulary, then tag the presentations that fit it.
- A topic owns only its own short text, links and `assets/`. Never list presentations in `topic.md`: set
  `topics: [<slug>]` on the presentation instead, and the topic page lists it. A series works the same way with
  `series: [<slug>]`, from any collection; only material that is not built here goes in its `items`. Link what lives elsewhere (Jira epics,
  slides, documents, user stories, code) from `topic.yaml`, Jira by key, the rest by url, each with a `kind` from
  `material/vocabulary.yaml`. Keep `topic.md` under about 150 words and date "Where we are": status, decisions and
  open questions belong in the Jira epic, so the page does not go stale. Links go only to places the site's readers can
  open; `pnpm check` rejects the `private-links` in the vocabulary (chap-first-brain among them). What a topic needs
  from the vault is copied into `assets/` if it can be public, with no personal names, else left out.
- Build on what exists. Use the deck blocks and `theme.css` classes before writing new markup or CSS; reuse
  slides from earlier presentations with `reuseSlides` (import `@learning-material/<slug>/slides`) instead of copying.
  When a view is useful to more than one presentation, move it into `packages/teaching`.
- Data in new material comes from an actual Chap Core server, never made up: Chap Core master
  (https://climate-demo.dhis2.org/chap/master) by default, stable (`/chap/stable`) or a local Chap if the user picks
  it. New presentations share one set, prediction setup 2 on master: `CHAP_SNAPSHOT` from
  `@learning-material/data/snapshot`, passed as `<DataSourceProvider snapshot={CHAP_SNAPSHOT}>` (the template does
  this). Slides read its dataset with `useDataset()` / `useCaseSeries()` and the rest (setup, backtests with metrics
  and forecasts, predictions, alerts, in Chap Core's own shapes) with `useChapSnapshot()`. Refresh it, or save
  another setup, with `pnpm snapshot --setup <id> [--server stable|local|<url>]` (token in `CHAP_TOKEN` in the
  repository's `.env`, see `.env.example`; without `--setup` it lists the setups). The case numbers in setup 2 are
  simulated: slides must not present them as real dengue cases. The data switch can load a live dataset instead
  (`/chap-api`, master unless `CHAP_PROXY_TARGET` says otherwise). Write synthetic or invented numbers only when the
  user explicitly asks for them. Existing presentations keep their synthetic data (`SYNTHETIC_DISTRICT`). Slides that
  read `useCaseSeries()` / `useDataset()` must work for any dataset: guard for too little data and non-monthly periods
  (setup 2 is weekly).
- Slide `content` is a render function called by the deck, not a component: never call hooks in it directly.
  Put hooks in a component and render `<MySlide />`.
- Every view imports its own CSS (packages declare `sideEffects`, so a CSS import in a barrel `index.ts` is dropped).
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
- Before a deck is shown, have a fresh subagent that sees only the slides and chap-first-brain review it for wrong or
  disputable statements, terminology and tone (the "Check against chap-first-brain" step in the `new-presentation`
  skill). The first such review found a wrong baseline, a word the team does not use and an inconsistent claim about
  which model makes the forecast.
- Use Chap's terminology (see "Knowledge" below). Plain English, short sentences, no jargon a district health
  officer would not know without explaining it.
- Run `pnpm check` after a functional change. Test logic (data conversion, metrics, scripts), not markup.
- The repository is private. Do not change visibility, publish packages or add domains without the user's go-ahead.

## Knowledge: chap-first-brain

The team's knowledge base is `dhis2-chap/chap-first-brain`, expected as a sibling clone at `../chap-first-brain`
(override with `CHAP_FIRST_BRAIN`). Read it, never write to it from here. Useful entry points:

- `Vault-overviews/terminology.md`: names for Chap and its parts, working definitions ("model", "configured model", ...)
- `Human-input/principles.md`: how the team writes
- `Vault-overviews/approved-sources.md`: what may be used, and how
- `Human-AI-collaboration/Reports/`, `Human-AI-collaboration/modelling-app-flow/`: material to draw on
- `Archive/files/gdrive/meeting-notes/` (DVC, see its AGENTS.md): meeting notes, e.g. capacity-building plans

Do not copy private material (names, partner details, unpublished results) into slides; the site is public.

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
pnpm snapshot [--setup <id>] [--server master|stable|local|<url>]
                             # save a prediction setup with its dataset, backtests, predictions and alerts to
                             # packages/data/snapshots/ (lists the setups without --setup)
pnpm check                   # typecheck, lint, tests, build every presentation and the site
pnpm blocks:update           # move chap-blocks to the tip of its tracked branch, then check
                             # a push to main deploys the site to NREC (.github/workflows/deploy.yml)
```
