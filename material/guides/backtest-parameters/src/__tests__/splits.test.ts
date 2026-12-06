import { describe, expect, it } from 'vitest';
import { canEstimateSelectionBias, layoutBacktest, splitsForSelectionBias } from '../splits';

describe('backtest layout', () => {
    it('places the splits as chap-core does, counted back from the end', () => {
        // The example in chap-core's train_test_generator: 20 periods, 3 forecast periods, 2 splits, step 1.
        const layout = layoutBacktest(20, { nPeriods: 3, nSplits: 2, stride: 1, nRetrain: 1 });
        expect(layout?.trainEnd).toBe(15);
        expect(layout?.splits.map(({ first, last }) => [first, last])).toEqual([[16, 18], [17, 19]]);
        expect(layout?.windowLength).toBe(4);
    });

    it('covers forecast periods + (splits − 1) × step periods, ending with the data', () => {
        const layout = layoutBacktest(452, { nPeriods: 8, nSplits: 100, stride: 1, nRetrain: 1 });
        expect(layout?.windowLength).toBe(107);
        expect(layout?.splits.at(-1)?.last).toBe(451);
    });

    it('trains at evenly spaced splits, always the first', () => {
        const layout = layoutBacktest(100, { nPeriods: 3, nSplits: 7, stride: 1, nRetrain: 2 });
        expect(layout?.splits.flatMap((split, index) => (split.trains ? [index] : []))).toEqual([0, 3]);
    });

    it('says when the data is too short', () => {
        expect(layoutBacktest(30, { nPeriods: 8, nSplits: 30, stride: 1, nRetrain: 1 })).toBeNull();
    });
});

describe('selection bias', () => {
    // Checked against chap-core's estimator: at 8 forecast periods it needs 77 split points, at 4 it needs 31.
    it('needs many split points when each split forecasts several periods', () => {
        expect(canEstimateSelectionBias(7, 8)).toBe(false);
        expect(canEstimateSelectionBias(50, 8)).toBe(false);
        expect(canEstimateSelectionBias(100, 8)).toBe(true);
        expect(canEstimateSelectionBias(20, 4)).toBe(false);
        expect(canEstimateSelectionBias(45, 4)).toBe(true);
    });

    it('finds about the same minimum as chap-core', () => {
        expect(Math.abs((splitsForSelectionBias(8) ?? 0) - 77)).toBeLessThanOrEqual(6);
        expect(Math.abs((splitsForSelectionBias(4) ?? 0) - 31)).toBeLessThanOrEqual(4);
    });
});

describe('the table of splits needed', () => {
    it('agrees with the rule as the browser works it out', async () => {
        const { SPLITS_FOR_SELECTION_BIAS } = await import('../splits');
        for (const [periods, splits] of SPLITS_FOR_SELECTION_BIAS.filter(([periods]) => periods <= 8)) {
            expect(Math.abs((splitsForSelectionBias(periods) ?? 0) - splits)).toBeLessThanOrEqual(Math.max(2, splits * 0.1));
        }
    });
});
