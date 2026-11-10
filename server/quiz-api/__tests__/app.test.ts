import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, openDatabase, parseAnswer, readLive, readResults } from '../app.ts';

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

const start = async (resultsKey?: string, answersPerMinute = 5) => {
    const db = openDatabase(':memory:');
    server = createServer(createApp({ db, resultsKey, answersPerMinute }));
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

describe('readLive', () => {
    it("counts each person's latest pick, for one question and live session", () => {
        const db = openDatabase(':memory:');
        const insert = db.prepare(
            'INSERT INTO answers (received_at, presentation, session, participant, question, attempt, choice, text) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        );
        const add = (participant: string, choice: number | null, text: string | null = null, session = 'LIVE-ABC123', question = 'q') =>
            insert.run('2026-11-10T10:00:00Z', 'demo', session, participant, question, 1, choice, text);
        add('p-1111111', 0);
        add('p-1111111', 2); // changed their mind
        add('p-2222222', 2);
        add('p-3333333', 1);
        add('p-4444444', 0, null, 'LIVE-OTHER1');
        add('p-5555555', 0, null, 'LIVE-ABC123', 'other');
        add('p-6666666', null, 'More time for practice');

        const live = readLive(db, 'demo', 'LIVE-ABC123', 'q');
        expect(live.participants).toBe(4);
        expect(live.picks).toEqual([{ choice: 1, count: 1 }, { choice: 2, count: 2 }]);
        expect(live.texts.map(row => row.text)).toEqual(['More time for practice']);
    });
});

describe('the service', () => {
    it('serves live totals without a key, but only for live session codes', async () => {
        const { base, post } = await start('secret');
        await post(answer({ presentation: 'demo', session: 'LIVE-ABC123', question: 'q', choice: 1 }));
        const live = await fetch(`${base}/live?presentation=demo&session=live-abc123&question=q`);
        expect(live.status).toBe(200);
        expect((await live.json()).picks).toEqual([{ choice: 1, count: 1 }]);
        expect((await fetch(`${base}/live?presentation=session-1-practice&session=MW-2026-11&question=q`)).status).toBe(400);
        expect((await fetch(`${base}/live?presentation=demo&session=LIVE-ABC123&question=../x`)).status).toBe(400);
    });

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

    it('lets only the presenter who opened a live room move it to the next question', async () => {
        const { base } = await start(undefined, 100);
        const open = (body: Record<string, unknown>) => fetch(`${base}/open`, { method: 'POST', body: JSON.stringify(body) });
        const current = async () => (await (await fetch(`${base}/current?presentation=demo&session=LIVE-ABC123`)).json()).question;
        const presenter = { presentation: 'demo', session: 'LIVE-ABC123', key: 'k'.repeat(24) };
        expect(await current()).toBeNull();
        expect((await open({ ...presenter, question: 'q-1' })).status).toBe(201);
        expect(await current()).toBe('q-1');
        expect((await open({ ...presenter, key: 'x'.repeat(24), question: 'q-2' })).status).toBe(403);
        expect((await open({ ...presenter, presentation: 'other', question: 'q-2' })).status).toBe(403);
        expect((await open({ ...presenter, session: 'MW-2026-11', question: 'q-2' })).status).toBe(400);
        expect(await current()).toBe('q-1');
        expect((await open({ ...presenter, question: 'q-2' })).status).toBe(201);
        expect((await open({ ...presenter, question: null })).status).toBe(201);
        expect(await current()).toBeNull();
        const { released } = await (await fetch(`${base}/current?presentation=demo&session=LIVE-ABC123`)).json();
        expect(released.sort()).toEqual(['q-1', 'q-2']);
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
