import { describe, expect, it } from 'vitest';
import { SYNTHETIC_DISTRICT } from '@learning-material/data';
import { capacitySetup, fitCapacity, type CapacitySetup } from '../capacity';

describe('fitCapacity with periods after the tested ones', () => {
    const setup = capacitySetup(SYNTHETIC_DISTRICT) as CapacitySetup;
    const end = setup.testStart + 6;
    const largest = setup.steps.at(-1)!;

    it('tests only the periods up to the end, and does not use the later ones unless told to', () => {
        const honest = fitCapacity(setup, largest, { end, trainAfter: false });
        expect(honest.points.filter(point => point.part === 'test')).toHaveLength(6);
        expect(honest.points.some(point => point.part === 'after')).toBe(false);
        // The same model as the plain fit: only the periods it is scored on differ.
        const plain = fitCapacity(setup, largest);
        expect(honest.points.filter(point => point.part === 'test').map(point => point.median)).toEqual(plain.points.filter(point => point.part === 'test').slice(0, 6).map(point => point.median));
    });

    it('marks the later periods as trained on when they are', () => {
        const leak = fitCapacity(setup, largest, { end, trainAfter: true });
        expect(leak.points.filter(point => point.part === 'after')).toHaveLength(setup.values.length - end);
    });

    it('hides much of the overfitting of the largest model when the later periods are in the training data', () => {
        const honest = fitCapacity(setup, largest, { end, trainAfter: false }).testError;
        const leak = fitCapacity(setup, largest, { end, trainAfter: true }).testError;
        expect(leak).toBeLessThan(0.6 * honest);
    });

    it('changes little for a small model, which has little to overfit with', () => {
        const honest = fitCapacity(setup, 1, { end, trainAfter: false }).testError;
        expect(Math.abs(fitCapacity(setup, 1, { end, trainAfter: true }).testError - honest)).toBeLessThan(0.1 * honest);
    });
});

describe('fitCapacity with a number per year, tested on the outbreak year', () => {
    // The district up to and with 2024, its outbreak year, so that 2024 is the year held out.
    const setup = capacitySetup({ ...SYNTHETIC_DISTRICT, cases: SYNTHETIC_DISTRICT.cases.filter(point => point.period < '202501') }) as CapacitySetup;
    const end = setup.testStart + 6;
    const miss = (pastPeriods: number, trainAfter: boolean, yearEffect: boolean) => fitCapacity(setup, pastPeriods, { end, trainAfter }, { yearEffect }).testError;

    it('holds out 2024', () => {
        expect(setup.periods[setup.testStart]).toBe('202401');
    });

    it('scores much better when the later months of the year are in the training data', () => {
        for (const pastPeriods of [6, 12]) expect(miss(pastPeriods, true, true)).toBeLessThan(0.7 * miss(pastPeriods, false, true));
    });

    it('gains nothing like that without the number per year', () => {
        for (const pastPeriods of [6, 12]) expect(miss(pastPeriods, true, false)).toBeGreaterThan(0.9 * miss(pastPeriods, false, false));
    });

    it('counts a number for every year it has data from', () => {
        expect(fitCapacity(setup, 6, { end, trainAfter: false }, { yearEffect: true }).parameters).toBe(6 + 1 + 4);
        expect(fitCapacity(setup, 6, { end, trainAfter: true }, { yearEffect: true }).parameters).toBe(6 + 1 + 5);
        expect(fitCapacity(setup, 6).parameters).toBe(7);
    });
});
