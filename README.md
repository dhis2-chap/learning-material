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
pnpm new capacity-building/session-2 --title "Can climate data beat the baseline?" --label "Session 2" \
  --audience district-health-officer,hmis-staff
pnpm install && pnpm dev session-2
```

### Collections and metadata

```
presentations/
  vocabulary.yaml              allowed audiences, levels, delivery modes, data sources
  capacity-building/
    collection.yaml            title, description, order on the site
    session-1/
      presentation.yaml        who it is for, level, duration, ...
      src/slides.tsx
  guides/  quiz/  selling/  for-trainers/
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
port: 5191
```

`audience`, `level`, `delivery` and `data` must use values from `presentations/vocabulary.yaml` (`pnpm check` fails
otherwise). The site shows each collection as a folder. Search and the audience and level filters look across every
folder, and a link like `/?for=hmis-staff` or `/?q=baseline` opens them preset. Everything on the site is public.
A new collection is just a folder with a `collection.yaml`; `pnpm new` creates one when you name a collection that
does not exist yet.

The site serves a presentation at `/<collection>/<slug>/`, a collection at `/<collection>/`, and `/<slug>/` redirects
to the presentation.

Then edit `presentations/capacity-building/session-2/src/slides.tsx`, using:

- `@learning-material/deck`: the deck and slide blocks (`TitleSlide`, `Heading`, `Cards`, `Quiz`, `Takeaways`, ...). One theme for all.
- `@learning-material/teaching`: baselines, backtest, metrics, template playground.
- `@chap-blocks/ui`: the modeling app's charts, maps and tables.
- Earlier presentations: `import { session1 } from '@learning-material/session-1/slides'` and `reuseSlides(...)`.

Keys: ← → move, F full screen, N speaker notes.

## Data

Slides read one format: Chap Core's observation rows (`period`, `orgUnit`, `featureName`, `value`). The bundled
synthetic district is generated in it, and a Chap dataset converts to it, so a slide works with either. The data
button in the top bar switches source; Chap is reached at `/chap-api`:

- Development: Vite forwards to `CHAP_PROXY_TARGET` (default `http://localhost:8000`), set in `presentations/<collection>/<slug>/.env.local`.
- Hosted: `api/chap-proxy.ts` forwards to `CHAP_API_ORIGIN` with `CHAP_API_TOKEN` added server-side (not set yet).
  It allows only `GET` of the dataset list and one dataset, since anyone with the link can use it.

## chap-blocks

`vendor/chap-blocks` is a pinned submodule tracking chap-blocks `main` ([how it works](https://github.com/edvinstava/chap-blocks#use-the-blocks-in-another-repository)). Its packages are part of this pnpm workspace, so presentations import
`@chap-blocks/*` from source with no publishing. Updates are explicit:

```sh
pnpm blocks:update   # move to the tracked branch tip, show what changed, install, pnpm check
git add vendor/chap-blocks pnpm-lock.yaml && git commit -m "chore: update chap-blocks"
```

## Deploy

Every push to `main` builds the site and copies it to chap-sandbox, the NREC host behind
https://chap-learning-materials.edvinas.no/presentations/ (`.github/workflows/deploy.yml`; the
server is in dhis2-chap/climate-sre under `hosts/chap-sandbox/`). The copy runs as a server
account that can write that one directory and nothing else. `site/` is plain static files, so
`/chap-api` and `/quiz-api` are not served there.

Vercel, from a local checkout (the CLI uploads the submodule, so Vercel needs no access to chap-blocks):

```sh
pnpm deploy:prod
```

`site/` is plain static files, so any static host works too.

Practice presentations save participants' answers through `/quiz-api` on the same host, and trainers read them on
`for-trainers/quiz-results`. That needs the small service in [`server/quiz-api`](server/quiz-api/README.md) running
next to the site under `/quiz-api`. It is not running on NREC or Vercel yet, so answers are not saved there. Locally: `pnpm quiz-api`, then `pnpm dev <slug>`.

## License

GPL-3.0, the same as [chap-frontend](https://github.com/dhis2-chap/chap-frontend). See [LICENSE](LICENSE).
