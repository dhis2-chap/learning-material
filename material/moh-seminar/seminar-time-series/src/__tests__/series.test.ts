import { describe, expect, it } from 'vitest';
import { CLIMATE_MODEL, CLIMATE_SCORES, DISTRICTS, ERROR_CORRELATION, ERROR_CORRELATION_WITHIN, EXAMPLE, fitted, heldOut, INCIDENCE, LAST_MONTH_SCORES, LEVELS_SCORES, PERIODS, POINTS, REFERENCES, THREE_MONTHS_OLD, YEARS } from '../series';

const score = (scores: typeof CLIMATE_SCORES, key: string) => scores.schemes.find(scheme => scheme.key === key)!.r2;

describe('every district and month as one point', () => {
    it('has one point for each district and month after the first year', () => {
        expect(POINTS).toBe(DISTRICTS.length * (PERIODS.length - 12));
        expect(YEARS).toHaveLength(PERIODS.length / 12 - 1);
        expect(EXAMPLE).toBeGreaterThanOrEqual(0);
        expect(INCIDENCE.flat().every(value => value > 0)).toBe(true);
    });

    it('leaving one year out gives the same whether the other years are one group or many', () => {
        const year = YEARS[5];
        const asTwoGroups = heldOut(CLIMATE_MODEL, row => (row.year === year ? 1 : 0), [1]);
        expect(heldOut(CLIMATE_MODEL, row => row.year, [year])).toBeCloseTo(asTwoGroups, 10);
        // Fitted to all the rows, the model is at least as close to them as when a year is held out.
        expect(fitted(CLIMATE_MODEL).r2).toBeGreaterThan(score(CLIMATE_SCORES, 'years'));
    });

    it('the regression on rainfall and temperature explains little, however it is validated', () => {
        for (const scheme of CLIMATE_SCORES.schemes) {
            expect(scheme.r2).toBeGreaterThan(0.05);
            expect(scheme.r2).toBeLessThan(0.2);
        }
        expect(ERROR_CORRELATION_WITHIN).toBeGreaterThan(0.7);
        expect(ERROR_CORRELATION).toBeGreaterThan(ERROR_CORRELATION_WITHIN);
    });

    it('the model with levels looks best on random months and worst on a district it has not seen', () => {
        expect(score(LEVELS_SCORES, 'random')).toBeGreaterThan(score(LEVELS_SCORES, 'years') + 0.1);
        expect(score(LEVELS_SCORES, 'years')).toBeGreaterThan(score(LEVELS_SCORES, 'forward'));
        expect(score(LEVELS_SCORES, 'forward')).toBeGreaterThan(score(LEVELS_SCORES, 'districts') + 0.1);
        expect(LEVELS_SCORES.trained).toBeGreaterThan(score(LEVELS_SCORES, 'random'));
    });

    it('the month before beats both regressions, and loses most of that when it is three months old', () => {
        const [climate, levels, districtMean, lastYear, lastMonth] = REFERENCES.map(item => item.r2);
        expect(lastMonth).toBeGreaterThan(levels + 0.2);
        expect(levels).toBeGreaterThan(lastYear);
        expect(lastYear).toBeGreaterThan(climate);
        expect(districtMean).toBeGreaterThan(climate + 0.1);
        expect(THREE_MONTHS_OLD).toBeLessThan(lastYear);
        expect(score(LAST_MONTH_SCORES, 'forward')).toBeGreaterThan(0.7);
    });
});
