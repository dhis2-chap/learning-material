import { describe, expect, it } from 'vitest';
import { cleanSessionCode, isLiveCode, joinUrl, liveCodeFromUrl, newLiveCode, randomId, slideFeedbackId } from '../responses';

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
