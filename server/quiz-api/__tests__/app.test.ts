import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, openDatabase, parseAnswer, readResults } from '../app.ts';

const answer = (overrides: Record<string, unknown> = {}) => ({
    presentation: 'session-1-practice',
    session: 'mw-2026-11',
    participant: 'p-00000001',
    question: 'template-or-configured',
    attempt: 1,
    choice: 0,
    label: 'A model template',
    correct: false,
    ...overrides,
});

let server: Server | undefined;
afterEach(() => server?.close());

const start = async (resultsKey?: string) => {
    const db = openDatabase(':memory:');
    server = createServer(createApp({ db, resultsKey, answersPerMinute: 5 }));
    await new Promise<void>(resolve => server!.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/quiz-api`;
    const post = (body: unknown) => fetch(`${base}/answers`, { method: 'POST', body: JSON.stringify(body) });
    return { db, base, post };
};

describe('parseAnswer', () => {
    it('accepts a pick and upper-cases the session code', () => {
        expect(parseAnswer(answer())).toMatchObject({ session: 'MW-2026-11', choice: 0, correct: false, text: null });
    });

    it('accepts a free-text answer without a choice', () => {
        expect(parseAnswer(answer({ choice: undefined, text: '  The band  ' }))).toMatchObject({ text: 'The band', choice: null });
    });

    it('files answers without a session code under NONE', () => {
        expect(parseAnswer(answer({ session: '' }))).toMatchObject({ session: 'NONE' });
    });

    it('refuses bad input', () => {
        expect(parseAnswer(answer({ presentation: '../x' }))).toBeTypeOf('string');
        expect(parseAnswer(answer({ participant: 'short' }))).toBeTypeOf('string');
        expect(parseAnswer(answer({ session: 'has space' }))).toBeTypeOf('string');
        expect(parseAnswer(answer({ choice: -1 }))).toBeTypeOf('string');
        expect(parseAnswer(answer({ choice: undefined }))).toBeTypeOf('string');
        expect(parseAnswer(null)).toBeTypeOf('string');
    });
});

describe('readResults', () => {
    it('counts first picks per person, and every wrong pick tried', () => {
        const db = openDatabase(':memory:');
        const insert = db.prepare(
            'INSERT INTO answers (received_at, presentation, session, participant, question, attempt, choice, label, correct) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        );
        const add = (participant: string, attempt: number, choice: number, correct: boolean, session = 'A') =>
            insert.run('2026-11-09T10:00:00Z', 'session-1-practice', session, participant, 'q', attempt, choice, `option ${choice}`, Number(correct));
        add('p-1111111', 1, 0, false);
        add('p-1111111', 2, 1, true);
        add('p-2222222', 1, 1, true);
        add('p-3333333', 2, 1, true); // its first attempt was lost: the second counts as first
        add('p-4444444', 1, 0, false, 'B');

        const all = readResults(db, 'session-1-practice', null);
        expect(all.participants).toBe(4);
        expect(all.sessions.map(item => item.session).sort()).toEqual(['A', 'B']);
        const [question] = all.questions;
        expect(question.participants).toBe(4);
        expect(question.firstRight).toBe(2);
        expect(question.firstPicks).toEqual([
            { choice: 0, label: 'option 0', correct: false, count: 2 },
            { choice: 1, label: 'option 1', correct: true, count: 2 },
        ]);
        expect(question.allPicks.find(item => item.choice === 0)?.count).toBe(2);

        const onlyA = readResults(db, 'session-1-practice', 'A');
        expect(onlyA.participants).toBe(3);
        expect(onlyA.questions[0].firstRight).toBe(2);
    });
});

describe('the service', () => {
    it('stores answers and serves results only with the key', async () => {
        const { base, post } = await start('secret');
        expect((await post(answer())).status).toBe(201);
        expect((await post(answer({ choice: 'one' }))).status).toBe(400);
        expect((await fetch(`${base}/results?presentation=session-1-practice`)).status).toBe(401);
        const wrong = await fetch(`${base}/results?presentation=session-1-practice`, { headers: { authorization: 'Bearer nope' } });
        expect(wrong.status).toBe(401);
        const right = await fetch(`${base}/results?presentation=session-1-practice&session=mw-2026-11`, { headers: { authorization: 'Bearer secret' } });
        expect(right.status).toBe(200);
        expect((await right.json()).participants).toBe(1);
    });

    it('switches results off without a key, and limits answers per minute', async () => {
        const { base, post } = await start();
        expect((await fetch(`${base}/results?presentation=x`, { headers: { authorization: 'Bearer x' } })).status).toBe(503);
        const statuses = [];
        for (let index = 0; index < 6; index += 1) statuses.push((await post(answer())).status);
        expect(statuses).toEqual([201, 201, 201, 201, 201, 429]);
    });

    it('refuses oversized bodies', async () => {
        const { post } = await start();
        expect((await post(answer({ text: 'x'.repeat(9000) }))).status).toBe(413);
    });
});
