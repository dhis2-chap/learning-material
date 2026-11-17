import { describe, expect, it } from 'vitest';
import { chap } from '../chap-data';
import { workOutMae } from './maeByHand.compute';

const entry = (period: string, quantile: number, value: number, orgUnit = 'a') => ({ orgUnit, period, quantile, value });

describe('working out MAE by hand', () => {
    it('takes the median, the absolute error of each week, then the plain average', () => {
        const entries = [
            entry('2026W10', 0.1, 1), entry('2026W10', 0.5, 12), entry('2026W10', 0.9, 30),
            entry('2026W9', 0.5, 5),
            entry('2026W11', 0.5, 4),
        ];
        const actual = [{ pe: '2026W9', value: 8 }, { pe: '2026W10', value: 10 }, { pe: '2026W11', value: 4 }];
        const result = workOutMae(entries, actual);
        expect(result.rows).toEqual([
            { period: '2026W9', middle: 5, reported: 8, error: 3 },
            { period: '2026W10', middle: 12, reported: 10, error: 2 },
            { period: '2026W11', middle: 4, reported: 4, error: 0 },
        ]);
        expect(result.total).toBe(5);
        expect(result.mae).toBeCloseTo(5 / 3);
        expect(result.exactMae).toBeCloseTo(5 / 3);
    });

    it('leaves out weeks with nothing reported, and other org units', () => {
        const entries = [entry('2026W1', 0.5, 3), entry('2026W2', 0.5, 9), entry('2026W1', 0.5, 100, 'b')];
        const result = workOutMae(entries, [{ pe: '2026W1', value: 1 }, { pe: '2026W2', value: null }], 'a');
        expect(result.rows.map(row => row.period)).toEqual(['2026W1']);
        expect(result.mae).toBe(2);
    });

    it('rounds each row so it adds up as shown, and stays within 0.05 of the exact MAE', () => {
        const result = workOutMae([entry('2026W1', 0.5, 15.32), entry('2026W2', 0.5, 9.35)], [{ pe: '2026W1', value: 9 }, { pe: '2026W2', value: 38 }]);
        expect(result.rows.map(row => [row.middle, row.error])).toEqual([[15.3, 6.3], [9.4, 28.6]]);
        expect(result.total).toBe(34.9);
        expect(Math.abs(result.mae - result.exactMae)).toBeLessThanOrEqual(0.05);
    });

    it('shows 12 weeks of the saved backtest, with the same MAE as Chap to one decimal', () => {
        const { entries, actualCases } = chap.data.evaluation;
        const result = workOutMae(entries, actualCases);
        expect(result.rows).toHaveLength(12);
        expect(result.mae.toFixed(1)).toBe(result.exactMae.toFixed(1));
    });
});
