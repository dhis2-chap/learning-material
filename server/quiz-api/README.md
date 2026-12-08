# quiz-api: saved answers for practice presentations

Forms (`material/forms/`, such as the setup survey) are saved whole, as JSON, one row each time someone sends one, in
the table `forms`; they are read behind the results key too. What is in them is what people typed, such as their
country and who uses Chap there, so keep the results key to the team.

Practice presentations (for example `presentations/session-1-practice`) send every answer to `/quiz-api/answers`
on the same host. Trainers read the totals on `for-trainers/quiz-results`, which calls `/quiz-api/results` with a
results key. This folder is the service behind those paths: plain Node 24, the built-in SQLite, no packages.

What is saved per pick: time, presentation, session code, a random participant id made by the browser, question id,
attempt number, option number and label, right or wrong. Free-text answers are saved as text. Nothing else: no IP
address, no name. The site is public, so anyone can send answers; there is a size limit and a limit of 300 answers a
minute per address (a whole room on one wifi often shares an address).

Live questions (`LivePoll` in the deck) use the same table. The presenter's browser makes a random session code such as
`LIVE-7KQ4M2` and puts it in the QR code; phones send their answers under it. Totals for a `LIVE-` code can be read
without the results key, one question at a time, because the room sees them on the screen anyway. Practice answers
(any other code) stay behind the key.

The deck's "Was this slide clear?" buttons use the same table too: a thumb is a pick (1 up, 0 down) and a comment is a
text, both under the question id `slide-<the slide's title as a slug>`, with the title as label. They are read on
`for-trainers/quiz-results` with the results key.

Phones show only the question on the presenter's screen. Each time the presenter shows a live question, their browser
adds a row to `opened`; phones ask for the latest one every two seconds. The first `open` for a code registers the
presenter's key (a random key that never leaves their browser, stored only as a hash in `rooms`), so nobody else with
the code can switch the room's question. The service still only inserts: nothing is ever changed or deleted.

A live quiz has a leaderboard. When the presenter shows the answer to a question, their browser adds a row to
`revealed`; from then on the question counts. A person's first pick counts, and only if it came before the answer was
shown: 1000 points when right, plus up to 250 for speed (falling evenly to nothing 30 seconds after the question was
first shown; see `pointsFor` in `app.ts`). Nobody types a name: the service gives each participant id a made-up one
("Swift Heron") from the lists in `names.ts`, worked out on each request and never stored. Phones say themselves
whether a pick was right, so someone who wants to can cheat; this is a game, not a test.

The Session 5 workbook checks a participant's progress in a training Chap Core. Everyone signs in with the same
login, so the workbook makes each participant a label, a word and four digits such as `Pepper9168`, and the Task 1
button puts it at the start of their decision name. The service reads the datasets, backtests and prediction setups
from Chap Core with a `viewer` token, and returns what has that label: the data (org units, weeks, covariates), the
evaluations (model, horizon, and the comparison with the baseline the Modeling App shows, from the backtest
specification) and the prediction setups, found through their evaluation. Anyone on the training
instance already sees these in the Modeling App. The token stays on the server. Each time the stage found for a browser
and label changes (`none`, `imported`, `evaluated`, `setup`), a row goes into `progress`, so trainers see when people
got where, next to their task feedback. Chap Core is read at most every 15 seconds, however many people check.

## Run it

| Variable | Default | Meaning |
| --- | --- | --- |
| `RESULTS_KEY` | none | Needed to read results. Long and random; share it with trainers only. Without it, `/results` is off. |
| `DB_PATH` | `data/answers.db` | The SQLite file. Keep it on a volume and back it up. |
| `ANSWERS_PER_MINUTE` | `300` | Per address. Raise it for very large rooms on one connection. |
| `PORT` | `8787` | |
| `CHAP_PROGRESS_URL` | none | The training Chap Core, e.g. `https://chap-learning.edvinas.no`. With the token, switches on `/progress`. |
| `CHAP_PROGRESS_TOKEN` | none | A Chap Core named token with the `viewer` tier. Never an analyst or admin token. |
| `TRAINING_DHIS2_URL`, `TRAINING_DHIS2_USERNAME`, `TRAINING_DHIS2_PASSWORD` | none | The shared participant login of a training DHIS2, which the workbook's "Open the Modeling App" signs in with. Public by design while a training runs: an account with the Modeling App only, changed or removed when the training ends. |

```sh
# Locally, from the repository root (results key "dev"); presentations started with `pnpm dev` forward /quiz-api here.
pnpm quiz-api

# On the server, with Docker
docker build -t chap-quiz-api server/quiz-api
docker run -d --name chap-quiz-api --restart unless-stopped \
  -e RESULTS_KEY="$(openssl rand -hex 24)" -v chap-quiz-data:/data chap-quiz-api
```

## Route it next to the site

The service must answer on the **same host** as the site, under `/quiz-api`; it accepts paths with or without that
prefix. With Traefik and Docker labels, for example:

```yaml
labels:
  - traefik.enable=true
  - traefik.http.routers.chap-quiz.rule=Host(`chap-sandbox.dhis2.org`) && PathPrefix(`/quiz-api`)
  - traefik.http.routers.chap-quiz.entrypoints=websecure
  - traefik.http.routers.chap-quiz.tls.certresolver=letsencrypt
  - traefik.http.services.chap-quiz.loadbalancer.server.port=8787
```

Or in nginx: `location /quiz-api/ { proxy_pass http://127.0.0.1:8787; proxy_set_header X-Real-IP $remote_addr; }`.

Check it with `curl https://<host>/quiz-api/health` → `{"ok":true}`.

## Endpoints

- `POST /quiz-api/answers`: one answer as JSON (see `parseAnswer` in `app.ts`). `201` when saved.
- `POST /quiz-api/answers/once` accepts the same body for task feedback. It saves the first answer for a participant,
  session, presentation and question. It returns `201` on insertion, `200` on an identical retry, and `409` if a different answer already exists.
- `GET /quiz-api/results?presentation=<slug>[&session=<code>]` with `Authorization: Bearer <RESULTS_KEY>`: totals per
  question (people who answered, right first time, first picks and all picks per option) and the free-text answers.
- `GET /quiz-api/feedback` with `Authorization: Bearer <RESULTS_KEY>`: `{ slides: [{ presentation, slide, title, up,
  down, comments: [{ text, session, receivedAt }], lastAt }] }`, latest first. A person's latest thumb per slide counts.
- `GET /quiz-api/live?presentation=<slug>&session=LIVE-…&question=<id>`: no key. For one question in one live session:
  people who answered, each person's latest pick counted per option, and each person's latest text (newest first).
  Only codes starting with `LIVE-` are served.
- `POST /quiz-api/open`: `{ presentation, session: "LIVE-…", key, question }` from the presenter's browser; `question`
  null means "waiting". `403` when the code belongs to another key.
- `GET /quiz-api/current?presentation=<slug>&session=LIVE-…`: `{ question, openedAt, released, revealed }`: what phones show now, every
  question shown so far (phones can go back to those), and the questions whose answer has been shown.
- `POST /quiz-api/reveal`: `{ presentation, session: "LIVE-…", key, question }` from the presenter's browser when the
  answer is shown. `403` when the key is not the room's.
- `GET /quiz-api/leaderboard?presentation=<slug>&session=LIVE-…[&participant=<id>][&limit=10]`: no key.
  `{ players, top: [{ rank, name, score, right }], you }`; `you` is the participant asked for, with their points per question.
- `GET /quiz-api/progress?label=<Heron42>[&presentation=<slug>&session=<code>&participant=<id>]`: no key.
  `{ label, stage, datasets, evaluations, setups }` for names starting with the label (see `progress.ts`). Records the
  stage when the presentation, session and participant are given. `503` when Chap Core is not set up, `502` when it does
  not answer.
- `GET /quiz-api/progress/evaluation?label=<Heron42>[&orgUnit=<id>]`: no key. `{ label, orgUnits, orgUnit,
  evaluations, reported }` for the workbook's evaluation plot: the latest evaluation of each model under the label, its
  forecasts at the 10, 25, 50, 75 and 90% quantiles in one org unit, and what was reported there. Org units are named
  from the training DHIS2 with its shared login, when set. Finished evaluations do not change, so their reads are kept.
- `GET /quiz-api/progress/all?presentation=<slug>` with `Authorization: Bearer <RESULTS_KEY>`: every label found in
  Chap Core or checked from the workbook, with when it was imported, evaluated and made a prediction setup, and how
  many browsers checked it.
- `GET /quiz-api/training-login`: no key. `{ url, username, password }` of the training DHIS2's shared login, `503`
  when the server has none. The workbook signs in with it from the same site (dhis2.org, on the DHIS2 CORS allowlist),
  as chap.dhis2.org's "Try the demo" does.
- `POST /quiz-api/forms`: `{ form: <slug>, participant, answers: {…} }`, a filled-in form from `material/forms/` (such
  as `forms/setup-survey`), under 64 KB. `201` when saved. Sending again adds a row.
- `GET /quiz-api/forms?form=<slug>` with `Authorization: Bearer <RESULTS_KEY>`: `{ form, submissions: [{ receivedAt,
  participant, answers }] }`, newest first. Read on `for-trainers/quiz-results`, "Survey answers".
- `GET /quiz-api/health`.

To export everything: `sqlite3 answers.db -csv -header "SELECT * FROM answers" > answers.csv`.
