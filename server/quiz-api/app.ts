// The answers service behind /quiz-api: practice presentations save each pick here, and the quiz-results
// presentation reads the totals with the results key. Plain Node (http + the built-in SQLite), no packages,
// so it runs from this folder with `node main.ts` on the NREC server.
import { createHash, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { DatabaseSync } from 'node:sqlite';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SESSION = /^[A-Z0-9][A-Z0-9-]{0,31}$/;
const PARTICIPANT = /^[A-Za-z0-9-]{8,64}$/;
const MAX_BODY = 8 * 1024;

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
        return { presentation, session, participant, question, attempt, choice: null, label: null, correct: null, text: answerText };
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

const sameKey = (given: string, expected: string) => {
    const digest = (value: string) => createHash('sha256').update(value).digest();
    return timingSafeEqual(digest(given), digest(expected));
};

const send = (res: ServerResponse, status: number, body: unknown) => {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    res.end(JSON.stringify(body));
};

/** The body as text, or null when it is over MAX_BODY (read to the end anyway, so the reply still arrives). */
const readBody = (req: IncomingMessage) =>
    new Promise<string | null>((resolve, reject) => {
        let size = 0;
        const chunks: Buffer[] = [];
        req.on('data', (chunk: Buffer) => {
            size += chunk.length;
            if (size <= MAX_BODY) chunks.push(chunk);
        });
        req.on('end', () => resolve(size > MAX_BODY ? null : Buffer.concat(chunks).toString('utf8')));
        req.on('error', reject);
    });

/** At most `limit` answers a minute from one address, so one script cannot flood the table. */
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
    now?: () => number;
}

/** The request handler. Paths are the same with or without the /quiz-api prefix, so a proxy may strip it or not. */
export const createApp = ({ db, resultsKey, answersPerMinute = 120, now = Date.now }: AppOptions) => {
    const insert = db.prepare(`INSERT INTO answers (received_at, presentation, session, participant, question, attempt, choice, label, correct, text)
                               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    const allow = rateLimiter(answersPerMinute, now);

    return async (req: IncomingMessage, res: ServerResponse) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const path = url.pathname.replace(/^\/quiz-api/, '') || '/';
        try {
            if (path === '/health' && req.method === 'GET') return send(res, 200, { ok: true });

            if (path === '/answers' && req.method === 'POST') {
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
                insert.run(
                    new Date(now()).toISOString(), answer.presentation, answer.session, answer.participant, answer.question,
                    answer.attempt, answer.choice, answer.label, answer.correct === null ? null : Number(answer.correct), answer.text,
                );
                return send(res, 201, { ok: true });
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
