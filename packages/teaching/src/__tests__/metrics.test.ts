import { describe, expect, it } from 'vitest';
import { SYNTHETIC_DISTRICT } from '@learning-material/data';
import { BASELINES, type Quantiles } from '../baselines';
import { BACKTEST_HORIZON, TEST_YEARS, backtest, coverage80, meanAbsoluteError, type BacktestPoint } from '../backtest';
import {
    EXAMPLE_FORECAST,
    METRICS,
    bestOf,
    crps,
    metricById,
    quantileFunction,
    sampleCrps,
    scoreMetric,
    skillRatio,
    stretchBand,
    stretchPoints,
    winkler,
    winkler2575,
} from '../metrics';

const flat = (value: number): Quantiles => ({
    quantile_low: value,
    quantile_mid_low: value,
    median: value,
    quantile_mid_high: value,
    quantile_high: value,
});
const point = (observed: number, forecast: Quantiles = EXAMPLE_FORECAST): BacktestPoint => ({ period: '202501', observed, forecast });

describe('Winkler score', () => {
    it('is the band width when the value is inside', () => {
        expect(winkler(100, 145, 120, 0.5)).toBe(45);
    });

    it('adds 2/α times the distance outside, as chap-core', () => {
        expect(winkler(100, 145, 160, 0.5)).toBe(45 + 4 * 15);
        expect(winkler(100, 145, 90, 0.5)).toBe(45 + 4 * 10);
        expect(winkler(80, 175, 200, 0.2)).toBe(95 + 10 * 25);
    });

    it('scores the 25–75 band on log(1 + x) for the log1p metric', () => {
        const expected = Math.log1p(145) - Math.log1p(100) + 4 * (Math.log1p(160) - Math.log1p(145));
        expect(metricById('winkler_score_25_75_log1p').point(EXAMPLE_FORECAST, 160)).toBeCloseTo(expected, 12);
        expect(winkler2575(EXAMPLE_FORECAST, 160)).toBe(105);
    });
});

describe('CRPS', () => {
    it('is the absolute error for a forecast with no spread', () => {
        expect(crps(flat(50), 80)).toBeCloseTo(30, 6);
    });

    it('matches the sample formula chap-core uses, for samples from the same distribution', () => {
        const q = quantileFunction(EXAMPLE_FORECAST);
        const samples = Array.from({ length: 4000 }, (_, i) => q((i + 0.5) / 4000));
        for (const observed of [0, 60, 120, 160, 300]) {
            expect(crps(EXAMPLE_FORECAST, observed)).toBeCloseTo(sampleCrps(samples, observed), 1);
            expect(crps(EXAMPLE_FORECAST, observed, Math.log1p)).toBeCloseTo(
                sampleCrps(samples.map(Math.log1p), Math.log1p(observed)),
                3,
            );
        }
    });

    it('is smallest near the middle of the forecast', () => {
        const scores = [40, 80, 120, 160, 200].map(observed => crps(EXAMPLE_FORECAST, observed));
        expect(Math.min(...scores)).toBe(scores[2]);
    });

    it('rewards a sharp forecast that is right over a wide one', () => {
        expect(crps(stretchBand(EXAMPLE_FORECAST, 0.5), 120)).toBeLessThan(crps(stretchBand(EXAMPLE_FORECAST, 2), 120));
    });
});

describe('point metrics', () => {
    const points = [point(130), point(110), point(0), point(220)];

    it('MAE, RMSE and MAPE read the median', () => {
        expect(scoreMetric(metricById('mae'), points)).toBe((10 + 10 + 120 + 100) / 4);
        expect(scoreMetric(metricById('rmse'), points)).toBeCloseTo(Math.sqrt((100 + 100 + 14400 + 10000) / 4), 10);
    });

    it('MAPE leaves out months with 0 cases', () => {
        expect(scoreMetric(metricById('mape'), points)).toBeCloseTo(((10 / 130 + 10 / 110 + 100 / 220) * 100) / 3, 10);
    });

    it('RMSE is never below MAE', () => {
        expect(scoreMetric(metricById('rmse'), points)).toBeGreaterThanOrEqual(scoreMetric(metricById('mae'), points));
    });

    it('coverage counts values inside 10–90, edges included', () => {
        expect(scoreMetric(metricById('coverage_10_90'), [point(80), point(175), point(176), point(79)])).toBe(0.5);
    });
});

describe('ranking and comparison', () => {
    it('picks the lowest error, and for coverage the one closest to reaching 80%', () => {
        expect(bestOf(metricById('mae'), [30, 20, 20, 40])).toEqual([1, 2]);
        expect(bestOf(metricById('coverage_10_90'), [0.5, 0.85, 0.8, 0.95])).toEqual([1, 2, 3]);
    });

    it('gives the skill ratio as Chap does', () => {
        expect(skillRatio(80, 100)).toBeCloseTo(0.2, 12);
        expect(skillRatio(150, 100)).toBeCloseTo(-0.5, 12);
        expect(skillRatio(1, 0)).toBeNaN();
    });

    it('stretches the band around the same middle line, never below 0', () => {
        const wide = stretchBand(EXAMPLE_FORECAST, 2);
        expect(wide.median).toBe(120);
        expect(wide.quantile_high).toBe(230);
        expect(stretchBand(EXAMPLE_FORECAST, 4).quantile_low).toBe(0);
    });
});

describe('metrics on the bundled data', () => {
    const scores = (year: string) => {
        const testYear = TEST_YEARS.find(item => item.year === year)!;
        return BASELINES.map(baseline => backtest(SYNTHETIC_DISTRICT.cases, baseline.forecast, testYear.splits, BACKTEST_HORIZON));
    };

    it('MAE and coverage agree with the session 1 functions', () => {
        for (const points of scores('2025')) {
            expect(scoreMetric(metricById('mae'), points)).toBeCloseTo(meanAbsoluteError(points), 10);
            expect(scoreMetric(metricById('coverage_10_90'), points)).toBeCloseTo(coverage80(points), 10);
        }
    });

    it('every headline metric gives a finite score for every baseline and year', () => {
        for (const year of ['2024', '2025']) {
            for (const points of scores(year)) {
                for (const metric of METRICS) expect(Number.isFinite(scoreMetric(metric, points))).toBe(true);
            }
        }
    });

    it('in the outbreak year, seasonal shift persistence wins on every error metric', () => {
        const all = scores('2024');
        const persistence = BASELINES.findIndex(baseline => baseline.id === 'seasonal_shift_persistence');
        for (const metric of METRICS.filter(item => item.goal === 'lower')) {
            expect(bestOf(metric, all.map(points => scoreMetric(metric, points)))).toContain(persistence);
        }
    });
});

/** The numbers and rankings the metrics presentations state in words. If the data or a formula changes, fix the slides. */
describe('statements in the metrics presentations', () => {
    const at = (year: string, id: string) => {
        const testYear = TEST_YEARS.find(item => item.year === year)!;
        return backtest(SYNTHETIC_DISTRICT.cases, BASELINES.find(item => item.id === id)!.forecast, testYear.splits, BACKTEST_HORIZON);
    };
    const value = (year: string, baseline: string, metric: Parameters<typeof metricById>[0]) => scoreMetric(metricById(metric), at(year, baseline));
    const winner = (year: string, metric: Parameters<typeof metricById>[0]) =>
        bestOf(metricById(metric), BASELINES.map(baseline => value(year, baseline.id, metric))).map(index => BASELINES[index].id);

    it('MAE: seasonal median 9 and persistence 10 in 2025; persistence far ahead in 2024', () => {
        expect(Math.round(value('2025', 'seasonal_median', 'mae'))).toBe(9);
        expect(Math.round(value('2025', 'seasonal_shift_persistence', 'mae'))).toBe(10);
        expect(winner('2025', 'mae')).toEqual(['seasonal_median']);
        expect(value('2024', 'seasonal_median', 'mae')).toBeGreaterThan(1.5 * value('2024', 'seasonal_shift_persistence', 'mae'));
    });

    it('RMSE: the numbers on the backtest and trap slides', () => {
        expect(Math.round(value('2024', 'global_median', 'rmse'))).toBe(88);
        expect(Math.round(value('2024', 'global_median', 'mae'))).toBe(52);
        expect(Math.round(value('2024', 'seasonal_shift_persistence', 'rmse'))).toBe(19);
        expect(Math.round(value('2024', 'seasonal_shift_persistence', 'mae'))).toBe(15);
        expect([52, 67, 88, 90]).toEqual([
            Math.round(value('2024', 'global_median', 'mae')),
            Math.round(value('2024', 'persistence', 'mae')),
            Math.round(value('2024', 'global_median', 'rmse')),
            Math.round(value('2024', 'persistence', 'rmse')),
        ]);
    });

    it('MAPE: persistence wins in 2025 (12% against 13%) although seasonal median wins MAE', () => {
        expect(winner('2025', 'mape')).toEqual(['seasonal_shift_persistence']);
        expect(Math.round(value('2025', 'seasonal_shift_persistence', 'mape'))).toBe(12);
        expect(Math.round(value('2025', 'seasonal_median', 'mape'))).toBe(13);
    });

    it('coverage: global median has the best coverage in 2025 (83%, tied with persistence) with about three times the error', () => {
        const coverage = BASELINES.map(baseline => value('2025', baseline.id, 'coverage_10_90'));
        expect(Math.round(value('2025', 'global_median', 'coverage_10_90') * 100)).toBe(83);
        expect(Math.max(...coverage)).toBe(value('2025', 'global_median', 'coverage_10_90'));
        expect(coverage.filter(share => share < 0.8).length).toBeGreaterThanOrEqual(2);
        const ratio = value('2025', 'global_median', 'mae') / value('2025', 'seasonal_shift_persistence', 'mae');
        expect(ratio).toBeGreaterThan(2.7);
        expect(ratio).toBeLessThan(3.4);
    });

    it('Winkler and CRPS: persistence is best in both years, with a better band than seasonal median in 2025', () => {
        for (const year of ['2024', '2025']) {
            expect(winner(year, 'winkler_score_25_75_log1p')).toEqual(['seasonal_shift_persistence']);
            expect(winner(year, 'crps_log1p')).toEqual(['seasonal_shift_persistence']);
        }
        expect(value('2025', 'seasonal_shift_persistence', 'coverage_10_90')).toBeGreaterThan(value('2025', 'seasonal_median', 'coverage_10_90'));
    });

    it('together: in 2025 MAE and RMSE pick seasonal median; CRPS, Winkler and MAPE pick seasonal shift persistence; coverage picks global median in 2024 and ties it with persistence in 2025', () => {
        expect(winner('2025', 'rmse')).toEqual(['seasonal_median']);
        for (const metric of ['crps_log1p', 'winkler_score_25_75_log1p', 'mape'] as const) expect(winner('2025', metric)).toEqual(['seasonal_shift_persistence']);
        expect(winner('2024', 'coverage_10_90')).toEqual(['global_median']);
        expect(winner('2025', 'coverage_10_90')).toEqual(['global_median', 'persistence']);
    });

    it('together: seasonal median catches half in 2025 (Session 1, question s1-eval-plot-1), and persistence beats it on 3 of the 5 error metrics', () => {
        expect(Math.round(value('2025', 'seasonal_median', 'coverage_10_90') * 100)).toBe(50);
        const errors = METRICS.filter(metric => metric.goal === 'lower');
        const better = errors.filter(metric => value('2025', 'seasonal_shift_persistence', metric.id) < value('2025', 'seasonal_median', metric.id));
        expect(better.map(metric => metric.id)).toEqual(['crps_log1p', 'winkler_score_25_75_log1p', 'mape']);
    });

    it('band stretch: widening seasonal median in 2025 first helps CRPS and Winkler, then hurts; coverage keeps rising', () => {
        const points = at('2025', 'seasonal_median');
        const at2 = (factor: number, metric: Parameters<typeof metricById>[0]) => scoreMetric(metricById(metric), stretchPoints(points, factor));
        for (const metric of ['crps_log1p', 'winkler_score_25_75_log1p'] as const) {
            expect(at2(2, metric)).toBeLessThan(at2(1, metric));
            expect(at2(3.5, metric)).toBeGreaterThan(at2(2, metric));
        }
        expect(at2(3, 'coverage_10_90')).toBeGreaterThan(at2(1, 'coverage_10_90'));
        expect(at2(3, 'mae')).toBe(at2(1, 'mae'));
    });

    it('the worked examples and the two-district comparison', () => {
        expect(Math.round((40 + 10 + 0) / 3)).toBe(17);
        expect(Math.round(Math.sqrt((100 * 3 + 2500) / 4))).toBe(26);
        const small: Quantiles = { quantile_low: 12, quantile_mid_low: 16, median: 20, quantile_mid_high: 25, quantile_high: 30 };
        const large: Quantiles = { quantile_low: 120, quantile_mid_low: 160, median: 200, quantile_mid_high: 250, quantile_high: 300 };
        const logSmall = crps(small, 30, Math.log1p);
        const logLarge = crps(large, 300, Math.log1p);
        expect(Math.abs(logSmall - logLarge) / logLarge).toBeLessThan(0.1);
        expect(crps(large, 300) / crps(small, 30)).toBeCloseTo(10, 0);
        expect(skillRatio(0.12, 0.15)).toBeCloseTo(0.2, 10);
    });

    it('the misses playground: about 13 and 13 at 15; MAE ×3.5 and RMSE ×6 at 200', () => {
        const scores = (big: number) => {
            const misses = [10, 15, 5, 20, 10, big];
            return [misses.reduce((sum, miss) => sum + miss, 0) / 6, Math.sqrt(misses.reduce((sum, miss) => sum + miss * miss, 0) / 6)];
        };
        const [mae15, rmse15] = scores(15);
        const [mae200, rmse200] = scores(200);
        expect([Math.round(mae15), Math.round(rmse15)]).toEqual([13, 13]);
        expect(mae200 / mae15).toBeCloseTo(3.5, 0);
        expect(rmse200 / rmse15).toBeCloseTo(6, 0);
    });
});
