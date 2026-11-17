import { describe, expect, it } from 'vitest';
import { compareScales, maeInCases, maeOnLogScale, scaled } from './logScale.compute';
import { bandsView } from './readingBands.data';

describe('why we use the log scale', () => {
    const weeks = [{ median: 20, reported: 30 }, { median: 60, reported: 40 }];

    it('works out MAE in cases and on the log scale', () => {
        expect(maeInCases(weeks)).toBe(15);
        expect(maeOnLogScale(weeks)).toBeCloseTo((Math.log(31 / 21) + Math.log(61 / 41)) / 2);
    });

    it('makes the miss ten times bigger in cases in a district with ten times the cases', () => {
        expect(maeInCases(scaled(weeks, 10))).toBeCloseTo(150);
    });

    it('lets the large district decide the average in cases, and counts both about the same on the log scale', () => {
        const result = compareScales(bandsView().weeks, 10);
        expect(result.cases.large).toBeCloseTo(10 * result.cases.small);
        expect(result.cases.largeShare).toBeCloseTo(10 / 11);
        expect(result.log.largeShare).toBeGreaterThan(0.48);
        expect(result.log.largeShare).toBeLessThan(0.52);
    });
});
