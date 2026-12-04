# French translation of the seminar on models and evaluation: status

Branch `french-translations`, 4 December 2026. Work in progress; delete this file when the branch is merged.
How the system works and how to use it is in `AGENTS.md`, "Translations".

## Done

- **The translation system.** English stays in the slide sources. `pnpm i18n extract` finds the texts and writes
  gettext catalogs (`i18n/en.pot` and `i18n/fr.po` next to each package), the format Transifex takes. A deck with
  `languages: [fr]` in its `presentation.yaml` is also built in French, at `/<collection>/<slug>/fr/`, and a series
  with it gets `/series/<slug>/fr/`. Text without a translation shows in English.
- **The seminar is marked for French**: its five decks and the series page. The catalogs list what they show,
  1,347 texts: the decks' own, the slides they take from Sessions 1 to 3 and "Metrics together", the deck chrome,
  the shared views, and the words on the series page.
- **Commands**: `pnpm i18n extract | status | check | build`, and `pnpm dev --lang fr`. `check` is part of
  `pnpm check`, `build` part of `pnpm build`.
- **Checked**: typecheck, lint, the tests in `config/i18n/units.test.ts`, `pnpm i18n check`, a French build of the
  five decks and the French series page with its links. Not yet: the full `pnpm check`, and the French decks in a
  browser.

## Not done

- **The French text.** 6 of 1,347 texts are translated, as a trial (in `seminar-models`). Translating waits for a
  reordering of the seminar's slides that is under way on `main`; after it, run `pnpm i18n extract` here and
  translate. `pnpm i18n status` shows how far each catalog is.
- **French terms for Chap.** There is no agreed French glossary. The plan is « modèle configuré », « modèle
  entraîné », « modèle de référence » (baseline model), « prévision probabiliste », « paquet de modélisation », and to
  keep « backtest ». A French speaker should review the terms and the text.
- **Words the rules miss.** A few lower-case words shown on slides (`'week'`, `'month'`, `'period'` in
  `seminar-models`) need the marker `/* i18n */` in the source to be listed.
- **Sentences built by code** reach the translator in pieces (for example "1 in 10 possible values is above" and
  ", and 1 in 10 below {0}"). They can be translated as they are; writing each as one text in the source gives
  better French.
- **Numbers and dates** on the slides keep their English format.
- **Text inside chap-blocks components** (`vendor/`) is not listed, and stays English.
- **Transifex.** `.tx/config` lists every catalog as a resource, but the organisation and project in it
  (`hisp-uio`, `chap-learning-material`, set in `scripts/i18n.ts`) are placeholders, and nothing has been pushed to
  or tried against Transifex.

## To know

- The catalogs on this branch were extracted from `main` as of commit e6ab40c. Changes to the English text since
  then show up as new or `fuzzy` texts at the next `pnpm i18n extract`.
- Thumbs and comments under slides are saved by slide title, so those from a French deck are stored under the
  French titles.
