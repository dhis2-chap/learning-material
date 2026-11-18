import { describe, expect, it } from 'vitest';
import { missesAtHorizon, type ScoredForecast } from './sameMisses.compute';

const forecast = (orgUnit: string, period: string, horizon: number, reported: number, median: number): ScoredForecast => ({
    orgUnit, period, horizon, reported, q10: median - 4, q25: median - 2, q50: median, q75: median + 2, q90: median + 4, absoluteError: Math.abs(median - reported),
});

const FORECASTS = [
    forecast('A', '2026W03', 2, 10, 20), // 10 off
    forecast('A', '2026W01', 2, 10, 10), // spot on
    forecast('A', '2026W02', 2, 50, 20), // 30 off
    forecast('A', '2026W02', 1, 50, 45),
    forecast('B', '2026W02', 2, 5, 500),
];

describe('missesAtHorizon', () => {
    const { misses, reported, mae, rmse } = missesAtHorizon(FORECASTS, 'A', 2);

    it('keeps one org unit and one horizon, in time order', () => {
        expect(misses.map(miss => miss.period)).toEqual(['2026W01', '2026W02', '2026W03']);
    });

    it('gives each forecast its share of the misses and of the squared misses', () => {
        expect(misses.map(miss => miss.shareMae)).toEqual([0, 0.75, 0.25]);
        expect(misses.map(miss => miss.shareRmse)).toEqual([0, 0.9, 0.1]);
    });

    it('works out MAE and RMSE of the series', () => {
        expect(mae).toBeCloseTo(40 / 3);
        expect(rmse).toBeCloseTo(Math.sqrt(1000 / 3));
    });

    it('lists what was reported once per period, from every horizon', () => {
        expect(reported).toEqual([{ period: '2026W01', value: 10 }, { period: '2026W02', value: 50 }, { period: '2026W03', value: 10 }]);
    });

    it('gives no shares when there is nothing to share', () => {
        expect(missesAtHorizon(FORECASTS, 'C', 2).misses).toEqual([]);
        expect(missesAtHorizon([forecast('A', '2026W01', 1, 5, 5)], 'A', 1).misses[0]).toMatchObject({ shareMae: 0, shareRmse: 0 });
    });
});
