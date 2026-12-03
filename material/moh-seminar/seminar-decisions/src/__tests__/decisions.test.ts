import { describe, expect, it } from 'vitest';
import { closeBelowCut, exceedanceShare, rankOrgUnits, signalLevel, type ForecastRow } from '../decisions';

describe('exceedanceShare', () => {
    it('is the share of values strictly above the threshold', () => {
        expect(exceedanceShare([1, 2, 3, 4], 2)).toBe(0.5);
        expect(exceedanceShare([1, 2, 3, 4], 4)).toBe(0);
        expect(exceedanceShare([1, 2, 3, 4], 0)).toBe(1);
    });
    it('is not defined without values', () => {
        expect(exceedanceShare([], 1)).toBeNaN();
    });
});

describe('signalLevel', () => {
    const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    it('gives the most severe level that fires', () => {
        const levels = [
            { name: 'monitor', threshold: 3, required: 0.5 },
            { name: 'action', threshold: 5, required: 0.5 },
        ];
        expect(signalLevel(values, levels)).toBe('action');
        expect(signalLevel(values, [levels[0], { ...levels[1], threshold: 6 }])).toBe('monitor');
    });
    it('fires when the probability equals the required one', () => {
        expect(signalLevel(values, [{ name: 'monitor', threshold: 5, required: 0.5 }])).toBe('monitor');
    });
    it('gives no signal when no level fires, and skips a level without a threshold', () => {
        expect(signalLevel(values, [{ name: 'monitor', threshold: 9, required: 0.5 }])).toBeNull();
        expect(signalLevel(values, [{ name: 'monitor', threshold: null, required: 0 }])).toBeNull();
    });
});

describe('rankOrgUnits', () => {
    const rows: ForecastRow[] = [
        { id: 'big', population: 1_000_000, low: 5, median: 10, high: 20 },
        { id: 'small', population: 100_000, low: 1, median: 4, high: 6 },
        { id: 'unknown', population: null, low: 0, median: 7, high: 9 },
    ];
    it('ranks by cases', () => {
        expect(rankOrgUnits(rows, 'cases').map(row => row.id)).toEqual(['big', 'unknown', 'small']);
    });
    it('ranks by cases per person and leaves out org units without a population', () => {
        const ranked = rankOrgUnits(rows, 'incidence');
        expect(ranked.map(row => row.id)).toEqual(['small', 'big']);
        expect(ranked[0].shown.median).toBeCloseTo(4);
        expect(ranked[1].shown.median).toBeCloseTo(1);
        expect(ranked.map(row => row.rank)).toEqual([1, 2]);
    });
    it('finds the org units below the cut whose band reaches above it', () => {
        const ranked = rankOrgUnits(rows, 'cases');
        expect(closeBelowCut(ranked, 1).map(row => row.id)).toEqual([]);
        expect(closeBelowCut(ranked, 2).map(row => row.id)).toEqual([]);
        expect(closeBelowCut(rankOrgUnits([...rows, { id: 'wide', population: 1, low: 0, median: 1, high: 30 }], 'cases'), 1).map(row => row.id)).toEqual(['wide']);
    });
});
