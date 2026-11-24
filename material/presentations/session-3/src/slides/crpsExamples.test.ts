import { describe, expect, it } from 'vitest';
import { DIFFERENT_PICKS, SAME_MEDIAN, sampleCrps, samplesOf, scored } from './crpsExamples.data';

// The slides state these in words, so the invented forecasts must keep showing them.
describe('the invented CRPS examples', () => {
    it('CRPS of a forecast with no band is the absolute error', () => {
        expect(sampleCrps(samplesOf(40, 0), 52)).toBeCloseTo(12, 10);
    });

    it('same median: one MAE, and CRPS is lowest for the band in the middle', () => {
        const [narrow, wider, wide] = SAME_MEDIAN.map(scored);
        expect(narrow.mae).toBeCloseTo(wider.mae, 10);
        expect(wide.mae).toBeCloseTo(wider.mae, 10);
        expect(wider.crps).toBeLessThan(narrow.crps - 1);
        expect(wider.crps).toBeLessThan(wide.crps - 1);
        expect(narrow.inside).toBeLessThan(6);
        expect(wide.inside).toBe(wide.weeks.length);
    });

    it('different picks: model A has the lower MAE, model B the lower CRPS', () => {
        const [a, b] = DIFFERENT_PICKS.map(scored);
        expect(a.mae).toBeLessThan(b.mae - 0.5);
        expect(b.crps).toBeLessThan(a.crps - 0.5);
        expect(a.inside).toBeLessThan(6);
    });
});
