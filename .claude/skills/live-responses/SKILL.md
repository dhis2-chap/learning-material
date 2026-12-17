---
name: live-responses
description: Add live quizzes, polls or feedback questions to a Chap presentation, answered by the room on their phones through a QR code, with totals updating on the presenter's screen. Use when the user asks for a live quiz, live poll, audience questions, Mentimeter-style voting, a QR code on a slide, feedback at the end of a session, or wants a presentation's quiz slides answered from phones.
---

# Live questions answered from phones

A live question is a slide with the question, the answers as they come in, and a QR code. People scan it once and
keep the page open: their phone shows the question the presenter is on (marked "Live now"), and switches when the
presenter moves to the next live slide. Previous and Next on the phone go through the questions shown so far. Everything is anonymous (names on the leaderboard are made up) and goes to the insert-only answers service (`server/quiz-api`).

Read first: `packages/deck/src/Live.tsx` (the blocks), `server/quiz-api/README.md` (the service), and
`material/presentations/session-1/src/slides.tsx` (a full example: join slide, live quizzes, feedback at the end).

## The three kinds

All use one type, `LiveQuestion` (`{ id, question, options?, help?, multiple?, comment? }`); a `QuizQuestion` is one too.

| Kind | How to write it | On the screen |
| --- | --- | --- |
| Quiz | `options` with one `correct: true`, each with an `explanation` | Only how many have answered; "Show the answer" reveals the bars per option, the right one and its explanation, and the leaderboard (top 3) takes the place of the QR code |
| Poll | `options` with no `correct` (e.g. pace: too slow / about right / too fast) | Bars per option |
| Open feedback | no `options`; a short `help` such as "A few words is enough." | The texts, newest first |

In a poll, people can change their pick or send a new text; each person's latest answer counts. Texts are at most
280 characters. In a quiz the first answer counts and cannot be changed.

A poll can take two more things (example: `material/presentations/webinar-series-feedback/src/questions.ts`):

- `comment: { id, question, help? }`: a short text people can add to their pick ("Yes or no, and why"). The phone
  shows a text box under the options, the slide shows the texts under the bars. It is saved under its own `id`, so on
  the results page it goes in `open`.
- `multiple: true`: people pick as many options as they like, then tap Send. Each option is saved as a pick of its
  own (1 picked, 0 not) under `liveOptionId(id, index)`, and a bar is the share of people who picked it. On the
  results page each option is a question of its own with the options "Not picked" and "Picked". Add new options at
  the end: an option is saved under its number.

## The leaderboard

Quiz questions give points: 1000 for a right answer, plus up to 250 for answering fast (gone after 30 seconds). A
question counts from the moment the presenter clicks "Show the answer"; answers after that give nothing, so click it
only when the room is done. Each phone gets a made-up name ("Swift Heron") from the service; nobody types one. The
phone shows its name, and after each answer its points and place. For the final standings, add a slide with
`<LiveLeaderboard />` (top 3; `limit` changes that) after the last quiz question. Polls and feedback give no points.

## Add it to a presentation

1. **Write the questions as data**, next to the slides (`src/questions.ts`), with stable ids prefixed by the
   presentation, e.g. `s2-feedback-pace`. Answers are saved under the id: never reuse an id for a changed question.
   Mark the text for translation with `N_('…')` (`question`, option `label` and `explanation`, `help`): the deck
   translates it where it shows it, also on the phones (AGENTS.md, "Translations").
2. **List them all in `live`** on the `Presentation`, in order. The phone page only knows these questions:

   ```tsx
   export const presentation: Presentation = { slug, label, title, parts, live: [...QUIZ, ...FEEDBACK], slides: [...] };
   ```

3. **One question per slide** with `LivePoll`. Showing the slide switches every phone to that question, so never put
   two `LivePoll`s on one slide:

   ```tsx
   ...FEEDBACK.map((question, index) => ({
       title: `Your feedback ${index + 1}`,
       part: 2,
       content: () => (
           <>
               <Heading kicker="Your feedback" title={`Before you go: ${index + 1} of ${FEEDBACK.length}`} />
               <LivePoll question={question} />
           </>
       ),
   })),
   ```

4. **A join slide early on** with `LiveJoin` (a large QR code; phones show "waiting" there), so people are connected
   before the first question. Put it in a `split` next to a short `Heading` and a `Note` that answers are anonymous.
   `LiveJoinedCount` under the note counts the phones, and each one's made-up name pops in as it joins (the first 50).
5. **Add it to the results page** (`material/for-trainers/quiz-results/src/ResultsView.tsx`, `PRACTICES`) so the
   answers can be read afterwards, per live code. Polls (no `correct` option) need `explanation: ''` on their options.
6. Run `pnpm check`.

`LivePoll` and `LiveJoin` use hooks, and they are components, so they can go straight into slide `content`.

## Good live questions

- Quizzes check one idea from the part just shown, with 3 options; wrong options are mistakes people really make.
  Use Chap's terminology (see AGENTS.md). Explanations say why, in one or two short sentences.
- End a live session with feedback: one poll (pace, or "how sure are you now that you can …") and one open question
  ("What should we explain better next time?"). Read the answers before preparing the next session.
- Webinars: people scan the QR code from the shared screen; "Copy link for the chat" is for those on a laptop.
- Do not ask for names, places or anything personal: the texts are shown to the room.

## How it works (when changing it)

- The presenter's browser makes a room: a random code (`LIVE-7KQ4M2`, in the QR code) and a secret key (stays in that
  browser's localStorage). "New room" makes a fresh one; old answers stay saved but are no longer shown.
- `LivePoll` posts `/quiz-api/open` with the question when shown; `LiveJoin` posts it with `null` (waiting). The first
  open registers the key's hash for the code; only that key can move the room later.
- Phones (`?live=LIVE-…`, rendered by `renderPresentation` instead of the deck) poll `/quiz-api/current` every two
  seconds (the current question and every question shown so far) and post answers to `/quiz-api/answers` with the live code as the session.
- The presenter's slide polls `/quiz-api/live` for totals. Only `LIVE-` codes can be read without the results key;
  practice answers stay private.
- "Show the answer" posts `/quiz-api/reveal` (with the room key); `/quiz-api/current` lists the revealed questions,
  so phones close them and mark the right option. `/quiz-api/leaderboard` counts the scores from the saved rows on
  each request; names come from `server/quiz-api/names.ts` and are never stored.
- The service only inserts rows (`answers`, `rooms`, `opened`, `revealed`). Keep it that way: no update or delete endpoints.

## Trying it locally

```sh
pnpm quiz-api                  # the answers service on :8787 (results key "dev")
pnpm dev <slug> --host         # listen on the wifi too; QR codes then use this computer's wifi address
```

Open the deck on this computer and scan the code with a phone on the same wifi. If the address guess is wrong (VPN,
several networks), set `LIVE_HOST=<address> pnpm dev <slug> --host`. If the phone still cannot connect, the macOS
firewall may be blocking Node: allow incoming connections for it. Without `--host`, the slide says phones cannot open
it. On the hosted site this needs the answers service deployed (see `server/quiz-api/README.md`).
