---
name: translate
description: Translate the learning material into a language (French, Portuguese, ...) with agents, and upload it to Transifex as unreviewed translations for people to review. Use when the user asks to translate a new or changed presentation, translate presentations, fill in a language, or translate new text after slides changed. Needs no Transifex access.
---

# Translating the learning material

Translations are made where people make them, in Transifex (AGENTS.md, "Translations"). Agents can give translators a
good first version: it goes up **unreviewed**, and people who know the language review it there. What makes it good:
one glossary a language, the slide around each text, a second agent that checks the first, and a look at the slides.

**No Transifex access is needed.** The translations go into `i18n/<lang>.po` in the repository and are committed with
the slides; `pnpm translations:sync` (the workflow `sync-translations.yml`, or a maintainer) uploads to Transifex the
ones it has no translation for yet, and brings back what translators changed there. A text Transifex has translated
keeps its translation: to change one, change it in Transifex, or ask a maintainer.

## A new or changed presentation

The usual case: only its new texts, into the languages there are (`ls i18n/*.po`, French and Portuguese now).

1. `pnpm i18n`, so `i18n/en.pot` has the new texts. Text the presentation shares with others (a slide taken with
   `takeSlides`, "Take home", ...) is translated already.
2. For each language: `node scripts/translate.mjs batches <lang> <dir>` gives only the texts `i18n/<lang>.po` has no
   translation for. Then steps 4 and 6 below: one agent translates, another checks. Then step 7 for the presentation
   only: `pnpm export <slug> --pdf --lang <lang>` against the English.
3. Commit `i18n/en.pot` and `i18n/<lang>.po` with the presentation. Run `pnpm check` first: it fails on a translation
   that loses a `{{value}}` or a tag. The sync uploads them as unreviewed; nothing more to do.

## A whole language

1. **Get what Transifex has**: `i18n/<lang>.po` in the repository is what Transifex had at the last sync; for a new
   language a maintainer runs `tx pull --branch main -l <lang> -f`. It has what people
   translated already (keep it unless it is wrong for this text) and the language's plural forms (French and
   Portuguese have 3 in Transifex: one, many, other; "many" is for millions and is the same as "other").
2. **Glossary**: `glossary-<lang>.md` next to this file: style (register, typography, what stays English) and the
   terms, taken from what people translated for the modeling app, Chap Core and chap-blocks in the same Transifex
   project (download them with the Transifex API), and the team's terms (`material/guides/glossary/src/data/
   terminology.json`). For a new language, have one agent write it and another, as a public-health translator, check
   it. When the material brings new terms, add them; the glossary is what keeps 4,000 texts consistent.
3. **Batches**: `node scripts/translate.mjs batches <lang> <dir>` (a folder outside the repository; `--all` also gives
   the texts translated already, with their translation as `now`). One batch is about one presentation, in the order of
   the site.
4. **Translate, then check** each batch, one agent each (a workflow), all following the glossary:
   - the translator reads the batch and, for context, the `files` each text comes from (the slide around it), and
     writes `<dir>/bNN.<lang>.json`: `{ "<msgid>": "…" }`, a plural as a list of the language's forms;
   - a second agent, who did not translate it, compares every text with the English for meaning, terms, tone and
     length, fixes what is wrong in place, and runs `node scripts/translate.mjs po <lang> <dir>` to see that values
     (`{{count}}`) and tags (`<strong>`, `<link/>`) are kept.
5. **Consistency**: one agent a language reads all of it for terms translated two ways and for the same English text
   given different translations in different places.
6. **Put it together**: `node scripts/translate.mjs po <lang> <dir>` writes `i18n/<lang>.po`, or lists what to fix.
   `pnpm i18n --check` checks the same for every `.po`, also for what comes back from Transifex.
7. **Look at the slides**: `pnpm export --all --pdf --lang <lang>` against the same in English. A slide on more
   pages, or cut off, only in the translation: shorten the translation (never the font). Open a few decks with
   `?lang=<lang>` in `pnpm dev`.
8. **Commit** `i18n/<lang>.po` (and the glossary). The language now shows in the top bar and on the overview.
9. **Upload**: the sync after the push (`.github/workflows/sync-translations.yml`), or `pnpm translations:sync` with a
   Transifex token (`--dry-run` first: it lists what it would upload). It uploads them unreviewed, brings the file back
   without the translators' names (no personal details in the repository), and never overwrites a translation
   Transifex has. Do not mark uploaded translations reviewed. To replace translations Transifex has (a language
   redone, texts shortened), a maintainer runs `tx push -t --branch main -l <lang>`, then `pnpm translations:sync`.

## What a translator agent is told

- The glossary is binding; a term it lacks is asked for (added to the glossary), not invented per text.
- The audience: district health officers, ministry of health staff and trainers. Plain words, short sentences, the
  tone of the English. Slides have a fixed size and large text: keep about the length of the English.
- Keep every `{{value}}` and tag as written; they may move. Keep Chap, DHIS2, metric names (CRPS, MAE, ...), model
  ids, code, file names and URLs as they are.
- Case numbers on master are simulated; the text must not make them sound real.
