import { describe, expect, it } from 'vitest';
import { casesAround, CHAP_ORG_UNIT, CHAP_REQUESTS, comparePeriodIds } from '../chapRequests';
import { CHAP_SHARED } from '../shared';

const at = (pe: string, value = 1) => ({ pe, ou: 'x', value });

describe('the shared Chap dataset', () => {
    it('is saved from a Chap server and has every shared request', () => {
        expect(CHAP_SHARED.taken?.server).toMatch(/^https?:\/\//);
        expect(Object.keys(CHAP_SHARED.data).sort()).toEqual(Object.keys(CHAP_REQUESTS).sort());
    });

    it('holds one province only', () => {
        const { dataset, evaluation, forecast, alerts } = CHAP_SHARED.data;
        expect(dataset.orgUnits.map(unit => unit.id)).toEqual([CHAP_ORG_UNIT]);
        expect(new Set([...evaluation.entries.map(e => e.orgUnit), ...forecast.entries.map(e => e.orgUnit), ...alerts.map(a => a.orgUnit)])).toEqual(new Set([CHAP_ORG_UNIT]));
    });
});

describe('period ids', () => {
    it('sorts weeks by number, not as text', () => {
        expect(['2026W10', '2026W8', '2025W52'].sort(comparePeriodIds)).toEqual(['2025W52', '2026W8', '2026W10']);
        expect(['202402', '202401'].sort(comparePeriodIds)).toEqual(['202401', '202402']);
    });

    it('keeps the periods before a split and everything after it', () => {
        const cases = ['2026W5', '2026W1', '2026W3', '2026W4', '2026W2'].map(pe => at(pe));
        expect(casesAround(cases, '2026W4', 2).map(item => item.pe)).toEqual(['2026W2', '2026W3', '2026W4', '2026W5']);
        expect(casesAround(cases, '2026W9', 2).map(item => item.pe)).toEqual(['2026W4', '2026W5']);
    });
});
