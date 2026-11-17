import { describe, expect, it } from 'vitest';
import { aggregateScores, quantileOf, SAMPLE_QUANTILES, scoreSamples } from './metricScores.compute';

describe('scores from samples, as Chap computes them', () => {
    it('takes quantiles as numpy does, and k/100 gives back each of 101 samples', () => {
        expect(quantileOf([1, 2, 3, 4], 0.5)).toBe(2.5);
        expect(quantileOf([0, 10], 0.1)).toBeCloseTo(1, 10);
        const samples = Array.from({ length: 101 }, (_, index) => index * index);
        expect(SAMPLE_QUANTILES.map(q => quantileOf(samples, q))).toEqual(samples.map(value => expect.closeTo(value, 6)));
    });

    it('scores one forecast: error of the median, CRPS on cases and on log values', () => {
        const scores = scoreSamples([0, 2, 4], 1);
        expect(scores.absoluteError).toBe(1);
        // E|X − 1| = (1 + 1 + 3) / 3; half the mean pairwise distance = (0+2+4+2+0+2+4+2+0) / 9 / 2
        expect(scores.crps).toBeCloseTo(5 / 3 - 8 / 9, 10);
        expect(scores.quantiles.q50).toBe(2);
        expect(scores.crpsLog1p).toBeGreaterThan(0);
    });

    it('aggregates as Chap does: means, and the root of the mean square for RMSE', () => {
        const scores = [scoreSamples([3], 0), scoreSamples([4], 0)];
        expect(aggregateScores(scores)).toMatchObject({ mae: 3.5, rmse: Math.sqrt(12.5), crps: 3.5 });
    });
});
