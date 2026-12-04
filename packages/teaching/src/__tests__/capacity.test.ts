import { describe, expect, it } from 'vitest';
import { SYNTHETIC_DISTRICT, nextMonths } from '@learning-material/data';
import { capacitySetup, fitCapacity, type CapacitySetup } from '../capacity';

const setupOf = (result: ReturnType<typeof capacitySetup>): CapacitySetup => {
    if ('problem' in result) throw new Error(result.problem);
    return result;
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

    // The same numbers numpy's least squares gives on the synthetic district that Session 1 shows, so the demo's
    // story holds: the training miss shrinks, the held-out miss shrinks and then grows, and the flexible model's band
    // becomes too narrow.
    it('matches numpy on the synthetic district', () => {
        const setup = setupOf(capacitySetup(SYNTHETIC_DISTRICT));
        const expected: Record<number, [number, number, number]> = {
            1: [36.442, 28.4171, 0.75],
            9: [13.3028, 20.0009, 0.5833],
            18: [9.0741, 98.7775, 0.0833],
        };
        for (const [past, [train, test, coverage]] of Object.entries(expected)) {
            const fit = fitCapacity(setup, Number(past));
            // Within half a percent: the solver's tiny stabilising term moves the flexible fits a little.
            expect(Math.abs(fit.trainError / train - 1)).toBeLessThan(0.005);
            expect(Math.abs(fit.testError / test - 1)).toBeLessThan(0.005);
            expect(fit.testCoverage).toBeCloseTo(coverage, 3);
        }
        const fits = setup.steps.map(step => fitCapacity(setup, step));
        // Trained on log cases, so the miss in cases need not shrink at every step; over the whole slider it does.
        expect(fits.at(-1)!.trainError).toBeLessThan(fits[0].trainError * 0.7);
        const best = fits.reduce((bestFit, fit) => (fit.testError < bestFit.testError ? fit : bestFit));
        expect(best.pastPeriods).toBeGreaterThan(fits[0].pastPeriods);
        expect(best.pastPeriods).toBeLessThan(fits.at(-1)!.pastPeriods);
        expect(setup.steps.at(-1)).toBe(18);
    });
});
