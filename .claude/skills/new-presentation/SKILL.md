---
name: new-presentation
description: Create or extend an interactive Chap presentation in this repo (capacity building, concept guide, quiz, pitch/selling deck, trainer demo, or a new collection). Use when the user asks for a new presentation, session, quiz, workshop deck, pitch, training material or slides about Chap, disease forecasting, models, baselines, evaluation or climate data, or wants to tailor existing material to an audience, role, country or dataset.
---

# Make a Chap presentation

A presentation here is an app in `material/<collection>/<slug>/` built from shared blocks. The goal is a session
people learn from by doing: every key idea gets a slide where participants change something and see the effect.

## Where it goes: collections and metadata

```
material/
  vocabulary.yaml              allowed values for audience, level, delivery, data
  presentations/               the training series, taken in order (Session 1, 2, ...)
  guides/                      one concept per presentation (a baseline, backtesting, a covariate)
  quiz/                        short checks before or after a session
  selling/                     why Chap: decks for decision makers and partners
  for-trainers/                demos for people preparing a session
  topics/                      not a collection: one page per thing the team works on (see "Topics")
    <collection>/collection.yaml   title, description, order on the site
    <collection>/<slug>/presentation.yaml
```

Pick the collection from what the material is *for*, not its topic. If none fits, make a new one: `pnpm new` creates
it when given a collection name that does not exist (`--collection-title "…"`), then fill in its `collection.yaml`.
Slugs are unique across all collections (they are package names and short links).

`presentation.yaml` is how material gets tailored to people, so fill it carefully:

| Field | Meaning |
| --- | --- |
| `audience` | List of roles from `vocabulary.yaml` who should see it. The site filters on it (`/?for=hmis-staff`). |
| `level` | `intro`, `intermediate` or `advanced`, relative to that audience. |
| `duration` | Whole minutes. |
| `delivery` | `live`, `self-paced` or both: self-paced needs slides that explain themselves without a presenter. |
| `data` | `synthetic`, `chap` or `either` (the data switch is shown). |
| `builds-on` | Slugs participants should have seen first. |
| `topics` | Slugs from `material/topics/` the presentation is about. The topic page lists it. |
| `title`, `label`, `summary`, `tags`, `port` | Shown on the site; `port` is set by `pnpm new`. |

A role that is missing (say, nurses or climate officers) is added to `vocabulary.yaml` first, with a plain display
name; never invent a value in `presentation.yaml` alone, `pnpm check` rejects it. When asked to tailor existing
material to a new group, prefer reusing slides (`takeSlides`) in a new presentation with that `audience` over
widening an existing presentation's audience it does not really fit.

### Topics

A topic (`material/topics/<slug>/`) is a hub for one thing the team works on: `topic.yaml` holds the summary, status
and links to Jira epics, slides, documents and code; `topic.md` a short text (what it is, where we are, how to
contribute; under about 150 words, since status and decisions live in the epic); `assets/` any images it shows. Links
go only where the site's readers can go: never to chap-first-brain. When a presentation is about a topic, add its slug to `topics` in `presentation.yaml`; the topic
page lists the presentation, so never list presentations in `topic.md`. When no topic fits and the presentation is
about a change or subdomain the team works on, offer to create one with `pnpm new:topic <slug> --title "…"` and fill
it from the sources (Jira, chap-first-brain), dating what you write under "Where we are".

## 1. Pin down the brief (ask only what you cannot infer)

- **Kind**: presentations session, concept guide, quiz, selling deck, trainer demo, or something new. This picks the collection.
- **Audience**: who, as roles in `material/vocabulary.yaml` (district health officers, HMIS staff,
  epidemiologists, data scientists, ministry leads, partners, trainers), and what they already know (sets `level`).
- **Outcome**: 2–4 things participants can *do* afterwards ("read a backtest", not "understand evaluation").
- **Length and setting**: minutes; presented live, or self-paced from a link.
- **Data**: always from a Chap Core server, never made up; follow "Chap data" in `AGENTS.md`. Run `pnpm snapshot` to
  see what the server has and pick the data that shows each slide's point best (default: the shared dataset,
  `CHAP_REQUESTS`: prediction setup 2 on master, province `XKGgynPS1WZ`, which `pnpm new` already copies in).
  Synthetic data only when the user explicitly asks for it.
- **Languages**: English only, or also translated (French, Portuguese: the languages in `i18n/`). Translation is
  step 6; it needs no Transifex access.
- **Builds on**: which earlier presentation participants have seen. `pnpm dev` lists them by collection; read their
  `src/slides.tsx`. This becomes `builds-on`.

## 2. Gather knowledge before writing

1. Read existing presentations and `packages/teaching/src/` so you reuse, not repeat.
2. Read chap-first-brain at `${CHAP_FIRST_BRAIN:-../chap-first-brain}` (read-only). It is a private repository, so
   this step is only for those who have a clone of it:
   - `Vault-overviews/terminology.md`: use these names and definitions; flag any slide wording that conflicts.
   - `Human-input/principles.md`: how the team writes.
   - Search for the topic: `grep -ril "<topic>" "$BRAIN" --include=*.md` and, for meeting notes,
     `grep -ril "<topic>" "$BRAIN/Archive/files/gdrive/meeting-notes"` (DVC; run its `ensure_archive.sh` first if empty).
   If the vault is missing, say so, do not ask for access or try to fetch it, and continue from the code and the
   user. Take the terminology from `terminology.yaml` in the public repo dhis2-chap/user-stories instead (the
   glossary's `material/guides/glossary/src/data/terminology.json` is a synced copy).
3. For how Chap behaves (model templates, baselines, evaluation), check `vendor/chap-blocks` and, if present,
   `../chap-core`. Teach what the software does, not what it might do.
4. The site is public: no personal names, partner-specific details or unpublished results unless the user says so.

## 3. Outline, then confirm

Write the outline in chat: parts (2–4), and per slide its title, the one idea, and the interaction (quiz, playground,
chart toggle, discussion). Pattern that works: title → goals → per part: section divider, idea, hands-on, quick check →
take home → discuss/next. Keep 12–25 slides for 60–90 minutes. Get the user's OK before building.

## 4. Build

```sh
pnpm new <collection>/<slug> --title "…" --label "Session N" --summary "One sentence" --audience role-a,role-b
pnpm install
```

Then edit `material/<collection>/<slug>/presentation.yaml` (`level`, `duration`, `delivery`, `data`,
`builds-on`, `tags`) and `src/slides.tsx`.

- By collection: presentations sessions follow the pattern in section 3 and are numbered by `label`
  ("Session 2"). Guides explain one concept and nothing else, in 3–8 slides, self-paced (`delivery: [self-paced]`),
  with one interactive slide; name the slug after the concept (`guides/naive-baseline`) and label them "Guide" so
  sessions can link to or `takeSlides` them. When a session explains a concept a guide already covers, reuse the
  guide's slides instead of writing new ones. Quizzes are mostly `Quiz` slides with a short recap and a closing discussion, 10–20 minutes. Selling
  decks lead with the problem and what Chap changes for the audience, show one live chart, avoid technical detail
  and unpublished results, and end with a concrete next step.

- Slide blocks from `@learning-material/deck`: `TitleSlide`, `SectionSlide`, `Heading`, `Cards`/`Card`, `Goals`,
  `Callout`, `Note`, `Quiz`, `Takeaways`, `Discussion`. For a session presented live, `LivePoll` and `LiveJoin` let
  the room answer quizzes and feedback from their phones through a QR code (see the `live-responses` skill). Existing CSS classes in `packages/deck/src/theme.css`
  (`flow`, `versus`, `split`, `chips`, `segmented`, `tile-grid`) before new CSS.
- Charts from `@chap-blocks/ui` (`UncertaintyAreaChart`, `ResultPlot`) and views from `@learning-material/teaching`.
- Slides from the library (`packages/slides`, browse them at `for-trainers/slide-library`): import by name from
  `@learning-material/slides`, `reuseSlides([latestForecast], part)`. They show this presentation's own snapshot.
- Reuse earlier slides: read the old `material/<collection>/<old>/src/slides.tsx`, copy the exact `title:` of each
  slide you want, add `"@learning-material/<old>": "workspace:*"` to `package.json` (`pnpm install`), import
  `{ presentation as old } from '@learning-material/<old>/slides'` and put `...takeSlides(old, ['Its title'], part)`
  in the slide list. A title that is not there fails with the titles the deck has. Text slides come as they are; a
  slide that draws data keeps the data of the presentation it came from, so check that it is Chap data.
- Hooks only inside components: `content: () => <MySlide />`, never `useX()` in `content` itself.
- Text is translated (`AGENTS.md`, "Translations"): `i18n.t('…')` where it shows, `N_('…')` for titles, parts,
  constants and questions, one text per sentence with `rich()` for bold words and links. Run `pnpm i18n` and commit
  `i18n/en.pot` with the slides.
- Data-reading slides: `useCaseSeries()` / `useDataset()`; guard for <13 values and non-monthly periods (see
  `material/for-trainers/your-data`; setup 2 is weekly). Anything else from Chap (metrics, forecasts, predictions,
  alerts): a request in `src/chap-data.ts` (recipes in `AGENTS.md`, "Chap data"), `pnpm snapshot <collection>/<slug>`,
  then `chap.data.<name>` in the slide.
- Logic shared by two presentations goes to `packages/teaching` with a test. Never edit `vendor/chap-blocks`.
- Writing: plain words, one idea per slide, short sentences, numbers written the way a health officer says them.
  Titles are plain and descriptive ("Mockups of a possible flow"), not rhetorical pairs or teasers. Lists and cards
  in a live deck appear one item at a time (`steps` with `Points` or `Reveal`). A proposal deck says the ideas come
  from internal discussions and asks for feedback; it presents ideas, not decisions. Cut filler: see "Rules" in
  `AGENTS.md`.

## 5. Check against chap-first-brain

Before the deck is shown to anyone, start a fresh subagent that sees only `src/slides.tsx` (and the files it
imports), chap-first-brain's `Vault-overviews/terminology.md` and `Human-input/principles.md`, and chap-core's code
where a slide describes how Chap behaves. Ask it for, in this order: wrong or disputable statements (with the source
that contradicts them), terms that differ from the terminology file or are used in two senses, claims about Chap
software not backed by its code, wording that sounds generated rather than like the team, and slides that could be
cut. The author of a deck is a poor judge of it, so do not skip this or do it yourself. Show the findings to the user
with the deck and fix what they agree with. The first such review found a wrong baseline, a word the team does not
use and an inconsistent claim about which model makes the forecast.

Without a clone of chap-first-brain, run the same review with the terminology from dhis2-chap/user-stories in place
of the vault's two files, and tell the user that the check against the vault was not made.

## 6. Translate (when the user wants it in other languages)

Once the English is final (after step 5): the `translate` skill, "A new or changed presentation". It translates only
the new texts, into `i18n/<lang>.po`, each checked by a second agent and looked at on the exported slides, to be
committed with the presentation. After the push the sync (`sync-translations.yml`) uploads them to Transifex as
unreviewed, for people who know the language to review there. Translating before the text is final means doing it
twice: a changed English text is a new text.

## 7. Verify

```sh
pnpm check          # also checks presentation.yaml against vocabulary.yaml
pnpm dev <slug>
pnpm preview        # the site: is it in the right folder, and do search and the audience filter find it?
```

Open it and click through every slide: no console errors, interactions respond, the layout works at phone width
(≤760px). If a slide states a number from synthetic data, add a test like the "comparisons on the bundled data"
block in `packages/teaching/src/__tests__/teaching.test.ts`, so the text stays true.

## 8. Ship (only when the user asks)

Commit and push to `main` when the user asks; every push to `main` builds the site and deploys it to chap-sandbox
(`.github/workflows/deploy.yml`). Use a branch and a pull request only when the user wants one. Before committing,
check `git status` for edits made in the browser with "Edit text" and for commits from other sessions, and keep them.
