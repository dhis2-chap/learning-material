import { describe, expect, it } from 'vitest';
import { SYNTHETIC_DISTRICT } from '@learning-material/data';
import { baselineById } from '../baselines';
import { confusion, isAlert, outbreakForecast, outbreakMetrics, outbreakMetricsRow, seasonalThreshold } from '../outbreak';


describe('outbreak threshold', () => {
    it('is the same month’s mean plus two sample standard deviations, as chap-core’s seasonal strategy', () => {
        const history = [10, 20, 30].map((value, index) => ({ period: `202${index}03`, value }));
        expect(seasonalThreshold(history, '202303')).toBeCloseTo(20 + 2 * 10);
        expect(seasonalThreshold(history, '202304')).toBeUndefined();
    });
});

describe('alerts', () => {
    const forecast = { quantile_low: 10, quantile_mid_low: 20, median: 30, quantile_mid_high: 40, quantile_high: 50 };
    it('fire when at least the given share of the forecast is above the threshold', () => {
        expect(isAlert(forecast, 25, 0.5)).toBe(true);
        expect(isAlert(forecast, 35, 0.5)).toBe(false);
        expect(isAlert(forecast, 35, 0.25)).toBe(true);
        expect(isAlert(forecast, 15, 0.75)).toBe(true);
    });
});

describe('one forecast, 6 months ahead from March 2024', () => {
    const scored = (id: Parameters<typeof baselineById>[0]) => confusion(outbreakForecast(SYNTHETIC_DISTRICT.cases, baselineById(id).forecast, '202403'));

    it('covers April to September', () => {
        expect(outbreakForecast(SYNTHETIC_DISTRICT.cases, baselineById('persistence').forecast, '202403').map(cell => cell.period)).toEqual(
            ['202404', '202405', '202406', '202407', '202408', '202409'],
        );
    });

    it('match what the slide says: seasonal shift persistence warns, persistence is a step behind, seasonal median never warns', () => {
        expect(scored('seasonal_shift_persistence')).toEqual({ tp: 5, fp: 1, fn: 0, tn: 0 });
        const persistence = outbreakForecast(SYNTHETIC_DISTRICT.cases, baselineById('persistence').forecast, '202403');
        expect(persistence.every(cell => cell.forecast.median === 94)).toBe(true);
        expect(persistence.filter(cell => cell.alert).map(cell => cell.period)).toEqual(['202407', '202408', '202409']);
        expect(scored('seasonal_median')).toEqual({ tp: 0, fp: 0, fn: 5, tn: 1 });
        expect(outbreakMetrics(scored('seasonal_median')).ppv).toBeUndefined();
    });
});

describe('outbreak metrics row for the chap-blocks table', () => {
    it('reports undefined metrics as null, as Chap’s response does', () => {
        const row = outbreakMetricsRow({ tp: 0, fp: 0, fn: 7, tn: 5 });
        expect(row.nCells).toBe(12);
        expect(row.levels).toEqual([{ level: 'Alert', metrics: { sensitivity: 0, ppv: null, specificity: 1, f1: 0 } }]);
    });
});
