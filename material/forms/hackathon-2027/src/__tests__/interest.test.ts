import { describe, expect, it } from 'vitest';
import { emptyInterest, latestPerPerson, missing, readInterest, toCsv, toRow } from '../interest';

const filled = () => ({ ...emptyInterest(), name: 'Ada', email: 'ada@example.org', agent: 'yes' as const, topic: 'A dashboard, "for districts"' });

describe('the hackathon interest form', () => {
    it('needs a name and an email address', () => {
        expect(missing(emptyInterest())).not.toBeNull();
        expect(missing({ ...emptyInterest(), name: 'Ada' })).not.toBeNull();
        expect(missing({ ...emptyInterest(), name: 'Ada', email: 'ada@example' })).not.toBeNull();
        expect(missing({ ...emptyInterest(), name: ' Ada ', email: ' ada@example.org ' })).toBeNull();
    });

    it('reads back a partial or broken answer with defaults', () => {
        expect(readInterest(null)).toEqual(emptyInterest());
        expect(readInterest({ name: 'Ada', agent: 'maybe', topic: 3 })).toEqual({ ...emptyInterest(), name: 'Ada' });
    });

    it('keeps the latest answer for each email address', () => {
        const latest = latestPerPerson([
            { receivedAt: '2026-12-16T10:00:00Z', participant: 'p1', answers: { ...filled(), agent: 'no' } },
            { receivedAt: '2026-12-17T10:00:00Z', participant: 'p2', answers: { ...filled(), email: 'Ada@Example.org' } },
            { receivedAt: '2026-12-16T11:00:00Z', participant: 'p3', answers: { ...filled(), email: 'bo@example.org' } },
        ]);
        expect(latest.map(item => item.participant)).toEqual(['p2', 'p3']);
    });

    it('makes one row for each answer, and CSV that keeps commas and quotes', () => {
        const row = toRow({ receivedAt: '2026-12-16T10:00:00Z', participant: 'p1', answers: filled() });
        expect(row).toEqual(['Ada', 'ada@example.org', 'Yes', 'A dashboard, "for districts"', '2026-12-16']);
        expect(toCsv([row]).split('\r\n')[1]).toBe('Ada,ada@example.org,Yes,"A dashboard, ""for districts""",2026-12-16');
    });
});
