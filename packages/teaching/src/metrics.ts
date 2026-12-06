import { QUANTILE_LEVELS, type Quantiles } from './baselines';
import type { BacktestPoint } from './backtest';
import { i18n, N_ } from '@learning-material/deck/i18n';

/**
 * Chap's headline evaluation metrics (`HEADLINE_METRIC_IDS` in the modeling app), computed as chap-core does in
 * `chap_core/assessment/metrics`:
 *
 * - MAE, RMSE and MAPE score the median of the forecast. RMSE squares the misses before averaging; MAPE skips months
 *   where the real value was 0.
 * - Coverage 10-90 is 1 when the real value lies inside the 10th–90th percentile band, else 0, averaged.
 * - Winkler 25-75 (log1p) is the width of the 25th–75th band plus 2/α = 4 times the distance outside it, on log(1 + x).
 * - CRPS (log1p) scores the whole forecast distribution on log(1 + x).
 *
 * chap-core reads the percentiles from 100 samples; here the forecasts are the five quantiles the charts draw, so all
 * metrics but CRPS come out the same. CRPS needs the whole distribution: it is integrated over a quantile function
 * drawn through the five quantiles (see `quantileFunction`), which is close to, not exactly, chap-core's value.
 */

export type MetricId = 'crps_log1p' | 'winkler_score_25_75_log1p' | 'mae' | 'rmse' | 'mape' | 'coverage_10_90';

const log1p = Math.log1p;
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

const LEVELS = Object.entries(QUANTILE_LEVELS)
    .map(([key, level]) => ({ key: key as keyof Quantiles, level }))
    .sort((a, b) => a.level - b.level);

/**
 * The forecast's value at any level τ in [0, 1]: straight lines between the five quantiles, continued past the 10th
 * and 90th percentile with the slope of the nearest segment, and never below zero cases.
 */
export const quantileFunction = (forecast: Quantiles) => {
    const points = LEVELS.map(({ key, level }) => ({ level, value: forecast[key] }));
    return (tau: number) => {
        let segment = points.findIndex((point, index) => index > 0 && tau <= point.level);
        if (segment === -1) segment = points.length - 1;
        const a = points[segment - 1];
        const b = points[segment];
        const slope = b.level === a.level ? 0 : (b.value - a.value) / (b.level - a.level);
        return Math.max(0, a.value + slope * (tau - a.level));
    };
};

/** Pinball (quantile) loss of value q for level τ when y happened. */
const pinball = (q: number, y: number, tau: number) => (y >= q ? tau * (y - q) : (1 - tau) * (q - y));

/** CRPS = 2 ∫ pinball dτ over the forecast's quantile function; `transform` is applied to forecast and observation. */
export const crps = (forecast: Quantiles, observed: number, transform: (value: number) => number = value => value) => {
    const q = quantileFunction(forecast);
    const steps = 400;
    let sum = 0;
    for (let i = 0; i < steps; i += 1) {
        const tau = (i + 0.5) / steps;
        sum += pinball(transform(q(tau)), transform(observed), tau);
    }
    return (2 * sum) / steps;
};

/** Sample CRPS as chap-core computes it: E|X − y| − ½ E|X − X′|. Used by the tests to check `crps`. */
export const sampleCrps = (samples: number[], observed: number) => {
    const n = samples.length;
    const sorted = [...samples].sort((a, b) => a - b);
    const spread = sorted.reduce((sum, value, index) => sum + (2 * (index + 1) - n - 1) * value, 0) / (n * n);
    return mean(samples.map(value => Math.abs(value - observed))) - spread;
};

/** Winkler (interval) score for the band [low, high] at central level 1 − α. */
export const winkler = (low: number, high: number, observed: number, alpha: number) => {
    const width = high - low;
    if (observed < low) return width + (2 / alpha) * (low - observed);
    if (observed > high) return width + (2 / alpha) * (observed - high);
    return width;
};

/** The two parts of a Winkler score, for drawing them. */
export const winklerParts = (low: number, high: number, observed: number, alpha: number) => {
    const width = high - low;
    return { width, penalty: winkler(low, high, observed, alpha) - width };
};

const WINKLER_ALPHA = 0.5;
export const winkler2575 = (forecast: Quantiles, observed: number, transform: (value: number) => number = value => value) =>
    winkler(transform(forecast.quantile_mid_low), transform(forecast.quantile_mid_high), transform(observed), WINKLER_ALPHA);

export const absoluteError = (forecast: Quantiles, observed: number) => Math.abs(forecast.median - observed);

/** Percentage error of the median; undefined (NaN) for a month with 0 cases, which MAPE then leaves out. */
export const percentError = (forecast: Quantiles, observed: number) =>
    observed === 0 ? Number.NaN : (Math.abs(observed - forecast.median) / Math.abs(observed)) * 100;

export const inside1090 = (forecast: Quantiles, observed: number) =>
    observed >= forecast.quantile_low && observed <= forecast.quantile_high ? 1 : 0;

export interface Metric {
    id: MetricId;
    /** As the modeling app shows it. */
    name: string;
    /** In plain words, for a heading. */
    plain: string;
    /** The question it answers. */
    question: string;
    /** `lower`: smaller is better. `target`: at least `target` is the aim (coverage). */
    goal: 'lower' | 'target';
    target?: number;
    /** What one forecast month contributes. NaN means the month is left out. */
    point: (forecast: Quantiles, observed: number) => number;
    /** How the monthly values become one score. */
    aggregate: (values: number[]) => number;
    /** The score for display, with its unit. */
    format: (value: number) => string;
    /** The same score on cases instead of log(1 + cases), for the two log metrics. */
    onCases?: (forecast: Quantiles, observed: number) => number;
}

const round = (value: number, digits = 0) => (Number.isFinite(value) ? value.toFixed(digits) : '–');
const percent = (share: number) => `${Math.round(share * 100)}%`;

export const METRICS: Metric[] = [
    {
        id: 'crps_log1p',
        name: 'CRPS (log1p)',
        plain: N_('Score of the whole forecast'),
        question: N_('How good was the whole forecast: all the predicted values, not only the middle line?'),
        goal: 'lower',
        point: (forecast, observed) => crps(forecast, observed, log1p),
        aggregate: mean,
        format: value => round(value, 2),
        onCases: (forecast, observed) => crps(forecast, observed),
    },
    {
        id: 'winkler_score_25_75_log1p',
        name: 'Winkler 25-75 (log1p)',
        plain: N_('Middle band: tight and right'),
        question: N_('Was the middle band narrow, and did the real value land inside it?'),
        goal: 'lower',
        point: (forecast, observed) => winkler2575(forecast, observed, log1p),
        aggregate: mean,
        format: value => round(value, 2),
        onCases: (forecast, observed) => winkler2575(forecast, observed),
    },
    {
        id: 'mae',
        name: 'MAE',
        plain: N_('Cases off, on average'),
        question: N_('How many cases was the middle line off, on average?'),
        goal: 'lower',
        point: absoluteError,
        aggregate: mean,
        format: value => i18n.t('{{value}} cases', { value: round(value) }),
    },
    {
        id: 'rmse',
        name: 'RMSE',
        plain: N_('Cases off, big misses counted more'),
        question: N_('How far off was the middle line, when big misses count extra?'),
        goal: 'lower',
        point: absoluteError,
        aggregate: values => Math.sqrt(mean(values.map(value => value * value))),
        format: value => i18n.t('{{value}} cases', { value: round(value) }),
    },
    {
        id: 'mape',
        name: 'MAPE',
        plain: N_('Percent off, on average'),
        question: N_('How far off was the middle line, as a share of what really happened?'),
        goal: 'lower',
        point: percentError,
        aggregate: mean,
        format: value => `${round(value)}%`,
    },
    {
        id: 'coverage_10_90',
        name: 'Coverage 10-90',
        plain: N_('Inside the light band'),
        question: N_('How often did the real value land inside the light band (10–90%)?'),
        goal: 'target',
        target: 0.8,
        point: inside1090,
        aggregate: mean,
        format: percent,
    },
];

export const metricById = (id: MetricId) => METRICS.find(metric => metric.id === id)!;

/** One score over a backtest, leaving out months the metric cannot score (MAPE with 0 cases). */
export const scoreMetric = (metric: Metric, points: BacktestPoint[]) => {
    const values = points.map(point => metric.point(point.forecast, point.observed)).filter(Number.isFinite);
    return values.length ? metric.aggregate(values) : Number.NaN;
};

/** How far a score is from the best possible: the score itself, or for coverage how far short of the target. */
export const badness = (metric: Metric, value: number) =>
    metric.goal === 'target' ? Math.max(0, (metric.target ?? 0) - value) : value;

/** Indices of the best scores (ties included). */
export const bestOf = (metric: Metric, values: number[]) => {
    const scored = values.map(value => (Number.isFinite(value) ? badness(metric, value) : Infinity));
    const best = Math.min(...scored);
    return scored.flatMap((value, index) => (value === best ? [index] : []));
};

/**
 * Chap's skill ratio for an error score: 1 − score / reference. 0.2 means 20% better than the reference,
 * −0.5 means 50% worse. Undefined when the reference scored 0.
 */
export const skillRatio = (score: number, reference: number) => (reference === 0 ? Number.NaN : 1 - score / reference);

/** The forecast with its band made `factor` times as wide around the same middle line (never below 0 cases). */
export const stretchBand = (forecast: Quantiles, factor: number): Quantiles =>
    Object.fromEntries(
        Object.entries(forecast).map(([key, value]) => [key, Math.max(0, forecast.median + factor * (value - forecast.median))]),
    ) as Quantiles;

export const stretchPoints = (points: BacktestPoint[], factor: number): BacktestPoint[] =>
    points.map(point => ({ ...point, forecast: stretchBand(point.forecast, factor) }));

/** The made-up forecast for one month that the "try it" slides score. */
export const EXAMPLE_FORECAST: Quantiles = {
    quantile_low: 80,
    quantile_mid_low: 100,
    median: 120,
    quantile_mid_high: 145,
    quantile_high: 175,
};
