import { describe, expect, it } from 'vitest';
import { SHIFT_POOL, signed1 } from './shiftPool.data';

// The numbers the slide More shifted baseline models says (shiftPoolThailand.json).
describe('more shifted baseline models', () => {
    const { byN } = SHIFT_POOL;
    const first = byN[0];
    const last = byN[byN.length - 1];

    it('has evaluations from 2 to 21 models over 21 pairs of years', () => {
        expect(byN.map(row => row.n)).toEqual(Array.from({ length: 20 }, (_, i) => i + 2));
        expect([SHIFT_POOL.firstYear, SHIFT_POOL.lastYear, SHIFT_POOL.yearPairs]).toEqual([2000, 2021, 21]);
    });

    it('says the pick is worse the next year for every number of models, and the validation year looks better with more', () => {
        expect(byN.every(row => row.mean.next < 0)).toBe(true);
        expect(byN.every((row, i) => i === 0 || row.mean.validation >= byN[i - 1].mean.validation)).toBe(true);
        expect(signed1(last.mean.next)).toBe('−0.4%');
        expect(signed1(first.mean.validation)).toBe('+0.1%');
        expect(signed1(last.mean.validation)).toBe('+0.6%');
    });

    it('writes small gains with one decimal', () => {
        expect(signed1(0.0058)).toBe('+0.6%');
        expect(signed1(-0.0042)).toBe('−0.4%');
        expect(signed1(0.0004)).toBe('0%');
    });
});
