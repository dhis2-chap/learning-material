import { describe, expect, it } from 'vitest';
import { SYNTHETIC_DISTRICT, SYNTHETIC_DISTRICT_LONG } from '@learning-material/data';
import { capacityGrid, capacitySetup, fitCapacitySplit, type CapacitySplitFit } from '../capacity';

const setupOf = (data: typeof SYNTHETIC_DISTRICT) => {
    const setup = capacitySetup(data);
    if ('problem' in setup) throw new Error(setup.problem);
    return setup;
};

describe('fitCapacitySplit', () => {
    const setup = setupOf(SYNTHETIC_DISTRICT_LONG);

    it('trains on the years before 2024, validates on 2024 and tests on 2025', () => {
        const fit = fitCapacitySplit(setup, 4);
        const yearsOf = (part: string) => [...new Set(fit.points.filter(point => point.part === part).map(point => point.period.slice(0, 4)))];
        expect(yearsOf('train').at(-1)).toBe('2023');
        expect(yearsOf('validation')).toEqual(['2024']);
        expect(yearsOf('test')).toEqual(['2025']);
    });
});

describe('capacityGrid', () => {
    const grid = capacityGrid(setupOf(SYNTHETIC_DISTRICT_LONG))!;
    const cells: CapacitySplitFit[] = grid.fits.flat();
    const lowest = (key: 'validationError' | 'testError') => cells.reduce((best, fit) => (fit[key] < best[key] ? fit : best));

    // On 2025 the penalty is what tames the longest choice: without it, 28 past months overfits badly.
    it('fits 28 past months far better on the test year with a penalty than without', () => {
        const longest = grid.steps.length - 1;
        expect(grid.steps[longest]).toBe(28);
        expect(grid.fits[0][longest].testError).toBeGreaterThan(grid.fits[5][longest].testError * 3);
    });

    // What the slide shows: the two years have the same pattern of good and bad settings, but the pick on validation is
    // a lucky cell in the bad region. On the test year it is among the worst, like its neighbours.
    it('picks a lucky setting on validation that is among the worst on the test year', () => {
        const rank = (values: number[]) => values.map(value => values.filter(other => other < value).length);
        const validation = rank(cells.map(fit => fit.validationError));
        const test = rank(cells.map(fit => fit.testError));
        const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
        const [mv, mt] = [mean(validation), mean(test)];
        const correlation = validation.reduce((sum, value, index) => sum + (value - mv) * (test[index] - mt), 0)
            / Math.sqrt(validation.reduce((sum, value) => sum + (value - mv) ** 2, 0) * test.reduce((sum, value) => sum + (value - mt) ** 2, 0));
        expect(correlation).toBeGreaterThan(0.6);

        const picked = lowest('validationError');
        expect(picked).not.toBe(lowest('testError'));
        expect(test[cells.indexOf(picked)]).toBeGreaterThan(cells.length * 0.9);
        // Its neighbours on the validation year are mostly in the worse half.
        const row = grid.fits.findIndex(fits => fits.includes(picked));
        const column = grid.fits[row].indexOf(picked);
        const neighbours = grid.fits.slice(Math.max(0, row - 1), row + 2).flatMap(fits => fits.slice(Math.max(0, column - 1), column + 2)).filter(fit => fit !== picked);
        expect(neighbours.filter(fit => validation[cells.indexOf(fit)] > cells.length / 2).length).toBeGreaterThan(neighbours.length / 2);
    });
});
