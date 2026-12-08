import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, openDatabase, parseAnswer, parseForm, pointsFor, readFeedback, readLive, readResults } from '../app.ts';
import { assignNames, NAME_COUNT } from '../names.ts';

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

describe('parseForm', () => {
    it('needs a form slug, a participant and some answers', () => {
        expect(parseForm({ form: 'setup-survey', participant: 'p-00000001', answers: { country: 'Laos' } })).toMatchObject({ form: 'setup-survey' });
        expect(parseForm({ form: 'setup-survey', participant: 'p-00000001', answers: [] })).toBe('answers must be an object');
        expect(parseForm({ form: 'setup-survey', participant: 'x', answers: { a: 1 } })).toMatch(/participant/);
    });
});

describe('slide feedback', () => {
    const thumb = (participant: string, choice: number, question = 'slide-take-home') =>
        answer({ presentation: 'session-2', session: '', participant, question, choice, label: 'Take home', correct: undefined });

    it('counts each person\'s latest thumb per slide and lists the comments, behind the results key', async () => {
        const { db, base, post } = await start('secret', 50);
        await post(thumb('p-00000001', 0));
        await post(thumb('p-00000001', 1)); // changed their mind
        await post(thumb('p-00000002', 0));
        await post({ ...thumb('p-00000003', 0), choice: undefined, text: 'What is CRPS?' });
        await post(thumb('p-00000002', 1, 'slide-goals'));
        await post(answer()); // a quiz pick is not slide feedback

        const slides = readFeedback(db);
        expect(slides).toHaveLength(2);
        expect(slides.find(item => item.slide === 'slide-take-home')).toMatchObject({
            presentation: 'session-2', title: 'Take home', up: 1, down: 1,
            comments: [{ text: 'What is CRPS?', session: 'NONE' }],
        });
        expect(slides.find(item => item.slide === 'slide-goals')).toMatchObject({ up: 1, down: 0, comments: [] });

        expect((await fetch(`${base}/feedback`)).status).toBe(401);
        const response = await fetch(`${base}/feedback`, { headers: { authorization: 'Bearer secret' } });
        expect(((await response.json()) as { slides: unknown[] }).slides).toHaveLength(2);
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
    it('saves one task response across retries and concurrent tabs, without returning earlier text', async () => {
        const { db, base } = await start('secret', 20);
        const send = (body: unknown) => fetch(`${base}/answers/once`, { method: 'POST', body: JSON.stringify(body) });
        const comment = answer({ question: 'expectation', text: 'I expected a forecast' });
        const repeated = await Promise.all([send(comment), send(comment)]);
        expect(repeated.map(response => response.status).sort()).toEqual([200, 201]);
        const conflict = await send({ ...comment, text: 'A different answer' });
        expect(conflict.status).toBe(409);
        expect(await conflict.json()).toEqual({ error: 'already answered' });
        expect((await send({ ...comment, session: 'SECOND' })).status).toBe(201);
        const rating = answer({ question: 'ease', choice: 0, correct: undefined });
        const conflicting = await Promise.all([send(rating), send({ ...rating, choice: 1 })]);
        expect(conflicting.map(response => response.status).sort()).toEqual([201, 409]);
        const { questions } = readResults(db, comment.presentation, 'MW-2026-11');
        expect(questions.find(item => item.question === 'expectation')?.texts).toHaveLength(1);
        expect(questions.find(item => item.question === 'ease')?.allPicks).toHaveLength(1);
    });

    it('serves live totals without a key, but only for live session codes', async () => {
        const { base, post } = await start('secret');
        await post(answer({ presentation: 'demo', session: 'LIVE-ABC123', question: 'q', choice: 1 }));
        const live = await fetch(`${base}/live?presentation=demo&session=live-abc123&question=q`);
        expect(live.status).toBe(200);
        expect((await live.json()).picks).toEqual([{ choice: 1, count: 1 }]);
        expect((await fetch(`${base}/live?presentation=session-1-practice&session=MW-2026-11&question=q`)).status).toBe(400);
        expect((await fetch(`${base}/live?presentation=demo&session=LIVE-ABC123&question=../x`)).status).toBe(400);
    });

    it('stores a sent form and serves it only with the key', async () => {
        const { base } = await start('secret');
        const send = (body: unknown) => fetch(`${base}/forms`, { method: 'POST', body: JSON.stringify(body) });
        const survey = { form: 'setup-survey', participant: 'p-00000001', answers: { country: 'Laos', instances: [{ dhis2Version: '2.41.3' }] } };
        expect((await send(survey)).status).toBe(201);
        expect((await send({ ...survey, answers: {} })).status).toBe(400);
        expect((await send({ ...survey, form: '../x' })).status).toBe(400);
        expect((await send({ ...survey, answers: { notes: 'x'.repeat(70 * 1024) } })).status).toBe(413);
        expect((await fetch(`${base}/forms?form=setup-survey`)).status).toBe(401);
        const read = await fetch(`${base}/forms?form=setup-survey`, { headers: { authorization: 'Bearer secret' } });
        expect(read.status).toBe(200);
        const { submissions } = await read.json();
        expect(submissions).toHaveLength(1);
        expect(submissions[0]).toMatchObject({ participant: 'p-00000001', answers: survey.answers });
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

describe('assignNames', () => {
    it('gives everyone a different name that stays the same when more people join', () => {
        const people = Array.from({ length: 300 }, (_, index) => `p-${String(index).padStart(8, '0')}`);
        const names = assignNames('LIVE-ABC123', people);
        expect(new Set(names.values()).size).toBe(300);
        expect(names.get(people[0])).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+$/);
        const fewer = assignNames('LIVE-ABC123', people.slice(0, 50));
        for (const person of people.slice(0, 50)) expect(fewer.get(person)).toBe(names.get(person));
    });

    it('adds a number when the names run out', () => {
        const people = Array.from({ length: NAME_COUNT + 2 }, (_, index) => `p-${String(index).padStart(8, '0')}`);
        const names = assignNames('LIVE-ABC123', people);
        expect(new Set(names.values()).size).toBe(NAME_COUNT + 2);
        expect(names.get(people[NAME_COUNT])).toMatch(/ 2$/);
    });
});

describe('pointsFor', () => {
    it('gives a right answer 1000 points and a small bonus that is gone after 30 seconds', () => {
        expect(pointsFor(0)).toBe(1250);
        expect(pointsFor(15_000)).toBe(1125);
        expect(pointsFor(30_000)).toBe(1000);
        expect(pointsFor(600_000)).toBe(1000);
        expect(pointsFor(-500)).toBe(1250);
        expect(pointsFor(null)).toBe(1000);
    });
});

describe('the leaderboard', () => {
    const room = { presentation: 'demo', session: 'LIVE-ABC123' };
    const presenter = { ...room, key: 'k'.repeat(24) };

    const startAt = async () => {
        let time = Date.parse('2026-11-18T10:00:00.000Z');
        const db = openDatabase(':memory:');
        server = createServer(createApp({ db, answersPerMinute: 1000, now: () => time }));
        await new Promise<void>(resolve => server!.listen(0, '127.0.0.1', resolve));
        const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/quiz-api`;
        const post = (path: string, body: unknown) => fetch(`${base}/${path}`, { method: 'POST', body: JSON.stringify(body) });
        const pick = (participant: string, question: string, correct: boolean, attempt = 1) =>
            post('answers', answer({ ...room, participant, question, correct, choice: correct ? 1 : 0, attempt }));
        const board = async (query = '') => (await fetch(`${base}/leaderboard?presentation=demo&session=LIVE-ABC123${query}`)).json();
        return { base, post, pick, board, wait: (seconds: number) => { time += seconds * 1000; } };
    };

    it('scores the first pick, a little more when it is fast, and only once the answer is shown', async () => {
        const { post, pick, board, wait } = await startAt();
        for (const person of ['p-fast0001', 'p-slow0001', 'p-wrong001', 'p-late0001']) {
            await post('answers', answer({ ...room, participant: person, question: 'joined', choice: 0, correct: undefined }));
        }
        await post('open', { ...presenter, question: 'q-1' });
        wait(3);
        await pick('p-fast0001', 'q-1', true);
        await pick('p-wrong001', 'q-1', false);
        await pick('p-wrong001', 'q-1', true, 2); // a changed answer: the first one counts
        wait(27);
        await pick('p-slow0001', 'q-1', true);

        const before = await board('&participant=p-fast0001');
        expect(before.players).toBe(4);
        expect(before.top.map((row: { score: number }) => row.score)).toEqual([0, 0, 0, 0]);
        expect(before.you).toMatchObject({ score: 0, questions: {} });

        expect((await post('reveal', { ...presenter, key: 'x'.repeat(24), question: 'q-1' })).status).toBe(403);
        expect((await post('reveal', { ...presenter, question: null })).status).toBe(400);
        expect((await post('reveal', { ...presenter, question: 'q-1' })).status).toBe(201);
        wait(1);
        await pick('p-late0001', 'q-1', true); // after the answer was shown: no points

        const after = await board('&participant=p-slow0001&limit=2');
        expect(after.top).toHaveLength(2);
        expect(after.top[0]).toMatchObject({ rank: 1, score: 1225, right: 1 });
        expect(after.top[1]).toMatchObject({ rank: 2, score: 1000, right: 1 });
        expect(after.you).toMatchObject({ rank: 2, score: 1000, name: after.top[1].name, questions: { 'q-1': 1000 } });
        expect((await board('&participant=p-wrong001')).you).toMatchObject({ score: 0, right: 0, questions: { 'q-1': 0 } });
        expect((await board('&participant=p-late0001')).you).toMatchObject({ score: 0, questions: {} });
        expect((await board('&participant=p-nobody01')).you).toBeNull();
    });

    it('tells phones which answers have been shown, and serves live codes only', async () => {
        const { base, post } = await startAt();
        await post('open', { ...presenter, question: 'q-1' });
        await post('reveal', { ...presenter, question: 'q-1' });
        const current = await (await fetch(`${base}/current?presentation=demo&session=LIVE-ABC123`)).json();
        expect(current.revealed).toEqual(['q-1']);
        expect((await fetch(`${base}/leaderboard?presentation=demo&session=MW-2026-11`)).status).toBe(400);
        expect((await fetch(`${base}/leaderboard?presentation=demo&session=LIVE-ABC123&limit=500`)).status).toBe(400);
        expect((await post('reveal', { ...room, session: 'LIVE-OTHER22', key: 'k'.repeat(24), question: 'q-1' })).status).toBe(403);
    });
});
