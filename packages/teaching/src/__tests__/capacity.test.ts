import { describe, expect, it } from 'vitest';
import { nextMonths, seriesFromDataset, type PresentationDataset } from '@learning-material/data';
import saved from '../../../../material/presentations/model-capacity/src/data/chap.json';
import { capacitySetup, fitCapacity, type CapacitySetup } from '../capacity';

const setupOf = (result: ReturnType<typeof capacitySetup>): CapacitySetup => {
    if ('problem' in result) throw new Error(result.problem);
    return result;
};

const chapSeries = () => {
    const entry = (saved as { data: { dataset: PresentationDataset } }).data.dataset;
    return seriesFromDataset(entry);
};

describe('model capacity', () => {
    it('refuses data that is too short or neither weekly nor monthly', () => {
        expect('problem' in capacitySetup({ id: 'a', name: 'a', cases: nextMonths('202001', 30).map(period => ({ period, value: 1 })) })).toBe(true);
        expect('problem' in capacitySetup({ id: 'a', name: 'a', cases: [{ period: '2020', value: 1 }] })).toBe(true);
    });

    it('learns an exact rule back when the data follows one', () => {
        // Each month's log cases are 0.5 + 0.8 × those of three months earlier: one past month is enough.
        const periods = nextMonths('201001', 72);
        const logs: number[] = [1, 2, 3];
        while (logs.length < periods.length) logs.push(0.5 + 0.8 * logs[logs.length - 3]);
        const setup = setupOf(capacitySetup({ id: 'a', name: 'a', cases: periods.map((period, index) => ({ period, value: Math.expm1(logs[index]) })) }));
        const fit = fitCapacity(setup, 1);
        expect(fit.trainError).toBeLessThan(1e-6);
        expect(fit.testError).toBeLessThan(1e-6);
    });

    // The same numbers numpy's least squares gives on the saved Chap data (dataset 5, province XKGgynPS1WZ), so the
    // deck's story holds: the training miss always shrinks, the held-out miss shrinks and then grows, and the
    // flexible model's band becomes too narrow.
    it('matches numpy on the saved Chap data', () => {
        const setup = setupOf(capacitySetup(chapSeries()));
        const expected: Record<number, [number, number, number]> = {
            1: [3.9907, 4.2179, 0.75],
            13: [3.9202, 3.8631, 0.7308],
            78: [3.2446, 3.7627, 0.7115],
            156: [2.6049, 8.2303, 0.3077],
        };
        for (const [past, [train, test, coverage]] of Object.entries(expected)) {
            const fit = fitCapacity(setup, Number(past));
            expect(fit.trainError).toBeCloseTo(train, 3);
            expect(fit.testError).toBeCloseTo(test, 3);
            expect(fit.testCoverage).toBeCloseTo(coverage, 3);
        }
        const fits = setup.steps.map(step => fitCapacity(setup, step));
        // Trained on log cases, so the miss in cases need not shrink at every step; over the whole slider it does.
        expect(fits.at(-1)!.trainError).toBeLessThan(fits[0].trainError * 0.7);
        const best = fits.reduce((bestFit, fit) => (fit.testError < bestFit.testError ? fit : bestFit));
        expect(best.pastPeriods).toBeGreaterThan(fits[0].pastPeriods);
        expect(best.pastPeriods).toBeLessThan(fits.at(-1)!.pastPeriods);
        expect(setup.steps.at(-1)).toBe(156);
    });
});
