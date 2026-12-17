import { describe, expect, it, vi } from 'vitest';
import { cleanSessionCode, isLiveCode, joinUrl, liveCodeFromUrl, liveOptionId, newLiveCode, optionPicks, randomId, sendTaskAnswer, slideFeedbackId } from '../responses';

describe('ungraded answers', () => {
    it('sends an unscored pick and only confirms a receipt from the answers service', async () => {
        const fetch = vi.fn()
            .mockResolvedValueOnce(new Response('<html>Static site</html>'))
            .mockResolvedValueOnce(Response.json({ ok: true }, { status: 201 }))
            .mockResolvedValueOnce(Response.json({ error: 'already answered' }, { status: 409 }));
        vi.stubGlobal('fetch', fetch);
        try {
            const pick = { presentation: 'demo', session: 'WORKSHOP', question: 'ease', attempt: 1, choice: 0, label: '1' };
            expect(await sendTaskAnswer(pick)).toBe('failed');
            expect(await sendTaskAnswer(pick)).toBe('saved');
            expect(await sendTaskAnswer(pick)).toBe('conflict');
            for (const [url, request] of fetch.mock.calls) {
                expect(url).toBe('/quiz-api/answers/once');
                expect(JSON.parse(request.body)).toEqual({ ...pick, participant: expect.stringMatching(/^p-/) });
            }
        } finally {
            vi.unstubAllGlobals();
        }
    });
});

describe('session codes', () => {
    it('are upper case letters, digits and hyphens, as the answers service expects', () => {
        expect(cleanSessionCode(' mw 2026/11 ')).toBe('MW-2026-11');
        expect(cleanSessionCode('--a--')).toBe('A');
        expect(cleanSessionCode('x'.repeat(40))).toHaveLength(32);
    });
});

describe('slide feedback ids', () => {
    it('are slugs the answers service accepts as a question id', () => {
        const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
        expect(slideFeedbackId('The same misses, in MAE and in RMSE')).toBe('slide-the-same-misses-in-mae-and-in-rmse');
        expect(slideFeedbackId('Résumé: what is a "model"?')).toBe('slide-resume-what-is-a-model');
        expect(slideFeedbackId('?')).toBe('slide-untitled');
        const long = slideFeedbackId(`${'a'.repeat(57)} b c`);
        expect(long).toHaveLength(63);
        expect(long).toMatch(slug);
    });
});

describe('live codes', () => {
    it('are LIVE- and six letters or digits that cannot be mixed up', () => {
        const code = newLiveCode();
        expect(code).toMatch(/^LIVE-[A-HJKMNP-Z2-9]{6}$/);
        expect(isLiveCode(code)).toBe(true);
        expect(newLiveCode(() => new Uint8Array([0, 1, 2, 3, 4, 30]))).toBe('LIVE-ABCDE9');
    });

    it('are read from the link only when they look like a live code', () => {
        expect(liveCodeFromUrl('?live=live-abc234')).toBe('LIVE-ABC234');
        expect(liveCodeFromUrl('?live=MW-2026-11')).toBeNull();
        expect(liveCodeFromUrl('')).toBeNull();
    });

    it('make one join link per room, on the same page', () => {
        const location = { origin: 'https://example.org', pathname: '/session-1/' };
        expect(joinUrl('LIVE-ABC234', location)).toBe('https://example.org/session-1/?live=LIVE-ABC234');
        expect(joinUrl('LIVE-ABC234', location, 'pt_BR')).toBe('https://example.org/session-1/?live=LIVE-ABC234&lang=pt_BR');
    });
});

describe('a poll where people pick several options', () => {
    const labels = ['Signals', 'Practice', 'Evaluation'];

    it('saves each option under an id of its own that the answers service accepts', () => {
        expect(liveOptionId('wsf-topics', 0)).toBe('wsf-topics-1');
        expect(liveOptionId('wsf-topics', 2)).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    });

    it('sends every option the first time, picked or not, so each option hears from everyone who answered', () => {
        expect(optionPicks('q', labels, [1])).toEqual([
            { question: 'q-1', choice: 0, label: 'Signals' },
            { question: 'q-2', choice: 1, label: 'Practice' },
            { question: 'q-3', choice: 0, label: 'Evaluation' },
        ]);
    });

    it('then sends only what changed: a new pick as 1, a pick taken back as 0', () => {
        expect(optionPicks('q', labels, [0, 2], [0, 1])).toEqual([
            { question: 'q-2', choice: 0, label: 'Practice' },
            { question: 'q-3', choice: 1, label: 'Evaluation' },
        ]);
        expect(optionPicks('q', labels, [1], [1])).toEqual([]);
    });
});

describe('randomId', () => {
    it('works without crypto.randomUUID, as on plain http at a wifi address', () => {
        const original = crypto.randomUUID;
        Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true });
        try {
            expect(randomId()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
        } finally {
            Object.defineProperty(crypto, 'randomUUID', { value: original, configurable: true });
        }
    });
});
