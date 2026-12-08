import { describe, expect, it } from 'vitest';
import { emptyInstance, emptySurvey, latestPerBrowser, missing, readSurvey, toCsv, toRows } from '../survey';

const filled = () => ({
    ...emptySurvey(),
    country: 'Laos',
    mainUser: 'Epidemiologist, "surveillance", unit',
    instances: [
        { ...emptyInstance(), name: 'HMIS', use: 'both' as const, dhis2Version: '2.41.3', modelingApp: { has: 'yes' as const, version: '7.7.0' } },
        { ...emptyInstance(), name: 'Staging', climateApp: { has: 'no' as const, version: 'ignored' } },
    ],
    chapCore: { has: 'yes' as const, version: '2.9.0' },
    geoService: 'unsure' as const,
});

describe('the setup survey', () => {
    it('needs only the country', () => {
        expect(missing(emptySurvey())).not.toBeNull();
        expect(missing({ ...emptySurvey(), country: ' Laos ' })).toBeNull();
    });

    it('reads back a partial or broken answer with defaults', () => {
        expect(readSurvey(null)).toEqual(emptySurvey());
        const survey = readSurvey({ country: 'Laos', instances: [{ use: 'nonsense', modelingApp: { has: 'yes' } }], geoService: 'maybe' });
        expect(survey.instances[0]).toMatchObject({ use: '', modelingApp: { has: 'yes', version: '' } });
        expect(survey.geoService).toBe('');
    });

    it('makes one row for each DHIS2 instance, repeating the setup answers', () => {
        const rows = toRows({ receivedAt: '2026-12-08T10:00:00Z', participant: 'p1', answers: filled() });
        expect(rows).toHaveLength(2);
        expect(rows[0].slice(0, 5)).toEqual(['Laos', 'HMIS', 'Both', '2.41.3', 'Yes, 7.7.0']);
        expect(rows[1][6]).toBe('No');
        expect(rows[1][8]).toBe('Yes, 2.9.0');
        expect(rows[1][9]).toBe("Don't know");
    });

    it('quotes CSV cells with commas and quotes', () => {
        const csv = toCsv(toRows({ receivedAt: '2026-12-08T10:00:00Z', participant: 'p1', answers: filled() }));
        expect(csv.split('\r\n')).toHaveLength(3);
        expect(csv).toContain('"Epidemiologist, ""surveillance"", unit"');
    });

    it('keeps the latest answer from each browser', () => {
        const latest = latestPerBrowser([
            { receivedAt: '2026-12-08T09:00:00Z', participant: 'a', answers: { country: 'old' } },
            { receivedAt: '2026-12-08T10:00:00Z', participant: 'a', answers: { country: 'new' } },
            { receivedAt: '2026-12-08T09:30:00Z', participant: 'b', answers: { country: 'other' } },
        ]);
        expect(latest.map(item => (item.answers as { country: string }).country)).toEqual(['new', 'other']);
    });
});
