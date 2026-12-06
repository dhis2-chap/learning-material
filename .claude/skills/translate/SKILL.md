---
name: translate
description: Translate the learning material into a language (French, Portuguese, ...) with agents, and upload it to Transifex as unreviewed translations for people to review. Use when the user asks to translate presentations, fill in a language, or translate new text after slides changed.
---

# Translating the learning material

Translations are made where people make them, in Transifex (AGENTS.md, "Translations"). Agents can give translators a
good first version: it goes up **unreviewed**, and people who know the language review it there. What makes it good:
one glossary a language, the slide around each text, a second agent that checks the first, and a look at the slides.

## Steps

1. **Get what Transifex has**: `tx pull --branch main -l <lang> -f`. It writes `i18n/<lang>.po`, with what people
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
8. **Upload**: `tx push -t --branch main -l <lang>`. Uploaded translations are unreviewed in Transifex; do not mark
   them reviewed. Check the language's numbers there (translated, reviewed 0).
9. **Bring them in**: `tx pull --branch main -l <lang> -f`, delete the `# Translators:` names at the top of the file
   (no personal details in the repository), and commit `i18n/<lang>.po`. The language now shows in the top bar.

After slides change: `pnpm i18n`, `tx push -s --branch main`, then the steps above without `--all`, for only the new
texts.

## What a translator agent is told

- The glossary is binding; a term it lacks is asked for (added to the glossary), not invented per text.
- The audience: district health officers, ministry of health staff and trainers. Plain words, short sentences, the
  tone of the English. Slides have a fixed size and large text: keep about the length of the English.
- Keep every `{{value}}` and tag as written; they may move. Keep Chap, DHIS2, metric names (CRPS, MAE, ...), model
  ids, code, file names and URLs as they are.
- Case numbers on master are simulated; the text must not make them sound real.
