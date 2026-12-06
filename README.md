# Chap learning material

Interactive presentations for Chap training and capacity building, built from the
[chap-blocks](https://github.com/dhis2-chap/chap-blocks) UI. Every chart is live: change a choice and the slide
recalculates.

The site is at https://chap-sandbox.dhis2.org/learning-material/: every presentation, in folders by collection, with
search.

The material is free to reuse under CC BY 4.0, and the code is under GPL-3.0: see [License](#license).

## How this repository is meant to be used

Most material here is written with an AI coding agent, such as Claude Code. The repository is set up for that:

- [AGENTS.md](AGENTS.md) holds the rules an agent follows: where things live, how slides are written, where data
  comes from.
- [`.claude/skills/`](.claude/skills/) holds step-by-step skills for the common tasks, such as writing a new
  presentation.
- `pnpm check` rejects material that breaks the rules, whoever wrote it.

You do not need an agent. Everything is plain React, YAML and Markdown, and every skill has a `pnpm` command behind
it. The sections below describe both ways.

## Get started

Node.js 22+, pnpm 10. chap-blocks is a git submodule.

```sh
git clone --recurse-submodules https://github.com/dhis2-chap/learning-material.git
cd learning-material
pnpm install
pnpm dev                # lists presentations by collection
pnpm preview            # the whole site with its overview, as hosted
pnpm dev session-1      # http://127.0.0.1:5191
pnpm check              # typecheck, lint, tests, build the site
```

The material runs with the data saved in each presentation, so none of this needs a Chap server or a token.

## Make a presentation

### With an AI agent

Start the agent in the repository and ask for a presentation. In Claude Code, the
[`new-presentation` skill](.claude/skills/new-presentation/SKILL.md) asks about audience and goals, reads what the
repository already has, scaffolds the presentation and writes the slides. The
[`live-responses` skill](.claude/skills/live-responses/SKILL.md) adds quizzes and polls that people answer from their
phones.

Other agents read the same rules from `AGENTS.md`. Run `pnpm check` before you commit what the agent wrote.

### By hand

```sh
pnpm new presentations/session-2 --title "Can climate data beat the baseline?" --label "Session 2" \
  --audience district-health-officer,hmis-staff
pnpm install && pnpm dev session-2
```

Then edit `material/presentations/session-2/src/slides.tsx`, using:

- `@learning-material/deck`: the deck and slide blocks (`TitleSlide`, `Heading`, `Cards`, `Quiz`, `Takeaways`, ...). One theme for all.
- `@learning-material/teaching`: baselines, backtest, metrics, template playground.
- `@chap-blocks/ui`: the modeling app's charts, maps and tables.
- Earlier presentations: `import { session1 } from '@learning-material/session-1/slides'` and `reuseSlides(...)`.

During `pnpm dev`, "Edit text" in the deck saves changes to slide text back to the source file.

Keys: ← → move, F full screen, P pen, E export.

## Export to PDF, PowerPoint or Google Slides

**Export** in the deck's top bar, or the E key, opens the export page (`?export` after the presentation's address).
The button shows only when the top bar has room for it; E always works. The page has every slide on its own 16:9
page, at its last step so every point shows. A slide too long for one page (a long list of answers) continues on the
next pages.

**Save as PDF** prints the pages (choose "Save as PDF" in the print window); the PDF keeps the text as text.
**Download presentation** makes a `.pptx` with a picture of each slide and the slide's text in its speaker notes. It
opens in PowerPoint and Keynote, and Google Slides takes it with File, Import slides; the page says how once it is
downloaded. **A page for every step** gives one page per press of
the arrow key instead, to present from the file.

From the command line, with Chrome installed (or `pnpm exec playwright install chromium`):

```sh
pnpm export session-1                     # exports/session-1.pdf and exports/session-1.pptx
pnpm export presentations --pdf           # every presentation in a collection, PDF only
pnpm export --all --every-step            # everything, a page per reveal step
pnpm export session-1 --url http://127.0.0.1:5190/learning-material   # from a running pnpm dev
```

It builds each presentation and draws the same pages as the Export button, in a headless browser. On export, live
questions show their question and options without answers or a QR code, quizzes show no picks, and recordings show a
still from their end.

## What needs access

Some things only work for members of the Chap team. Nothing below is needed to run the material or to write new
material.

- **The team's Chap servers.** `pnpm snapshot` and live data in `pnpm dev` read from a Chap Core server with a token.
  The team's tokens are not shared. If you contribute from outside the team, run your own Chap Core and point at it
  with `CHAP_PROXY_TARGET=local` (see [Data](#data)).
- **chap-first-brain.** The team's knowledge base is a private repository. The skills read it when a clone is there
  and carry on without it when it is not. The team's terminology is public, in
  [dhis2-chap/user-stories](https://github.com/dhis2-chap/user-stories).
- **Quiz results.** `for-trainers/quiz-results` asks for a results key that only trainers have.

## Collections and metadata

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

`series.md` is Markdown with two extras: a line `{{material <slug>, <slug>}}` shows those presentations as cards at
that place, from any collection, and a line `{{recording <url>, <title>}}` links a recording kept elsewhere. For
example:

```markdown
## Session 1, 12 November 2026

**What is a model, and is it any good?** Two or three sentences on the session.

No earlier session needed. Afterwards, try the practice set.

{{material session-1, session-1-practice}}
{{recording https://example.org/recording, Recording of Session 1}}
```

Unlike a topic, a series owns its list: a presentation does not say which series it is in, and the cards show the
series chip from what `series.md` lists. `pnpm check` fails on a slug that is not a presentation, one shown twice,
and links to `private-links`.

```sh
pnpm new:series autumn-2026-webinars --title "Autumn 2026 Webinar Series" --when "Thursdays 13:00–14:00 Oslo time, from 12 November 2026"
```

## Data

Slides read one format: Chap Core's observation rows (`period`, `orgUnit`, `featureName`, `value`). The bundled
synthetic district is generated in it, and a Chap dataset converts to it, so a slide works with either. The data
button in the top bar switches source; Chap is reached at `/chap-api`:

- Development: Vite forwards to `CHAP_PROXY_TARGET`, set in the repository's `.env` or the shell together with the
  token for that server (`CHAP_TOKEN`). `pnpm snapshot` reads the same settings, so live and saved data come from one
  server.
- Hosted: the site does not serve `/chap-api`, so the hosted slides use the data saved with them.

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
`src/data/chap.json`.

### Which Chap server

Copy `.env.example` to `.env` (never committed) and pick the server there:

- **Your own Chap Core** (`CHAP_PROXY_TARGET=local`, at `http://localhost:8000`, or a url). Use this when you
  contribute from outside the team. The ids in the examples and in the shared requests (`CHAP_REQUESTS`) are those of
  the team's server, so write your own requests in `src/chap-data.ts` for the datasets and backtests your server has.
- **The team's servers** (`master`, the default, or `stable`), for team members, who have the token. Material shares
  prediction setup 2 on master ("Weekly simulated dengue (OCS temperature, WorldPop)": dataset 5, 18 Lao provinces,
  weekly; the cases are simulated).

```sh
pnpm snapshot                                        # what the server has: datasets, backtests, setups, alerts
pnpm snapshot guides/my-guide                        # run its src/chap-data.ts, save src/data/chap.json
pnpm snapshot guides/my-guide --server local         # or master, stable, or a url
```

## chap-blocks

`vendor/chap-blocks` is a pinned submodule tracking chap-blocks `main`
([how it works](https://github.com/dhis2-chap/chap-blocks#use-the-blocks-in-another-repository)). Its packages are
part of this pnpm workspace, so presentations import `@chap-blocks/*` from source with no publishing. Updates are
explicit:

```sh
pnpm blocks:update   # move to the tracked branch tip, show what changed, install, pnpm check
git add vendor/chap-blocks pnpm-lock.yaml && git commit -m "chore: update chap-blocks"
```

## Deploy

Every push to `main` builds the site and deploys it to https://chap-sandbox.dhis2.org/learning-material/
(`.github/workflows/deploy.yml`).

Practice presentations save participants' answers through `/quiz-api` on the same host, and trainers read them on
`for-trainers/quiz-results`. The service behind it is in [`server/quiz-api`](server/quiz-api/README.md). Locally:
`pnpm quiz-api`, then `pnpm dev <slug>`.

## License

The repository has two licenses: CC BY 4.0 for the material and GPL-3.0 for the code.

| What | License | Where |
| --- | --- | --- |
| The material: text, figures, images, videos | CC BY 4.0 | [LICENSE-CC-BY-4.0](LICENSE-CC-BY-4.0) |
| The code | GPL-3.0 | [LICENSE](LICENSE) |

- **The material** is under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/)
  (CC BY 4.0, see [LICENSE-CC-BY-4.0](LICENSE-CC-BY-4.0)): the text, figures, images and videos of the presentations,
  topics and series in `material/`. You may copy, change and use it in your own teaching, also commercially, as long
  as you give credit: name "Chap learning material", link to this repository or the site, and say if you changed it.
- **The code** is under GPL-3.0 (see [LICENSE](LICENSE)), the same as
  [chap-frontend](https://github.com/dhis2-chap/chap-frontend): `packages/`, `server/`, `scripts/`, `config/`,
  `templates/` and the code that draws the slides in `material/`.

What comes from others keeps its own terms: screenshots of other software, and data from other sources that the
slides name.
