import { describe, expect, it } from 'vitest';
import type { ChapBacktestScores, ChapMetricId } from '@learning-material/data';
import { bandWidthVariants, bestChapScores, bestModel, chapScore, formatChapScore, logBiasShare, rankByChapScore, splitModelName } from '../chapScores';

const backtest = (id: number, model: string, options: Record<string, unknown>, metrics: Partial<Record<ChapMetricId, number>>): ChapBacktestScores => ({
    id,
    model,
    options,
    specificationId: 4,
    dataset: 'Weekly',
    periodType: 'week',
    orgUnits: 18,
    splits: 12,
    periods: 12,
    metrics: { crps_log1p: null, winkler_score_25_75_log1p: null, mae: null, rmse: null, mape: null, coverage_10_90: null, crps: null, ...metrics },
});

const BACKTESTS = [
    backtest(1, 'mstl_arima:laos_weekly', { n_samples: 100 }, { crps_log1p: 0.32, mae: 9.4, rmse: 23.1, coverage_10_90: 0.71 }),
    backtest(2, 'configurable_baseline_model:wide', { spread_factor: 2 }, { crps_log1p: 0.44, mae: 14.3, rmse: 43.2, coverage_10_90: 0.86 }),
    backtest(3, 'configurable_baseline_model:baseline', { spread_factor: 1, log_bias: 0 }, { crps_log1p: 0.43, mae: 14.3, coverage_10_90: 0.63 }),
    backtest(4, 'configurable_baseline_model:point', { spread_factor: 0 }, { crps_log1p: 0.58, mae: 14.3, coverage_10_90: 0.05 }),
    backtest(5, 'configurable_baseline_model:biased_over', { log_bias: 0.3 }, { crps_log1p: 0.49, mae: 19.7, coverage_10_90: 0.52 }),
    backtest(6, 'mstl_multistep_model:lao_weekly_ocs', {}, { crps_log1p: 0.33, mae: 9.6, rmse: 22.8, coverage_10_90: 0.78 }),
];

describe('Chap scores', () => {
    it('formats cases with one decimal and the other metrics as the guides do', () => {
        expect(formatChapScore('mae', 9.43)).toBe('9.4 cases');
        expect(formatChapScore('crps', 14.29)).toBe('14.3 cases');
        expect(formatChapScore('crps_log1p', 0.3179)).toBe('0.32');
        expect(formatChapScore('mape', 66.19)).toBe('66%');
        expect(formatChapScore('coverage_10_90', 0.775)).toBe('78%');
        expect(formatChapScore('rmse', null)).toBe('–');
    });

    it('finds the best: lowest error, or for coverage the closest to 80%, ties included', () => {
        expect(bestModel(BACKTESTS, 'crps_log1p')).toBe('mstl_arima:laos_weekly');
        expect(bestModel(BACKTESTS, 'rmse')).toBe('mstl_multistep_model:lao_weekly_ocs');
        expect(bestModel(BACKTESTS, 'coverage_10_90')).toBe('configurable_baseline_model:wide');
        expect(bestChapScores(BACKTESTS, 'mae')).toEqual([0]);
        expect(bestChapScores([BACKTESTS[1], BACKTESTS[2]], 'mae')).toEqual([0, 1]);
        expect(rankByChapScore(BACKTESTS, 'rmse').map(item => item.id)).toEqual([6, 1, 2, 3, 4, 5]);
    });

    it('fails loudly on a configured model that is not in the snapshot', () => {
        expect(chapScore(BACKTESTS, 'mstl_arima:laos_weekly', 'mae')).toBe(9.4);
        expect(() => chapScore(BACKTESTS, 'naive:none', 'mae')).toThrow(/No backtest of naive:none/);
        expect(() => chapScore(BACKTESTS, 'configurable_baseline_model:point', 'rmse')).toThrow(/no rmse/);
    });

    it('keeps the unbiased baseline configurations, from no band to the widest', () => {
        expect(bandWidthVariants(BACKTESTS).map(({ backtest, spread }) => [backtest.id, spread])).toEqual([[4, 0], [3, 1], [2, 2]]);
    });

    it('turns a log bias into a share too high or too low', () => {
        expect(Math.round(logBiasShare(0.3) * 100)).toBe(35);
        expect(Math.round(logBiasShare(-0.3) * 100)).toBe(-26);
    });

    it('splits a configured model name into template and configuration', () => {
        expect(splitModelName('mstl_arima:laos_weekly')).toEqual({ template: 'mstl_arima', configuration: 'laos_weekly' });
        expect(splitModelName('naive')).toEqual({ template: 'naive', configuration: null });
    });
});
