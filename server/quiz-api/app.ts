// The answers service behind /quiz-api: practice presentations save each pick here, and the quiz-results
// presentation reads the totals with the results key. Plain Node (http + the built-in SQLite), no packages,
// so it runs from this folder with `node main.ts` on the NREC server.
import { createHash, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { assignNames } from './names.ts';
import { type ChapReader, LABEL, matchLabel, overview, readEvaluationPlot, readSpecifications, summarizeProgress } from './progress.ts';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SESSION = /^[A-Z0-9][A-Z0-9-]{0,31}$/;
/** Live session codes: made at random by the presenter's browser. Only these can be read without the results key. */
export const LIVE_SESSION = /^LIVE-[A-Z0-9]{6,12}$/;
const PARTICIPANT = /^[A-Za-z0-9-]{8,64}$/;
const MAX_BODY = 8 * 1024;
/** A filled-in form, such as the setup survey with a card for each DHIS2 instance, is larger than one answer. */
const MAX_FORM = 64 * 1024;

export interface Answer {
    presentation: string;
    session: string;
    participant: string;
    question: string;
    /** 1 for the first pick on this question, 2 for the second, ... */
    attempt: number;
    choice: number | null;
    label: string | null;
    correct: boolean | null;
    /** Free-text answers have text and no choice. */
    text: string | null;
}

export const openDatabase = (path: string) => {
    const db = new DatabaseSync(path);
    db.exec(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS answers (
            id INTEGER PRIMARY KEY,
            received_at TEXT NOT NULL,
            presentation TEXT NOT NULL,
            session TEXT NOT NULL,
            participant TEXT NOT NULL,
            question TEXT NOT NULL,
            attempt INTEGER NOT NULL,
            choice INTEGER,
            label TEXT,
            correct INTEGER,
            text TEXT
        );
        CREATE INDEX IF NOT EXISTS answers_by_presentation ON answers (presentation, session);
        CREATE INDEX IF NOT EXISTS answers_by_question ON answers (presentation, session, question);
        -- Live rooms: the first presenter to open a question under a LIVE- code registers a key; only that key can
        -- open questions there later. Then one row per question the presenter shows; phones show the latest.
        CREATE TABLE IF NOT EXISTS rooms (
            session TEXT PRIMARY KEY,
            presentation TEXT NOT NULL,
            key_hash TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS opened (
            id INTEGER PRIMARY KEY,
            received_at TEXT NOT NULL,
            presentation TEXT NOT NULL,
            session TEXT NOT NULL,
            question TEXT
        );
        CREATE INDEX IF NOT EXISTS opened_by_session ON opened (session, id);
        -- One row each time the presenter shows the answer to a live quiz question. The first one per question
        -- counts: answers that arrive later give no points.
        CREATE TABLE IF NOT EXISTS revealed (
            id INTEGER PRIMARY KEY,
            received_at TEXT NOT NULL,
            presentation TEXT NOT NULL,
            session TEXT NOT NULL,
            question TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS revealed_by_session ON revealed (session, id);
        -- What a participant's progress check found in the training Chap Core: one row each time the stage it found
        -- for a browser and practice label changes, so trainers see when people got where, next to their feedback.
        CREATE TABLE IF NOT EXISTS progress (
            id INTEGER PRIMARY KEY,
            received_at TEXT NOT NULL,
            presentation TEXT NOT NULL,
            session TEXT NOT NULL,
            participant TEXT NOT NULL,
            label TEXT NOT NULL,
            stage TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS progress_by_label ON progress (presentation, label, participant, id);
        -- Forms (material/forms/): one row each time someone sends a form, its answers as JSON. Sending again adds a
        -- row; the team reads them behind the results key.
        CREATE TABLE IF NOT EXISTS forms (
            id INTEGER PRIMARY KEY,
            received_at TEXT NOT NULL,
            form TEXT NOT NULL,
            participant TEXT NOT NULL,
            answers TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS forms_by_form ON forms (form, id);
    `);
    return db;
};

const text = (value: unknown, max: number) => (typeof value === 'string' && value.trim() && value.length <= max ? value.trim() : null);

/** Checks a posted answer; returns it cleaned, or a reason it was refused. */
export const parseAnswer = (body: unknown): Answer | string => {
    if (!body || typeof body !== 'object') return 'expected a JSON object';
    const input = body as Record<string, unknown>;
    const presentation = text(input.presentation, 64);
    const question = text(input.question, 64);
    const participant = text(input.participant, 64);
    const session = (text(input.session, 32) ?? 'NONE').toUpperCase();
    if (!presentation || !SLUG.test(presentation)) return 'presentation must be a slug';
    if (!question || !SLUG.test(question)) return 'question must be a slug';
    if (!participant || !PARTICIPANT.test(participant)) return 'participant must be 8-64 letters, digits or hyphens';
    if (!SESSION.test(session)) return 'session code must be letters, digits and hyphens';
    const attempt = Number.isInteger(input.attempt) ? (input.attempt as number) : 1;
    if (attempt < 1 || attempt > 50) return 'attempt out of range';
    const answerText = typeof input.text === 'string' ? input.text.trim().slice(0, 2000) : null;
    if (answerText !== null) {
        if (!answerText) return 'empty answer';
        // A comment on a slide carries the slide's title as its label.
        return { presentation, session, participant, question, attempt, choice: null, label: text(input.label, 300), correct: null, text: answerText };
    }
    if (!Number.isInteger(input.choice) || (input.choice as number) < 0 || (input.choice as number) > 25) return 'choice must be an option number';
    return {
        presentation,
        session,
        participant,
        question,
        attempt,
        choice: input.choice as number,
        label: text(input.label, 300),
        correct: typeof input.correct === 'boolean' ? input.correct : null,
        text: null,
    };
};

export interface FormSubmission {
    form: string;
    participant: string;
    /** What the form sent, kept as it came: the form's page knows how to read it. */
    answers: Record<string, unknown>;
}

/** Checks a sent form; returns it cleaned, or a reason it was refused. */
export const parseForm = (body: unknown): FormSubmission | string => {
    if (!body || typeof body !== 'object') return 'expected a JSON object';
    const input = body as Record<string, unknown>;
    const form = text(input.form, 64);
    const participant = text(input.participant, 64);
    if (!form || !SLUG.test(form)) return 'form must be a slug';
    if (!participant || !PARTICIPANT.test(participant)) return 'participant must be 8-64 letters, digits or hyphens';
    const answers = input.answers;
    if (!answers || typeof answers !== 'object' || Array.isArray(answers)) return 'answers must be an object';
    if (!Object.keys(answers).length) return 'empty form';
    return { form, participant, answers: answers as Record<string, unknown> };
};

/** Every submission of a form, newest first. */
export const readForms = (db: DatabaseSync, form: string) =>
    (db.prepare('SELECT received_at AS receivedAt, participant, answers FROM forms WHERE form = ? ORDER BY id DESC').all(form) as
        { receivedAt: string; participant: string; answers: string }[])
        .map(row => ({ ...row, answers: JSON.parse(row.answers) as Record<string, unknown> }));

export interface QuestionResult {
    question: string;
    /** People who answered at all. */
    participants: number;
    /** People whose first pick was right. */
    firstRight: number;
    /** Every option picked first, and how many people did so. */
    firstPicks: { choice: number; label: string | null; correct: boolean | null; count: number }[];
    /** Every pick, first or later: wrong options people tried before finding the answer. */
    allPicks: { choice: number; label: string | null; correct: boolean | null; count: number }[];
    texts: { text: string; session: string; receivedAt: string }[];
}

export interface Results {
    presentation: string;
    session: string | null;
    sessions: { session: string; participants: number; lastAnswer: string }[];
    participants: number;
    questions: QuestionResult[];
}

/** Totals per question for one presentation, optionally for one session code. */
export const readResults = (db: DatabaseSync, presentation: string, session: string | null): Results => {
    const filter = session ? 'presentation = ? AND session = ?' : 'presentation = ?';
    const params = session ? [presentation, session] : [presentation];
    const all = <T>(sql: string) => db.prepare(sql).all(...params) as T[];
    const sessions = db
        .prepare(`SELECT session, COUNT(DISTINCT participant) AS participants, MAX(received_at) AS lastAnswer
                  FROM answers WHERE presentation = ? GROUP BY session ORDER BY lastAnswer DESC`)
        .all(presentation) as Results['sessions'];
    const participants = all<{ n: number }>(`SELECT COUNT(DISTINCT participant) AS n FROM answers WHERE ${filter}`)[0]?.n ?? 0;
    // The first pick per person and question: the lowest attempt that arrived (a lost request must not hide it).
    const firstPicks = all<{ question: string; choice: number; label: string | null; correct: number | null; count: number }>(`
        WITH ranked AS (
            SELECT question, choice, label, correct,
                   ROW_NUMBER() OVER (PARTITION BY participant, question ORDER BY attempt, id) AS position
            FROM answers WHERE ${filter} AND choice IS NOT NULL
        )
        SELECT question, choice, MAX(label) AS label, MAX(correct) AS correct, COUNT(*) AS count
        FROM ranked WHERE position = 1 GROUP BY question, choice ORDER BY question, choice`);
    const allPicks = all<{ question: string; choice: number; label: string | null; correct: number | null; count: number }>(`
        SELECT question, choice, MAX(label) AS label, MAX(correct) AS correct, COUNT(*) AS count
        FROM answers WHERE ${filter} AND choice IS NOT NULL GROUP BY question, choice ORDER BY question, choice`);
    const people = all<{ question: string; n: number }>(`
        SELECT question, COUNT(DISTINCT participant) AS n FROM answers WHERE ${filter} GROUP BY question`);
    const texts = all<{ question: string; text: string; session: string; receivedAt: string }>(`
        SELECT question, text, session, received_at AS receivedAt FROM answers WHERE ${filter} AND text IS NOT NULL
        ORDER BY received_at DESC LIMIT 500`);

    const toBool = (value: number | null) => (value === null ? null : value === 1);
    const pick = ({ choice, label, correct, count }: (typeof allPicks)[number]) => ({ choice, label, correct: toBool(correct), count });
    const questions = people.map(({ question, n }): QuestionResult => {
        const first = firstPicks.filter(row => row.question === question).map(pick);
        return {
            question,
            participants: n,
            firstRight: first.filter(row => row.correct).reduce((sum, row) => sum + row.count, 0),
            firstPicks: first,
            allPicks: allPicks.filter(row => row.question === question).map(pick),
            texts: texts.filter(row => row.question === question).map(({ text, session, receivedAt }) => ({ text, session, receivedAt })),
        };
    });
    return { presentation, session, sessions, participants, questions };
};

export interface SlideFeedback {
    presentation: string;
    /** The slide's id: `slide-` and its title as a slug. */
    slide: string;
    /** The slide's title when the latest feedback was sent. */
    title: string | null;
    /** People whose latest thumb on this slide is up, and down. */
    up: number;
    down: number;
    comments: { text: string; session: string; receivedAt: string }[];
    lastAt: string;
}

/**
 * What people said about each slide, across presentations, latest first. The deck saves a thumb as a pick (1 up,
 * 0 down) and a comment as a text, both under the question id `slide-<title as a slug>`.
 */
export const readFeedback = (db: DatabaseSync): SlideFeedback[] => {
    const slides = db
        .prepare(`SELECT presentation, question AS slide, MAX(received_at) AS lastAt FROM answers
                  WHERE question LIKE 'slide-%' GROUP BY presentation, question ORDER BY lastAt DESC LIMIT 2000`)
        .all() as { presentation: string; slide: string; lastAt: string }[];
    // With MAX(id), SQLite takes the other columns from that row: the latest title.
    const titles = db
        .prepare(`SELECT presentation, question AS slide, label, MAX(id) FROM answers
                  WHERE question LIKE 'slide-%' AND label IS NOT NULL GROUP BY presentation, question`)
        .all() as { presentation: string; slide: string; label: string }[];
    const thumbs = db
        .prepare(`
            WITH ranked AS (
                SELECT presentation, question, choice,
                       ROW_NUMBER() OVER (PARTITION BY presentation, question, participant ORDER BY id DESC) AS position
                FROM answers WHERE question LIKE 'slide-%' AND choice IS NOT NULL
            )
            SELECT presentation, question AS slide, SUM(choice = 1) AS up, SUM(choice = 0) AS down
            FROM ranked WHERE position = 1 GROUP BY presentation, question`)
        .all() as { presentation: string; slide: string; up: number; down: number }[];
    const comments = db
        .prepare(`SELECT presentation, question AS slide, text, session, received_at AS receivedAt FROM answers
                  WHERE question LIKE 'slide-%' AND text IS NOT NULL ORDER BY id DESC LIMIT 2000`)
        .all() as { presentation: string; slide: string; text: string; session: string; receivedAt: string }[];
    const same = (a: { presentation: string; slide: string }) => (b: { presentation: string; slide: string }) =>
        a.presentation === b.presentation && a.slide === b.slide;
    return slides.map(slide => {
        const thumb = thumbs.find(same(slide));
        return {
            ...slide,
            title: titles.find(same(slide))?.label ?? null,
            up: thumb?.up ?? 0,
            down: thumb?.down ?? 0,
            comments: comments.filter(same(slide)).map(({ text, session, receivedAt }) => ({ text, session, receivedAt })),
        };
    });
};

export interface LiveResult {
    /** People who answered this question in this live session. */
    participants: number;
    /** Each person's latest pick, counted per option: people may change their mind while the poll is open. */
    picks: { choice: number; count: number }[];
    /** Each person's latest text, newest first. */
    texts: { text: string; receivedAt: string }[];
}

/** The answers to one question in one live session: what the room sees on the presenter's screen. */
export const readLive = (db: DatabaseSync, presentation: string, session: string, question: string): LiveResult => {
    const latest = db
        .prepare(`
            WITH ranked AS (
                SELECT choice, text, received_at,
                       ROW_NUMBER() OVER (PARTITION BY participant ORDER BY id DESC) AS position
                FROM answers WHERE presentation = ? AND session = ? AND question = ?
            )
            SELECT choice, text, received_at AS receivedAt FROM ranked WHERE position = 1 ORDER BY receivedAt DESC LIMIT 2000`)
        .all(presentation, session, question) as { choice: number | null; text: string | null; receivedAt: string }[];
    const counts = new Map<number, number>();
    for (const row of latest) if (row.choice !== null) counts.set(row.choice, (counts.get(row.choice) ?? 0) + 1);
    return {
        participants: latest.length,
        picks: [...counts].sort(([a], [b]) => a - b).map(([choice, count]) => ({ choice, count })),
        texts: latest.filter(row => row.text !== null).slice(0, 200).map(row => ({ text: row.text!, receivedAt: row.receivedAt })),
    };
};

const digest = (value: string) => createHash('sha256').update(value).digest();
const sameKey = (given: string, expected: string) => timingSafeEqual(digest(given), digest(expected));

const PRESENTER_KEY = /^[A-Za-z0-9_-]{16,128}$/;

/** A presenter's "now showing this question" (or no question: waiting). Returns a reason when it is refused. */
export const parseOpen = (body: unknown) => {
    if (!body || typeof body !== 'object') return 'expected a JSON object';
    const input = body as Record<string, unknown>;
    const presentation = typeof input.presentation === 'string' ? input.presentation : '';
    const session = typeof input.session === 'string' ? input.session.toUpperCase() : '';
    const key = typeof input.key === 'string' ? input.key : '';
    const question = input.question === null || input.question === undefined ? null : String(input.question);
    if (!SLUG.test(presentation)) return 'presentation must be a slug';
    if (!LIVE_SESSION.test(session)) return 'session must be a live code (LIVE-…)';
    if (!PRESENTER_KEY.test(key)) return 'presenter key must be 16-128 letters, digits, - or _';
    if (question !== null && (question.length > 64 || !SLUG.test(question))) return 'question must be a slug';
    return { presentation, session, key, question };
};

/**
 * The question the presenter shows now (null while they wait or before they start), and every question shown so far
 * in this live session, so phones can go back to earlier ones.
 */
export const readCurrent = (db: DatabaseSync, presentation: string, session: string) => {
    const row = db
        .prepare('SELECT question, received_at AS openedAt FROM opened WHERE presentation = ? AND session = ? ORDER BY id DESC LIMIT 1')
        .get(presentation, session) as { question: string | null; openedAt: string } | undefined;
    const released = db
        .prepare('SELECT DISTINCT question FROM opened WHERE presentation = ? AND session = ? AND question IS NOT NULL')
        .all(presentation, session) as { question: string }[];
    const revealed = db
        .prepare('SELECT DISTINCT question FROM revealed WHERE presentation = ? AND session = ?')
        .all(presentation, session) as { question: string }[];
    return {
        question: row?.question ?? null,
        openedAt: row?.openedAt ?? null,
        released: released.map(item => item.question),
        revealed: revealed.map(item => item.question),
    };
};

/** A right answer gives this many points, however late it comes (before the answer is shown). */
export const RIGHT_POINTS = 1000;
/** A right answer at once gives this many more; the bonus falls evenly to nothing over `SPEED_WINDOW_MS`. */
export const SPEED_BONUS = 250;
export const SPEED_WINDOW_MS = 30_000;

/**
 * Points for a right answer that came `ms` after the question was shown. The bonus is small on purpose: phones see a
 * new question up to two seconds apart, so speed should not decide much.
 */
export const pointsFor = (ms: number | null) =>
    RIGHT_POINTS + (ms === null ? 0 : Math.round(SPEED_BONUS * Math.min(1, Math.max(0, 1 - ms / SPEED_WINDOW_MS))));

export interface Player {
    rank: number;
    name: string;
    score: number;
    /** Questions answered right. */
    right: number;
}

export interface Leaderboard {
    /** Everyone who has joined this live session. */
    players: number;
    top: Player[];
    /** The participant asked for: their place, and their points per question whose answer has been shown. */
    you: (Player & { questions: Record<string, number> }) | null;
}

/**
 * The scores in one live session. Only questions whose answer the presenter has shown count, so the scores never give
 * an answer away. Each person's first pick counts, and only if it came before the answer was shown.
 */
export const readLeaderboard = (db: DatabaseSync, presentation: string, session: string, participant: string | null, limit = 10): Leaderboard => {
    const joined = db
        .prepare('SELECT participant FROM answers WHERE presentation = ? AND session = ? GROUP BY participant ORDER BY MIN(id)')
        .all(presentation, session) as { participant: string }[];
    const names = assignNames(session, joined.map(row => row.participant));
    const picks = db
        .prepare(`
            WITH first_open AS (
                SELECT question, MIN(received_at) AS openedAt FROM opened
                WHERE presentation = ?1 AND session = ?2 AND question IS NOT NULL GROUP BY question
            ),
            first_reveal AS (
                SELECT question, MIN(received_at) AS revealedAt FROM revealed
                WHERE presentation = ?1 AND session = ?2 GROUP BY question
            ),
            ranked AS (
                SELECT participant, question, correct, received_at AS answeredAt,
                       ROW_NUMBER() OVER (PARTITION BY participant, question ORDER BY id) AS position
                FROM answers WHERE presentation = ?1 AND session = ?2 AND choice IS NOT NULL
            )
            SELECT ranked.participant, ranked.question, ranked.correct, ranked.answeredAt, first_open.openedAt
            FROM ranked
            JOIN first_reveal ON first_reveal.question = ranked.question
            LEFT JOIN first_open ON first_open.question = ranked.question
            WHERE ranked.position = 1 AND ranked.answeredAt <= first_reveal.revealedAt`)
        .all(presentation, session) as { participant: string; question: string; correct: number | null; answeredAt: string; openedAt: string | null }[];

    const scores = new Map(joined.map(row => [row.participant, { score: 0, right: 0, questions: {} as Record<string, number> }]));
    for (const pick of picks) {
        const entry = scores.get(pick.participant);
        if (!entry) continue;
        const points = pick.correct === 1 ? pointsFor(pick.openedAt ? Date.parse(pick.answeredAt) - Date.parse(pick.openedAt) : null) : 0;
        entry.questions[pick.question] = points;
        entry.score += points;
        if (pick.correct === 1) entry.right += 1;
    }
    // Highest score first; the sort keeps people with the same score in the order they joined.
    const ranked = [...scores]
        .sort(([, a], [, b]) => b.score - a.score)
        .map(([id, entry], index) => ({ id, rank: index + 1, name: names.get(id) ?? '', ...entry }));
    const mine = participant ? ranked.find(row => row.id === participant) : undefined;
    return {
        players: ranked.length,
        top: ranked.slice(0, limit).map(({ rank, name, score, right }) => ({ rank, name, score, right })),
        you: mine ? { rank: mine.rank, name: mine.name, score: mine.score, right: mine.right, questions: mine.questions } : null,
    };
};

const send = (res: ServerResponse, status: number, body: unknown) => {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    res.end(JSON.stringify(body));
};

/** The body as text, or null when it is over `max` (read to the end anyway, so the reply still arrives). */
const readBody = (req: IncomingMessage, max = MAX_BODY) =>
    new Promise<string | null>((resolve, reject) => {
        let size = 0;
        const chunks: Buffer[] = [];
        req.on('data', (chunk: Buffer) => {
            size += chunk.length;
            if (size <= max) chunks.push(chunk);
        });
        req.on('end', () => resolve(size > max ? null : Buffer.concat(chunks).toString('utf8')));
        req.on('error', reject);
    });

/**
 * At most `limit` answers a minute from one address, so one script cannot flood the table. A whole room on one wifi
 * often shares an address, so the default leaves room for a full workshop answering at once.
 */
const rateLimiter = (limit: number, now: () => number) => {
    const windows = new Map<string, { start: number; count: number }>();
    return (address: string) => {
        const time = now();
        const current = windows.get(address);
        if (!current || time - current.start > 60_000) {
            if (windows.size > 10_000) windows.clear();
            windows.set(address, { start: time, count: 1 });
            return true;
        }
        current.count += 1;
        return current.count <= limit;
    };
};

export interface AppOptions {
    db: DatabaseSync;
    /** Needed to read results. Without it, results are switched off. */
    resultsKey?: string;
    answersPerMinute?: number;
    /** Reads the training Chap Core for progress checks. Without it, they are switched off. */
    chap?: ChapReader;
    /**
     * The shared participant login on a training DHIS2, which the workbook signs in with. Public by design while a
     * training runs (anyone who opens the workbook can use it), so it must be an account with the Modeling App only.
     */
    trainingLogin?: { url: string; username: string; password: string };
    /** The names of org units, for the evaluation plot. Without it, the plot names them by id. */
    orgUnitNames?: (ids: string[]) => Promise<Map<string, string>>;
    now?: () => number;
}

/** The request handler. Paths are the same with or without the /quiz-api prefix, so a proxy may strip it or not. */
export const createApp = ({ db, resultsKey, answersPerMinute = 300, chap, trainingLogin, orgUnitNames, now = Date.now }: AppOptions) => {
    const insertAnswer = 'INSERT INTO answers (received_at, presentation, session, participant, question, attempt, choice, label, correct, text)';
    const insert = db.prepare(`${insertAnswer} VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    const sameQuestion = 'presentation = ? AND session = ? AND participant = ? AND question = ?';
    // A single SQLite write makes retries and simultaneous submissions from two tabs safe.
    const insertFirst = db.prepare(`${insertAnswer} SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        WHERE NOT EXISTS (SELECT 1 FROM answers WHERE ${sameQuestion})`);
    const firstMatches = db.prepare(`SELECT choice IS ? AND text IS ? AS matches FROM answers WHERE ${sameQuestion} ORDER BY id LIMIT 1`);
    const allow = rateLimiter(answersPerMinute, now);
    const findRoom = db.prepare('SELECT presentation, key_hash AS keyHash FROM rooms WHERE session = ?');
    const addRoom = db.prepare('INSERT INTO rooms (session, presentation, key_hash, created_at) VALUES (?, ?, ?, ?)');
    const addOpened = db.prepare('INSERT INTO opened (received_at, presentation, session, question) VALUES (?, ?, ?, ?)');
    const addRevealed = db.prepare('INSERT INTO revealed (received_at, presentation, session, question) VALUES (?, ?, ?, ?)');
    // One write: a row only when the stage differs from the last one recorded for this browser and label.
    const recordProgress = db.prepare(`INSERT INTO progress (received_at, presentation, session, participant, label, stage)
        SELECT ?, ?, ?, ?, ?, ? WHERE ? IS NOT (SELECT stage FROM progress
            WHERE presentation = ? AND label = ? AND participant = ? AND session = ? ORDER BY id DESC LIMIT 1)`);
    const checks = db.prepare(`SELECT label, COUNT(DISTINCT participant) AS browsers, MAX(received_at) AS lastCheck,
        GROUP_CONCAT(DISTINCT session) AS sessions FROM progress WHERE presentation = ? GROUP BY label`);
    const allowCheck = rateLimiter(answersPerMinute, now);
    const insertForm = db.prepare('INSERT INTO forms (received_at, form, participant, answers) VALUES (?, ?, ?, ?)');

    return async (req: IncomingMessage, res: ServerResponse) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const path = url.pathname.replace(/^\/quiz-api/, '') || '/';
        try {
            if (path === '/health' && req.method === 'GET') return send(res, 200, { ok: true });

            if ((path === '/answers' || path === '/answers/once') && req.method === 'POST') {
                const address = String(req.headers['x-real-ip'] ?? req.socket.remoteAddress ?? 'unknown');
                if (!allow(address)) return send(res, 429, { error: 'too many answers, wait a minute' });
                const raw = await readBody(req);
                if (raw === null) return send(res, 413, { error: 'answers must be under 8 KB' });
                let body: unknown;
                try {
                    body = JSON.parse(raw);
                } catch {
                    return send(res, 400, { error: 'expected a JSON body' });
                }
                const answer = parseAnswer(body);
                if (typeof answer === 'string') return send(res, 400, { error: answer });
                const values = [
                    new Date(now()).toISOString(), answer.presentation, answer.session, answer.participant, answer.question,
                    answer.attempt, answer.choice, answer.label, answer.correct === null ? null : Number(answer.correct), answer.text,
                ];
                if (path === '/answers/once') {
                    const key = [answer.presentation, answer.session, answer.participant, answer.question];
                    if (!insertFirst.run(...values, ...key).changes) {
                        // Confirm the submitted value only. Previous private text stays behind the results key.
                        const previous = firstMatches.get(answer.choice, answer.text, ...key);
                        return previous?.matches ? send(res, 200, { ok: true }) : send(res, 409, { error: 'already answered' });
                    }
                } else {
                    insert.run(...values);
                }
                return send(res, 201, { ok: true });
            }

            // A filled-in form from material/forms/. Anyone may send one; only the team reads them (GET /forms).
            if (path === '/forms' && req.method === 'POST') {
                const address = String(req.headers['x-real-ip'] ?? req.socket.remoteAddress ?? 'unknown');
                if (!allow(address)) return send(res, 429, { error: 'too many requests, wait a minute' });
                const raw = await readBody(req, MAX_FORM);
                if (raw === null) return send(res, 413, { error: 'a form must be under 64 KB' });
                let body: unknown;
                try {
                    body = JSON.parse(raw);
                } catch {
                    return send(res, 400, { error: 'expected a JSON body' });
                }
                const submission = parseForm(body);
                if (typeof submission === 'string') return send(res, 400, { error: submission });
                insertForm.run(new Date(now()).toISOString(), submission.form, submission.participant, JSON.stringify(submission.answers));
                return send(res, 201, { ok: true });
            }

            if (path === '/forms' && req.method === 'GET') {
                if (!resultsKey) return send(res, 503, { error: 'results are switched off: set RESULTS_KEY on the server' });
                const given = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
                if (!given || !sameKey(given, resultsKey)) return send(res, 401, { error: 'wrong results key' });
                const form = url.searchParams.get('form') ?? '';
                if (!SLUG.test(form)) return send(res, 400, { error: 'form must be a slug' });
                return send(res, 200, { form, submissions: readForms(db, form) });
            }

            // Open to anyone with the live code: the room sees these totals on the screen anyway. Practice sessions
            // (codes without LIVE-) stay behind the results key.
            if (path === '/live' && req.method === 'GET') {
                const presentation = url.searchParams.get('presentation') ?? '';
                const question = url.searchParams.get('question') ?? '';
                const session = (url.searchParams.get('session') ?? '').toUpperCase();
                if (!SLUG.test(presentation) || !SLUG.test(question)) return send(res, 400, { error: 'presentation and question must be slugs' });
                if (!LIVE_SESSION.test(session)) return send(res, 400, { error: 'only live session codes (LIVE-…) can be read here' });
                return send(res, 200, readLive(db, presentation, session, question));
            }

            // The presenter shows a live question: phones in that room switch to it.
            if (path === '/open' && req.method === 'POST') {
                const address = String(req.headers['x-real-ip'] ?? req.socket.remoteAddress ?? 'unknown');
                if (!allow(address)) return send(res, 429, { error: 'too many requests, wait a minute' });
                const raw = await readBody(req);
                if (raw === null) return send(res, 413, { error: 'body must be under 8 KB' });
                let body: unknown;
                try {
                    body = JSON.parse(raw);
                } catch {
                    return send(res, 400, { error: 'expected a JSON body' });
                }
                const open = parseOpen(body);
                if (typeof open === 'string') return send(res, 400, { error: open });
                const time = new Date(now()).toISOString();
                const room = findRoom.get(open.session) as { presentation: string; keyHash: string } | undefined;
                if (!room) addRoom.run(open.session, open.presentation, digest(open.key).toString('hex'), time);
                else if (room.presentation !== open.presentation || !timingSafeEqual(digest(open.key), Buffer.from(room.keyHash, 'hex'))) {
                    return send(res, 403, { error: 'this live code belongs to another presenter' });
                }
                addOpened.run(time, open.presentation, open.session, open.question);
                return send(res, 201, { ok: true });
            }

            // The presenter shows the answer to a quiz question: it now counts on the leaderboard, later answers do not.
            if (path === '/reveal' && req.method === 'POST') {
                const address = String(req.headers['x-real-ip'] ?? req.socket.remoteAddress ?? 'unknown');
                if (!allow(address)) return send(res, 429, { error: 'too many requests, wait a minute' });
                const raw = await readBody(req);
                if (raw === null) return send(res, 413, { error: 'body must be under 8 KB' });
                let body: unknown;
                try {
                    body = JSON.parse(raw);
                } catch {
                    return send(res, 400, { error: 'expected a JSON body' });
                }
                const reveal = parseOpen(body);
                if (typeof reveal === 'string') return send(res, 400, { error: reveal });
                if (reveal.question === null) return send(res, 400, { error: 'question must be a slug' });
                const room = findRoom.get(reveal.session) as { presentation: string; keyHash: string } | undefined;
                if (!room || room.presentation !== reveal.presentation || !timingSafeEqual(digest(reveal.key), Buffer.from(room.keyHash, 'hex'))) {
                    return send(res, 403, { error: 'this live code belongs to another presenter' });
                }
                addRevealed.run(new Date(now()).toISOString(), reveal.presentation, reveal.session, reveal.question);
                return send(res, 201, { ok: true });
            }

            // Open to anyone with the live code, like the totals: the room sees the leaderboard on the screen.
            if (path === '/leaderboard' && req.method === 'GET') {
                const presentation = url.searchParams.get('presentation') ?? '';
                const session = (url.searchParams.get('session') ?? '').toUpperCase();
                const participant = url.searchParams.get('participant');
                const limit = Number(url.searchParams.get('limit') ?? 10);
                if (!SLUG.test(presentation) || !LIVE_SESSION.test(session)) return send(res, 400, { error: 'expected a presentation and a live code' });
                if (participant !== null && !PARTICIPANT.test(participant)) return send(res, 400, { error: 'bad participant' });
                if (!Number.isInteger(limit) || limit < 0 || limit > 50) return send(res, 400, { error: 'limit must be 0-50' });
                return send(res, 200, readLeaderboard(db, presentation, session, participant, limit));
            }

            if (path === '/current' && req.method === 'GET') {
                const presentation = url.searchParams.get('presentation') ?? '';
                const session = (url.searchParams.get('session') ?? '').toUpperCase();
                if (!SLUG.test(presentation) || !LIVE_SESSION.test(session)) return send(res, 400, { error: 'expected a presentation and a live code' });
                return send(res, 200, readCurrent(db, presentation, session));
            }

            // A participant's progress in the training Chap Core, found by their practice label. What it returns is
            // what everyone on the training instance already sees in the Modeling App.
            if (path === '/progress' && req.method === 'GET') {
                if (!chap) return send(res, 503, { error: 'progress checks are switched off: set CHAP_PROGRESS_URL and CHAP_PROGRESS_TOKEN on the server' });
                const address = String(req.headers['x-real-ip'] ?? req.socket.remoteAddress ?? 'unknown');
                if (!allowCheck(address)) return send(res, 429, { error: 'too many checks, wait a minute' });
                const label = url.searchParams.get('label') ?? '';
                if (!LABEL.test(label)) return send(res, 400, { error: 'a practice label is one word of 2 to 24 letters and digits' });
                const presentation = url.searchParams.get('presentation') ?? '';
                const session = (url.searchParams.get('session') || 'NONE').toUpperCase();
                const participant = url.searchParams.get('participant') ?? '';
                let report;
                try {
                    const lists = await chap.read();
                    const ids = matchLabel(label, lists).backtests.flatMap(backtest => backtest.specificationId != null ? [backtest.specificationId] : []);
                    report = summarizeProgress(label, lists, await readSpecifications(chap, lists, ids));
                } catch (error) {
                    console.error(error);
                    return send(res, 502, { error: 'the training Chap Core did not answer' });
                }
                if (SLUG.test(presentation) && SESSION.test(session) && PARTICIPANT.test(participant)) {
                    recordProgress.run(new Date(now()).toISOString(), presentation, session, participant, report.label, report.stage,
                        report.stage, presentation, report.label, participant, session);
                }
                return send(res, 200, report);
            }

            // What a label's evaluations forecast in one province, against what was reported, for the workbook's plot.
            // The same as everyone on the training instance sees in the Modeling App.
            if (path === '/progress/evaluation' && req.method === 'GET') {
                if (!chap) return send(res, 503, { error: 'progress checks are switched off: set CHAP_PROGRESS_URL and CHAP_PROGRESS_TOKEN on the server' });
                const address = String(req.headers['x-real-ip'] ?? req.socket.remoteAddress ?? 'unknown');
                if (!allowCheck(address)) return send(res, 429, { error: 'too many checks, wait a minute' });
                const label = url.searchParams.get('label') ?? '';
                if (!LABEL.test(label)) return send(res, 400, { error: 'a practice label is one word of 2 to 24 letters and digits' });
                const orgUnit = url.searchParams.get('orgUnit') || null;
                if (orgUnit !== null && !/^[\w-]{1,64}$/.test(orgUnit)) return send(res, 400, { error: 'bad org unit' });
                try {
                    return send(res, 200, await readEvaluationPlot(chap, label, orgUnit, orgUnitNames));
                } catch (error) {
                    console.error(error);
                    return send(res, 502, { error: 'the training Chap Core did not answer' });
                }
            }

            // The training DHIS2's shared login, for the workbook's "Open the Modeling App". Kept out of the public
            // repository so it can be changed or switched off when the training ends.
            if (path === '/training-login' && req.method === 'GET') {
                if (!trainingLogin) return send(res, 503, { error: 'no training login: set TRAINING_DHIS2_URL, _USERNAME and _PASSWORD on the server' });
                const address = String(req.headers['x-real-ip'] ?? req.socket.remoteAddress ?? 'unknown');
                if (!allowCheck(address)) return send(res, 429, { error: 'too many requests, wait a minute' });
                return send(res, 200, trainingLogin);
            }

            // Every practice label in the training Chap Core, with who checked it from the workbook. For trainers.
            if (path === '/progress/all' && req.method === 'GET') {
                if (!resultsKey) return send(res, 503, { error: 'results are switched off: set RESULTS_KEY on the server' });
                const given = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
                if (!given || !sameKey(given, resultsKey)) return send(res, 401, { error: 'wrong results key' });
                const presentation = url.searchParams.get('presentation') ?? '';
                if (!SLUG.test(presentation)) return send(res, 400, { error: 'presentation must be a slug' });
                const checked = new Map((checks.all(presentation) as { label: string; browsers: number; lastCheck: string; sessions: string }[])
                    .map(row => [row.label, row]));
                let found: ReturnType<typeof overview> = [];
                let error: string | null = null;
                if (chap) {
                    try {
                        found = overview(await chap.read());
                    } catch (reason) {
                        console.error(reason);
                        error = 'the training Chap Core did not answer';
                    }
                } else {
                    error = 'progress checks are switched off: set CHAP_PROGRESS_URL and CHAP_PROGRESS_TOKEN on the server';
                }
                const labels = new Set([...found.map(row => row.label), ...checked.keys()]);
                const rows = [...labels].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map(label => {
                    const inChap = found.find(row => row.label === label);
                    const check = checked.get(label);
                    return {
                        label,
                        stage: inChap?.stage ?? 'none',
                        imported: inChap?.imported ?? null,
                        evaluated: inChap?.evaluated ?? null,
                        setup: inChap?.setup ?? null,
                        datasets: inChap?.datasets ?? [],
                        models: inChap?.models ?? [],
                        setups: inChap?.setups ?? [],
                        browsers: check?.browsers ?? 0,
                        lastCheck: check?.lastCheck ?? null,
                        sessions: check?.sessions ? check.sessions.split(',') : [],
                    };
                });
                return send(res, 200, { error, labels: rows });
            }

            // Thumbs and comments on slides, for the team only.
            if (path === '/feedback' && req.method === 'GET') {
                if (!resultsKey) return send(res, 503, { error: 'results are switched off: set RESULTS_KEY on the server' });
                const given = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
                if (!given || !sameKey(given, resultsKey)) return send(res, 401, { error: 'wrong results key' });
                return send(res, 200, { slides: readFeedback(db) });
            }

            if (path === '/results' && req.method === 'GET') {
                if (!resultsKey) return send(res, 503, { error: 'results are switched off: set RESULTS_KEY on the server' });
                const given = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
                if (!given || !sameKey(given, resultsKey)) return send(res, 401, { error: 'wrong results key' });
                const presentation = url.searchParams.get('presentation') ?? '';
                if (!SLUG.test(presentation)) return send(res, 400, { error: 'presentation must be a slug' });
                const session = url.searchParams.get('session')?.toUpperCase() || null;
                if (session && !SESSION.test(session)) return send(res, 400, { error: 'bad session code' });
                return send(res, 200, readResults(db, presentation, session));
            }

            return send(res, 404, { error: 'not found' });
        } catch (error) {
            console.error(error);
            return send(res, 500, { error: 'server error' });
        }
    };
};
