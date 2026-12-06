import type { ChapBacktestScores, ChapMetricId } from '@learning-material/data';
import { i18n } from '@learning-material/deck/i18n';
import { badness, metricById, type MetricId } from './metrics';

/** A Chap score for display: cases with one decimal (MAE, RMSE, CRPS on cases), the rest as the metric guides show them. */
export const formatChapScore = (id: ChapMetricId, value: number | null | undefined) => {
    if (value == null || !Number.isFinite(value)) return '–';
    if (id === 'mae' || id === 'rmse' || id === 'crps') return i18n.t('{{value}} cases', { value: value.toFixed(1) });
    return metricById(id).format(value);
};

/** The backtest of one configured model, by its name in Chap (`mstl_arima:laos_weekly`). Throws when it is not saved. */
export const backtestOfModel = (backtests: ChapBacktestScores[], model: string) => {
    const found = backtests.find(item => item.model === model);
    if (!found) throw new Error(`No backtest of ${model} in this snapshot. It has: ${backtests.map(item => item.model).join(', ')}`);
    return found;
};

/** One score of one configured model. Throws when Chap gave none. */
export const chapScore = (backtests: ChapBacktestScores[], model: string, id: ChapMetricId) => {
    const value = backtestOfModel(backtests, model).metrics[id];
    if (value == null) throw new Error(`Chap gave no ${id} for ${model}`);
    return value;
};

/** How far from the best possible, so lower is better for every headline metric (coverage: how far short of 80%). */
const badnessOf = (id: ChapMetricId, value: number | null) =>
    value == null || !Number.isFinite(value) ? Infinity : id === 'crps' ? value : badness(metricById(id as MetricId), value);

/** Indices of the best scores on a metric (ties included). */
export const bestChapScores = (backtests: ChapBacktestScores[], id: ChapMetricId) => {
    const scored = backtests.map(item => badnessOf(id, item.metrics[id]));
    const best = Math.min(...scored);
    return Number.isFinite(best) ? scored.flatMap((value, index) => (value === best ? [index] : [])) : [];
};

/** The backtests ordered from best to worst on one metric. */
export const rankByChapScore = (backtests: ChapBacktestScores[], id: ChapMetricId) =>
    [...backtests].sort((a, b) => badnessOf(id, a.metrics[id]) - badnessOf(id, b.metrics[id]));

/** The configured model with the best score on a metric. */
export const bestModel = (backtests: ChapBacktestScores[], id: ChapMetricId) => rankByChapScore(backtests, id)[0].model;

const BASELINE_TEMPLATE = 'configurable_baseline_model:';
const numberOption = (options: Record<string, unknown>, key: string, fallback: number) =>
    typeof options[key] === 'number' ? (options[key] as number) : fallback;

/**
 * The configurations of `configurable_baseline_model` that share one middle line and differ only in band width:
 * no log bias, ordered by `spread_factor` (1, its default, is the plain baseline).
 */
export const bandWidthVariants = (backtests: ChapBacktestScores[]) =>
    backtests
        .filter(item => item.model.startsWith(BASELINE_TEMPLATE) && numberOption(item.options, 'log_bias', 0) === 0)
        .map(item => ({ backtest: item, spread: numberOption(item.options, 'spread_factor', 1) }))
        .sort((a, b) => a.spread - b.spread);

/** What a `log_bias` option does to the forecast: 0.3 makes it exp(0.3) ≈ 1.35 times as high, so +35%. */
export const logBiasShare = (logBias: number) => Math.exp(logBias) - 1;

/** The configured model's name split into its model template and configuration: `mstl_arima` and `laos_weekly`. */
export const splitModelName = (name: string) => {
    const at = name.indexOf(':');
    return at < 0 ? { template: name, configuration: null } : { template: name.slice(0, at), configuration: name.slice(at + 1) };
};
