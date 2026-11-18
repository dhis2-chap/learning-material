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
