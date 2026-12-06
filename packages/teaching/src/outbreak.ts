import { monthOf, type MonthlyCases } from '@learning-material/data';
import { BACKTEST_HORIZON, backtest, type BacktestPoint } from './backtest';
import { QUANTILE_LEVELS, type Forecaster, type Quantiles } from './baselines';
import type { QuantileKey } from '@chap-blocks/ui';
import type { OutbreakMetricsTableProps } from '@chap-blocks/ui/tables';
import { N_ } from '@learning-material/deck/i18n';

/**
 * Outbreak metrics as chap-core computes them (`chap_core/assessment/outbreak_metrics/scoring.py`), for one level of
 * an alert policy and one location. The threshold is chap-core's "seasonal" strategy: the mean plus k standard
 * deviations of the same month in earlier years (`thresholds/seasonal.py`), computed for each split from the data
 * before it. A month is an outbreak when the real cases are above the threshold, and it is alerted when at least a
 * share `exceedance` of the forecast lies above it.
 *
 * chap-core counts the share of its 100 samples above the threshold. The deck keeps five quantiles, so a share of
 * 25%, 50% or 75% is read off the 75%, 50% or 25% quantile: the forecast puts at least that share above the threshold
 * when that quantile is above it.
 */

export const STD_MULTIPLIER = 2;

/** Sample standard deviation (n − 1), as pandas' `std`. */
const std = (values: number[]) => {
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
    return Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1));
};

/** Mean + k std of the same month in `history`. Undefined with fewer than two such months, as pandas gives NaN. */
export const seasonalThreshold = (history: MonthlyCases[], period: string, k = STD_MULTIPLIER): number | undefined => {
    const sameMonth = history.filter(point => monthOf(point.period) === monthOf(period)).map(point => point.value);
    if (sameMonth.length < 2) return undefined;
    return sameMonth.reduce((sum, value) => sum + value, 0) / sameMonth.length + k * std(sameMonth);
};

/** How far one forecast on the outbreak slide looks ahead. */
export const OUTBREAK_HORIZON = 6;

/**
 * Months that can be the last month seen for one forecast `horizon` months ahead: at least two earlier years, so
 * every forecast month has a threshold, and `horizon` real months after it to score against.
 */
export const forecastOrigins = (cases: MonthlyCases[], horizon = OUTBREAK_HORIZON) =>
    cases.slice(24, Math.max(24, cases.length - horizon)).map(point => point.period);

/** One forecast from `lastSeen`, `horizon` months ahead, each month judged as an outbreak and an alert. */
export const outbreakForecast = (
    cases: MonthlyCases[], forecast: Forecaster, lastSeen: string, exceedance: Exceedance = 0.5, horizon = OUTBREAK_HORIZON,
): OutbreakCell[] => {
    const index = cases.findIndex(point => point.period === lastSeen);
    if (index < 0 || index + 1 >= cases.length) return [];
    return outbreakCells(cases, forecast, [cases[index + 1].period], exceedance, horizon);
};

export const EXCEEDANCES = [0.25, 0.5, 0.75] as const;
export type Exceedance = (typeof EXCEEDANCES)[number];

/** The quantile that has the share `exceedance` of the forecast above it. */
const quantileAbove = (exceedance: Exceedance): QuantileKey =>
    (Object.entries(QUANTILE_LEVELS) as [QuantileKey, number][]).find(([, level]) => Math.abs(level - (1 - exceedance)) < 1e-9)![0];

export const isAlert = (forecast: Quantiles, threshold: number, exceedance: Exceedance) => forecast[quantileAbove(exceedance)] > threshold;

export interface OutbreakCell extends BacktestPoint {
    threshold: number;
    outbreak: boolean;
    alert: boolean;
}

/** Each split's forecasts, judged against thresholds from the data before that split. */
export const outbreakCells = (
    cases: MonthlyCases[], forecast: Forecaster, splits: string[], exceedance: Exceedance, horizon = BACKTEST_HORIZON,
): OutbreakCell[] =>
    splits.flatMap((split) => {
        const history = cases.filter(point => point.period < split);
        return backtest(cases, forecast, [split], horizon).flatMap((point) => {
            const threshold = seasonalThreshold(history, point.period);
            if (threshold === undefined) return [];
            return [{ ...point, threshold, outbreak: point.observed > threshold, alert: isAlert(point.forecast, threshold, exceedance) }];
        });
    });

export interface Confusion {
    /** Outbreaks that were alerted. */
    tp: number;
    /** Alerts without an outbreak. */
    fp: number;
    /** Outbreaks that were missed. */
    fn: number;
    /** Quiet months without an alert. */
    tn: number;
}

export const confusion = (cells: OutbreakCell[]): Confusion => ({
    tp: cells.filter(cell => cell.outbreak && cell.alert).length,
    fp: cells.filter(cell => !cell.outbreak && cell.alert).length,
    fn: cells.filter(cell => cell.outbreak && !cell.alert).length,
    tn: cells.filter(cell => !cell.outbreak && !cell.alert).length,
});

/** chap-core returns None where a metric is undefined, e.g. sensitivity without outbreaks. */
const ratio = (top: number, bottom: number) => (bottom === 0 ? undefined : top / bottom);

/** The four the modeling app shows first (`HEADLINE_METRIC_IDS`), as in `outbreak_metrics/binary.py`. */
export const outbreakMetrics = ({ tp, fp, fn, tn }: Confusion) => ({
    sensitivity: ratio(tp, tp + fn),
    ppv: ratio(tp, tp + fp),
    specificity: ratio(tn, tn + fp),
    f1: ratio(2 * tp, 2 * tp + fp + fn),
});

/** The one level of the demo's alert policy. English, as a key; translate it where it is shown. */
export const LEVEL = N_('Alert');

type MetricInfo = OutbreakMetricsTableProps['metrics'][number];
const binary = (id: string, displayName: string, description: string): MetricInfo => ({ id, displayName, description, kind: 'binary' as MetricInfo['kind'] });

/**
 * The four the modeling app shows first, with chap-core's names and descriptions (`outbreak_metrics/binary.py`).
 * Marked for translation; translate them where they are shown.
 */
export const OUTBREAK_METRIC_CATALOG: MetricInfo[] = [
    binary('sensitivity', N_('Sensitivity'), N_('Share of outbreaks that were alerted: TP / (TP + FN).')),
    binary('ppv', N_('PPV'), N_('Positive predictive value: share of alerts that were outbreaks, TP / (TP + FP).')),
    binary('specificity', N_('Specificity'), N_('Share of non-outbreaks that were not alerted: TN / (TN + FP).')),
    binary('f1', N_('F1'), N_('Harmonic mean of sensitivity and PPV: 2TP / (2TP + FP + FN).')),
];

/** One row of Chap's outbreak-metrics response, for a one-level policy over every horizon. */
export const outbreakMetricsRow = (counts: Confusion): OutbreakMetricsTableProps['row'] => ({
    horizonDistance: null,
    nCells: counts.tp + counts.fp + counts.fn + counts.tn,
    levels: [{ level: LEVEL, metrics: Object.fromEntries(Object.entries(outbreakMetrics(counts)).map(([id, value]) => [id, value ?? null])) }],
    categorical: {},
});
