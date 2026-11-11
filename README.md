# Chap learning material

Interactive presentations for Chap training and capacity building, built from the
[chap-blocks](https://github.com/edvinstava/chap-blocks) UI. Every chart is live: change a choice and the slide recalculates.

Hosted at https://learning-materials.chap.edvinas.no: every presentation, in folders by collection, with search.

## Run

Node.js 22+, pnpm 10. chap-blocks is a git submodule (private: you need read access to it).

```sh
git clone --recurse-submodules https://github.com/dhis2-chap/learning-material.git
cd learning-material
pnpm install
pnpm dev                # lists presentations by collection
pnpm preview            # the whole site with its overview, as hosted
pnpm dev session-1      # http://127.0.0.1:5191
pnpm check              # typecheck, lint, tests, build the site
```

## Make a presentation

Ask Claude Code for one: the [`new-presentation` skill](.claude/skills/new-presentation/SKILL.md) asks about
audience and goals, reads chap-first-brain, scaffolds and writes the slides. Or by hand:

```sh
pnpm new presentations/session-2 --title "Can climate data beat the baseline?" --label "Session 2" \
  --audience district-health-officer,hmis-staff
pnpm install && pnpm dev session-2
```

### Collections and metadata

```
material/
  vocabulary.yaml              allowed audiences, levels, delivery modes, data sources
  presentations/
    collection.yaml            title, description, order on the site
    session-1/
      presentation.yaml        who it is for, level, duration, ...
      src/slides.tsx
  guides/  quiz/  selling/  for-trainers/
  topics/
    explainability/
      topic.yaml               status, links to Jira epics, slides, documents, code
      topic.md                 short text: what it is, where we are, how to contribute
  series/
    autumn-2026-webinars/
      series.yaml              title, when it runs, links
      series.md                the page: a heading per session, a few lines, {{material <slug>}} for its slides
```

`presentation.yaml` says who a presentation is for, so the same material can be picked for different people:

```yaml
title: Start with common sense
label: Session 1
summary: What a model is, and why every forecast must first beat a simple guess.
audience: [district-health-officer, hmis-staff, epidemiologist]
level: intro
duration: 90 # minutes
delivery: [live]
data: synthetic
builds-on: []
tags: [baselines, backtesting]
topics: []            # slugs from material/topics/, see "Topics" below
port: 5191
```

`audience`, `level`, `delivery` and `data` must use values from `material/vocabulary.yaml` (`pnpm check` fails
otherwise). The site shows each collection as a folder. Search and the audience and level filters look across every
folder, and a link like `/?for=hmis-staff` or `/?q=baseline` opens them preset. Everything on the site is public.
A new collection is just a folder with a `collection.yaml`; `pnpm new` creates one when you name a collection that
does not exist yet.

The site serves a presentation at `/<collection>/<slug>/`, a collection at `/<collection>/`, and `/<slug>/` redirects
to the presentation.

### Topics

A topic is a page for one thing the team works on, such as "Explainability" or "New Modeling App user flow": links to
the Jira epics, slides, documents and code about it, a short text (what it is, where we are, how to contribute), and
the presentations on it. The site lists topics at `/topics/` and shows one at `/topics/<slug>/`.

```
material/topics/<slug>/
  topic.yaml        title, summary, status, objective, related topics, links (Jira epics by key, the rest by url)
  topic.md          the text, short: status and decisions live in the Jira epic
  assets/           images the text shows (optional)
```

A topic owns nothing else: material points at it with `topics: [<slug>]` in `presentation.yaml`, and the topic page
lists that material by reverse lookup. `status` and every link's `kind` come from `material/vocabulary.yaml`, and
links to the `private-links` listed there (such as chap-first-brain) are rejected, since readers cannot open them.

```sh
pnpm new:topic explainability --title "Explainability" --summary "One sentence"
```

### Series

A series is material taken together: a webinar series, a workshop, a course. The site lists series at `/series/` and
shows one at `/series/<slug>/`. A series page is written by hand, since the order, the dates and what to do first
are what it is for:

```
material/series/<slug>/
  series.yaml       title, summary, when it runs, links for the whole series (sign-up page, Jira epic)
  series.md         the page
  assets/           images the page shows (optional)
```

`series.md` is Markdown with one extra: a line `{{material <slug>, <slug>}}` shows those presentations as cards at
that place, from any collection. For example:

```markdown
## Session 1, 12 November 2026

**What is a model, and is it any good?** Two or three sentences on the session.

No earlier session needed. Afterwards, try the practice set.

{{material session-1, session-1-practice}}
```

Unlike a topic, a series owns its list: a presentation does not say which series it is in, and the cards show the
series chip from what `series.md` lists. `pnpm check` fails on a slug that is not a presentation, one shown twice,
and links to `private-links`. Material from elsewhere (a recording, a document) is a plain Markdown link.

```sh
pnpm new:series autumn-2026-webinars --title "Autumn 2026 Webinar Series" --when "Thursdays 13:00–14:00 Oslo time, from 12 November 2026"
```

Then edit `material/presentations/session-2/src/slides.tsx`, using:

- `@learning-material/deck`: the deck and slide blocks (`TitleSlide`, `Heading`, `Cards`, `Quiz`, `Takeaways`, ...). One theme for all.
- `@learning-material/teaching`: baselines, backtest, metrics, template playground.
- `@chap-blocks/ui`: the modeling app's charts, maps and tables.
- Earlier presentations: `import { session1 } from '@learning-material/session-1/slides'` and `reuseSlides(...)`.

Keys: ← → move, F full screen, N speaker notes.

## Data

Slides read one format: Chap Core's observation rows (`period`, `orgUnit`, `featureName`, `value`). The bundled
synthetic district is generated in it, and a Chap dataset converts to it, so a slide works with either. The data
button in the top bar switches source; Chap is reached at `/chap-api`:

- Development: Vite forwards to `CHAP_PROXY_TARGET`: Chap Core master on climate-demo by default, or `stable`, `local`
  (`http://localhost:8000`) or a url, set in the repository's `.env` or the shell with the token for that server
  (`CHAP_TOKEN`). `pnpm snapshot` reads the same settings, so live and saved data come from one server.
- Hosted: the NREC site does not serve `/chap-api` yet, so the hosted slides use the data bundled with them.

New material takes its data from a Chap Core server and saves only what its slides show. `src/chap-data.ts` lists
named requests made with the generated Chap client (`@chap-blocks/api`), each cut down to what one slide uses:

```ts
export const requests = defineChapData({
    crpsByModel: async chap => (await chap.backtests.getBacktestsV1CrudBacktestsGet(null, 5))
        .map(backtest => ({ model: backtest.configuredModel?.name ?? backtest.modelId, crps: backtest.aggregateMetrics.crps })),
});
export const chap = readChapData(saved, requests); // slides: chap.data.crpsByModel, typed by the request
```

`pnpm snapshot <collection>/<slug>` runs them and saves the results, with the server, Chap Core version and date, to
`src/data/chap.json`. Material shares prediction setup 2 on master ("Weekly simulated dengue (OCS temperature,
WorldPop)": dataset 5, 18 Lao provinces, weekly; the cases are simulated).

To take the data, copy `.env.example` to `.env` and put the Chap token in `CHAP_TOKEN` (ask the team; it is never
committed). `pnpm snapshot` reads it, and so does the dev proxy, so live data in `pnpm dev` works without typing the token:

```sh
pnpm snapshot                                        # what master has: datasets, backtests, setups, alerts
pnpm snapshot guides/my-guide                        # run its src/chap-data.ts, save src/data/chap.json
pnpm snapshot guides/my-guide --server stable        # or local, or a url
```

## chap-blocks

`vendor/chap-blocks` is a pinned submodule tracking chap-blocks `main` ([how it works](https://github.com/edvinstava/chap-blocks#use-the-blocks-in-another-repository)). Its packages are part of this pnpm workspace, so presentations import
`@chap-blocks/*` from source with no publishing. Updates are explicit:

```sh
pnpm blocks:update   # move to the tracked branch tip, show what changed, install, pnpm check
git add vendor/chap-blocks pnpm-lock.yaml && git commit -m "chore: update chap-blocks"
```

## Deploy

Every push to `main` builds the site and copies it to chap-sandbox, the NREC host behind
https://chap-sandbox.dhis2.org/learning-material/ (`.github/workflows/deploy.yml`; the
server is in dhis2-chap/climate-sre under `hosts/chap-sandbox/`). The copy runs as a server
account that can write that one directory and nothing else. `site/` is plain static files, so
`/chap-api` and `/quiz-api` are not served there.

Practice presentations save participants' answers through `/quiz-api` on the same host, and trainers read them on
`for-trainers/quiz-results`. That needs the small service in [`server/quiz-api`](server/quiz-api/README.md) running
next to the site under `/quiz-api`. On NREC it runs on chap-sandbox from a clone of this repository that follows `main`
(dhis2-chap/climate-sre, `hosts/chap-sandbox/`, "Quiz API"); ask the team for the results key. Locally: `pnpm quiz-api`, then `pnpm dev <slug>`.

## License

GPL-3.0, the same as [chap-frontend](https://github.com/dhis2-chap/chap-frontend). See [LICENSE](LICENSE).
