---
name: new-presentation
description: Create or extend an interactive Chap training/capacity-building presentation in this repo. Use when the user asks for a new presentation, session, workshop deck, training material or slides about Chap, disease forecasting, models, baselines, evaluation or climate data, or wants to tailor an existing presentation to an audience, country or dataset.
---

# Make a Chap presentation

A presentation here is an app in `presentations/<slug>/` built from shared blocks. The goal is a session people
learn from by doing: every key idea gets a slide where participants change something and see the effect.

## 1. Pin down the brief (ask only what you cannot infer)

- **Audience**: who (district health officers, HMIS staff, epidemiologists, data scientists, ministry leads), and what
  they already know.
- **Outcome**: 2–4 things participants can *do* afterwards ("read a backtest", not "understand evaluation").
- **Length and setting**: minutes; presented live, or self-paced from a link.
- **Data**: synthetic only (safe, works offline, numbers can be named in text), or a dataset in Chap Core (their own
  districts; slide text must not depend on specific numbers).
- **Builds on**: which earlier presentation participants have seen. `pnpm dev` lists them; read their `src/slides.tsx`.

## 2. Gather knowledge before writing

1. Read existing presentations and `packages/teaching/src/` so you reuse, not repeat.
2. Read chap-first-brain at `${CHAP_FIRST_BRAIN:-../chap-first-brain}` (read-only):
   - `Vault-overviews/terminology.md`: use these names and definitions; flag any slide wording that conflicts.
   - `Human-input/principles.md`: how the team writes.
   - Search for the topic: `grep -ril "<topic>" "$BRAIN" --include=*.md` and, for meeting notes,
     `grep -ril "<topic>" "$BRAIN/Archive/files/gdrive/meeting-notes"` (DVC; run its `ensure_archive.sh` first if empty).
   If the vault is missing, say so and continue from the code and the user.
3. For how Chap behaves (model templates, baselines, evaluation), check `vendor/chap-blocks` and, if present,
   `../chap-core`. Teach what the software does, not what it might do.
4. The site is public: no personal names, partner-specific details or unpublished results unless the user says so.

## 3. Outline, then confirm

Write the outline in chat: parts (2–4), and per slide its title, the one idea, and the interaction (quiz, playground,
chart toggle, discussion). Pattern that works: title → goals → per part: section divider, idea, hands-on, quick check →
take home → discuss/next. Keep 12–25 slides for 60–90 minutes. Get the user's OK before building.

## 4. Build

```sh
pnpm new <slug> --title "…" --label "Session N" --summary "One sentence" --audience "…"
pnpm install
```

Then edit `presentations/<slug>/src/slides.tsx` and the `chapPresentation` metadata (`duration`, `data`, `tags`)
in its `package.json`.

- Slide blocks from `@learning-material/deck`: `TitleSlide`, `SectionSlide`, `Heading`, `Cards`/`Card`, `Goals`,
  `Callout`, `Note`, `Quiz`, `Takeaways`, `Discussion`. Existing CSS classes in `packages/deck/src/theme.css`
  (`flow`, `versus`, `split`, `chips`, `segmented`, `tile-grid`) before new CSS.
- Charts from `@chap-blocks/ui` (`UncertaintyAreaChart`, `ResultPlot`) and views from `@learning-material/teaching`.
- Reuse earlier slides: add `"@learning-material/<old>": "workspace:*"`, import `<old>/slides`, `reuseSlides(...)`.
- Hooks only inside components: `content: () => <MySlide />`, never `useX()` in `content` itself.
- Data-reading slides: `useCaseSeries()` / `useDataset()`; guard for <13 values and non-monthly periods (see
  `presentations/your-data`). Synthetic-only presentations drop `DataSourceProvider` and `DataSourceButton` from `main.tsx`.
- Logic shared by two presentations goes to `packages/teaching` with a test. Never edit `vendor/chap-blocks`.
- Add `notes` to slides with facilitation tips (shown with N).
- Writing: plain words, one idea per slide, short sentences, numbers written the way a health officer says them.

## 5. Verify

```sh
pnpm check
pnpm dev <slug>
```

Open it and click through every slide: no console errors, interactions respond, the layout works at phone width
(≤760px). If a slide states a number from synthetic data, add a test like the "comparisons on the bundled data"
block in `packages/teaching/src/__tests__/teaching.test.ts`, so the text stays true.

## 6. Ship (only when the user asks)

Commit on a branch, push, and deploy a preview with `pnpm deploy`; production is `pnpm deploy:prod`.
