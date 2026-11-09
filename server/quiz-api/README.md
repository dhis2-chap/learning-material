# quiz-api: saved answers for practice presentations

Practice presentations (for example `capacity-building/session-1-practice`) send every answer to `/quiz-api/answers`
on the same host. Trainers read the totals on `for-trainers/quiz-results`, which calls `/quiz-api/results` with a
results key. This folder is the service behind those paths: plain Node 24, the built-in SQLite, no packages.

What is saved per pick: time, presentation, session code, a random participant id made by the browser, question id,
attempt number, option number and label, right or wrong. Free-text answers are saved as text. Nothing else: no IP
address, no name. The site is public, so anyone can send answers; there is a size limit and a limit of 120 answers a
minute per address.

## Run it

| Variable | Default | Meaning |
| --- | --- | --- |
| `RESULTS_KEY` | none | Needed to read results. Long and random; share it with trainers only. Without it, `/results` is off. |
| `DB_PATH` | `data/answers.db` | The SQLite file. Keep it on a volume and back it up. |
| `PORT` | `8787` | |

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
  - traefik.http.routers.chap-quiz.rule=Host(`chap-learning-materials.edvinas.no`) && PathPrefix(`/quiz-api`)
  - traefik.http.routers.chap-quiz.entrypoints=websecure
  - traefik.http.routers.chap-quiz.tls.certresolver=letsencrypt
  - traefik.http.services.chap-quiz.loadbalancer.server.port=8787
```

Or in nginx: `location /quiz-api/ { proxy_pass http://127.0.0.1:8787; proxy_set_header X-Real-IP $remote_addr; }`.

Check it with `curl https://<host>/quiz-api/health` → `{"ok":true}`.

## Endpoints

- `POST /quiz-api/answers`: one answer as JSON (see `parseAnswer` in `app.ts`). `201` when saved.
- `GET /quiz-api/results?presentation=<slug>[&session=<code>]` with `Authorization: Bearer <RESULTS_KEY>`: totals per
  question (people who answered, right first time, first picks and all picks per option) and the free-text answers.
- `GET /quiz-api/health`.

To export everything: `sqlite3 answers.db -csv -header "SELECT * FROM answers" > answers.csv`.
