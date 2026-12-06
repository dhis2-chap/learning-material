/**
 * Where two metrics, or two models, differ: the responses of Chap Core's /v1/educational endpoints and helpers on them.
 * A forecast's share of a metric is its part of the metric's total (its absolute error for MAE, its squared error for
 * RMSE, its CRPS for CRPS); the shares of one metric add up to 1.
 */

import { i18n, N_ } from '@learning-material/deck/i18n';

/** A forecast's quantiles over its samples: the 10–90% and 25–75% bands and the middle line (q50). */
export interface ForecastQuantiles {
    q10: number;
    q25: number;
    q50: number;
    q75: number;
    q90: number;
}

export interface MetricContrastEntry {
    orgUnit: string;
    period: string;
    horizonDistance: number;
    observed: number | null;
    valueA: number;
    valueB: number;
    shareA: number | null;
    shareB: number | null;
    shareDifference: number | null;
    forecast?: ForecastQuantiles | null;
    /** The backtest split the forecast was made at: the first period of its forecast window. */
    splitPeriod?: string;
}

export interface MetricContrast {
    metricA: string;
    metricB: string;
    nForecasts: number;
    entries: MetricContrastEntry[];
}

export interface ModelContrastEntry {
    orgUnit: string;
    period: string;
    horizonDistance: number;
    observed: number | null;
    valueA: number;
    otherValueA: number;
    valueB: number;
    otherValueB: number;
    gapA: number;
    gapB: number;
    shareA: number | null;
    shareB: number | null;
    shareDifference: number | null;
    forecast?: ForecastQuantiles | null;
    otherForecast?: ForecastQuantiles | null;
}

export interface ModelContrast {
    metricA: string;
    metricB: string;
    meanGapA: number;
    meanGapB: number;
    nForecasts: number;
    entries: ModelContrastEntry[];
}

/** Short names for the metric ids Chap Core uses. */
export const METRIC_NAMES: Record<string, string> = {
    mae: 'MAE',
    rmse: 'RMSE',
    mape: 'MAPE',
    crps: 'CRPS',
    crps_log1p: N_('CRPS (log)'),
    crps_norm: N_('CRPS (normalized)'),
    winkler_score_10_90: 'Winkler 10–90',
    winkler_score_25_75: 'Winkler 25–75',
    winkler_score_10_90_log1p: N_('Winkler 10–90 (log)'),
    winkler_score_25_75_log1p: N_('Winkler 25–75 (log)'),
};

/** The metric's short name, in the language shown (names with words in them are translated). */
export const metricName = (id: string) => (METRIC_NAMES[id] ? i18n.t(METRIC_NAMES[id]) : id);

/** The forecast a row is about, in words. */
export const forecastLabel = (entry: { orgUnit: string; period: string; horizonDistance: number }) =>
    i18n.t('{{orgUnit}} · {{period}} · {{horizon}} ahead', { orgUnit: entry.orgUnit, period: entry.period, horizon: entry.horizonDistance });

/** Each org unit's total share of both metrics, the one metric B weighs most relative to A first. */
export const sharesByOrgUnit = (entries: MetricContrastEntry[]) => {
    const totals = new Map<string, { orgUnit: string; shareA: number; shareB: number; forecasts: number }>();
    for (const entry of entries) {
        const total = totals.get(entry.orgUnit) ?? { orgUnit: entry.orgUnit, shareA: 0, shareB: 0, forecasts: 0 };
        total.shareA += entry.shareA ?? 0;
        total.shareB += entry.shareB ?? 0;
        total.forecasts += 1;
        totals.set(entry.orgUnit, total);
    }
    return [...totals.values()].sort((a, b) => b.shareB - b.shareA - (a.shareB - a.shareA));
};

/** The headline value of a metric, recomputed from its per-forecast values, to check against Chap's. */
export const headlineValue = (metricId: string, values: number[]) => {
    if (!values.length) return Number.NaN;
    if (metricId === 'rmse') return Math.sqrt(values.reduce((sum, value) => sum + value * value, 0) / values.length);
    return values.reduce((sum, value) => sum + value, 0) / values.length;
};

/** Whether Chap computes a metric on log(1 + cases) rather than on cases. */
export const isLogMetric = (id: string) => id.endsWith('_log1p');

const LOG_TICKS = [0, 1, 3, 10, 30, 100, 300, 1000, 3000, 10000, 30000, 100000, 300000, 1000000];

/** Round axis ticks from 0 to at least `max`: about four even steps in cases, or "times 3" steps on the log scale. */
export const axisTicks = (max: number, log: boolean) => {
    if (log) {
        const top = LOG_TICKS.findIndex(tick => tick >= max);
        const ticks = LOG_TICKS.slice(0, top === -1 ? LOG_TICKS.length : top + 1);
        return ticks.length > 7 ? ticks.filter((_, index) => index === 0 || (ticks.length - 1 - index) % 2 === 0) : ticks;
    }
    const raw = max / 4 || 1;
    const power = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map(f => f * power).find(candidate => candidate >= raw)!;
    return Array.from({ length: Math.ceil(max / step) + 1 }, (_, index) => index * step);
};

/** A forecast with its own value of each metric, from which a MetricContrast for any two of them is made. */
export interface ForecastScores {
    orgUnit: string;
    period: string;
    splitPeriod: string;
    horizonDistance: number;
    observed: number;
    forecast: ForecastQuantiles;
    /** Each metric's value for this forecast, by metric id (for RMSE, the absolute error before squaring). */
    values: Record<string, number>;
}

/** Metrics aggregated as the root of the mean square: their part of the total is the square of the value. */
const SQUARED_METRICS = new Set(['rmse']);

/**
 * What /v1/educational/metric-contrast returns, made from saved per-forecast values: each forecast's share of each
 * metric's total, sorted with the largest difference in share first (chap_core/assessment/metric_contrast.py).
 */
export const contrastFromScores = (forecasts: ForecastScores[], metricA: string, metricB: string): MetricContrast => {
    const termOf = (metric: string, forecast: ForecastScores) => {
        const value = forecast.values[metric];
        return SQUARED_METRICS.has(metric) ? value ** 2 : value;
    };
    const total = (metric: string) => forecasts.reduce((sum, forecast) => sum + Math.abs(termOf(metric, forecast)), 0);
    const totalA = total(metricA);
    const totalB = total(metricB);
    const entries = forecasts.map(forecast => {
        const shareA = totalA ? termOf(metricA, forecast) / totalA : null;
        const shareB = totalB ? termOf(metricB, forecast) / totalB : null;
        return {
            orgUnit: forecast.orgUnit,
            period: forecast.period,
            splitPeriod: forecast.splitPeriod,
            horizonDistance: forecast.horizonDistance,
            observed: forecast.observed,
            valueA: forecast.values[metricA],
            valueB: forecast.values[metricB],
            shareA,
            shareB,
            shareDifference: shareA === null || shareB === null ? null : shareB - shareA,
            forecast: forecast.forecast,
        };
    });
    entries.sort((a, b) => Math.abs(b.shareDifference ?? 0) - Math.abs(a.shareDifference ?? 0));
    return { metricA, metricB, nForecasts: entries.length, entries };
};

export type ContrastGroupBy = 'orgUnit' | 'period' | 'split';

/** The period n steps after (or before, for negative n) a monthly period, YYYYMM or YYYY-MM. Other periods are kept. */
export const shiftPeriod = (period: string, n: number) => {
    const match = /^(\d{4})(-?)(\d{2})$/.exec(period);
    if (!match) return period;
    const months = Number(match[1]) * 12 + Number(match[3]) - 1 + n;
    return `${Math.floor(months / 12)}${match[2]}${String((months % 12) + 1).padStart(2, '0')}`;
};

/** The first period of the forecast window a forecast belongs to: one org unit, one split of the backtest. */
export const windowStart = (entry: { period: string; horizonDistance: number }) => shiftPeriod(entry.period, 1 - entry.horizonDistance);

const groupKey = (entry: MetricContrastEntry, by: ContrastGroupBy) =>
    by === 'split' ? `${entry.orgUnit} ${entry.splitPeriod ?? windowStart(entry)}` : entry[by];

/** A group of forecasts (one org unit, one period, or one forecast window) with its total share of each metric. */
export interface ContrastGroup {
    key: string;
    shareA: number;
    shareB: number;
    shareDifference: number;
    entries: MetricContrastEntry[];
}

/** The forecasts grouped by org unit, period or forecast window, the group whose shares differ most first. */
export const groupContrast = (entries: MetricContrastEntry[], by: ContrastGroupBy): ContrastGroup[] => {
    const groups = new Map<string, ContrastGroup>();
    for (const entry of entries) {
        if (entry.shareA === null || entry.shareB === null) continue;
        const key = groupKey(entry, by);
        const group = groups.get(key) ?? { key, shareA: 0, shareB: 0, shareDifference: 0, entries: [] };
        group.shareA += entry.shareA;
        group.shareB += entry.shareB;
        group.entries.push(entry);
        groups.set(key, group);
    }
    return [...groups.values()]
        .map(group => ({ ...group, shareDifference: group.shareB - group.shareA }))
        .sort((a, b) => Math.abs(b.shareDifference) - Math.abs(a.shareDifference));
};

// ---------------------------------------------------------------------------------------------------------------
// Predicting each forecast's metric terms from three numbers: the 10%, 50% and 90% values of the forecast, assuming
// a shape for it. Used to show that the forecast's size, spread and miss explain how differently two metrics weigh it.

const Z90 = 1.2815515655446004;

/** The error function, Abramowitz and Stegun 7.1.26 (absolute error below 1.5e-7). */
const erf = (x: number) => {
    const t = 1 / (1 + 0.3275911 * Math.abs(x));
    const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return x >= 0 ? y : -y;
};
export const normalCdf = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));
export const normalPdf = (z: number) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);

/** CRPS of a normal forecast with mean m and standard deviation s, at the real value y. */
export const crpsNormal = (m: number, s: number, y: number) => {
    const z = (y - m) / s;
    return s * (z * (2 * normalCdf(z) - 1) + 2 * normalPdf(z) - 1 / Math.sqrt(Math.PI));
};

/** CRPS of a log-normal forecast (log of it normal with mean m and standard deviation s), at a real value y > 0. */
export const crpsLogNormal = (m: number, s: number, y: number) => {
    const z = (Math.log(y) - m) / s;
    return y * (2 * normalCdf(z) - 1) - 2 * Math.exp(m + (s * s) / 2) * (normalCdf(z - s) + normalCdf(s / Math.SQRT2) - 1);
};

export type ForecastShape = 'log-normal' | 'normal';

/** The metrics whose per-forecast term can be predicted from the three numbers. */
export const PREDICTABLE_METRICS = ['mae', 'rmse', 'mape', 'crps', 'crps_norm', 'crps_log1p'] as const;

/**
 * A forecast's predicted term for a metric (the part it adds to the metric's total): from its 10%, 50% and 90% values
 * and the real value, with the forecast taken as normal on log(1 + cases) ('log-normal') or normal in cases.
 * Null for metrics with no formula here, or when the term is undefined (MAPE with 0 cases).
 */
export const predictedTerm = (metricId: string, forecast: ForecastQuantiles, observed: number, shape: ForecastShape): number | null => {
    const miss = Math.abs(forecast.q50 - observed);
    const logM = Math.log1p(Math.max(forecast.q50, 0));
    const logS = Math.max((Math.log1p(Math.max(forecast.q90, 0)) - Math.log1p(Math.max(forecast.q10, 0))) / (2 * Z90), 1e-3);
    const caseS = Math.max((forecast.q90 - forecast.q10) / (2 * Z90), 1e-3);
    switch (metricId) {
        case 'mae':
            return miss;
        case 'rmse':
            return miss * miss;
        case 'mape':
            return observed === 0 ? null : miss / observed;
        case 'crps':
        case 'crps_norm':
            return shape === 'log-normal' ? crpsLogNormal(logM, logS, observed + 1) : crpsNormal(forecast.q50, caseS, observed);
        case 'crps_log1p':
            return shape === 'log-normal'
                ? crpsNormal(logM, logS, Math.log1p(observed))
                : crpsNormal(Math.log1p(Math.max(forecast.q50, 0)), logS, Math.log1p(observed));
        default:
            return null;
    }
};

export interface SharePrediction {
    entry: MetricContrastEntry;
    /** log(share_b / share_a) from Chap. */
    actual: number;
    /** The same, from the predicted terms. */
    predicted: number;
}

/**
 * Each forecast's log share ratio, log(share_b / share_a), from Chap and as predicted from the three numbers. Shares
 * of the predicted terms are taken over the same forecasts, so nothing is fitted. Forecasts with a zero share in
 * either metric are left out (their ratio is undefined).
 */
export const predictShareRatios = (contrast: MetricContrast, shape: ForecastShape) => {
    const rows = contrast.entries.flatMap(entry => {
        if (!entry.forecast || entry.observed === null || !entry.shareA || !entry.shareB) return [];
        const termA = predictedTerm(contrast.metricA, entry.forecast, entry.observed, shape);
        const termB = predictedTerm(contrast.metricB, entry.forecast, entry.observed, shape);
        if (termA === null || termB === null || !(termA > 0) || !(termB > 0)) return [];
        return [{ entry, termA, termB }];
    });
    const totalA = rows.reduce((sum, row) => sum + row.termA, 0);
    const totalB = rows.reduce((sum, row) => sum + row.termB, 0);
    const shareTotalA = rows.reduce((sum, row) => sum + row.entry.shareA!, 0);
    const shareTotalB = rows.reduce((sum, row) => sum + row.entry.shareB!, 0);
    const points: SharePrediction[] = rows.map(row => ({
        entry: row.entry,
        actual: Math.log(row.entry.shareB! / shareTotalB / (row.entry.shareA! / shareTotalA)),
        predicted: Math.log(row.termB / totalB / (row.termA / totalA)),
    }));
    const mean = points.reduce((sum, point) => sum + point.actual, 0) / Math.max(points.length, 1);
    const residual = points.reduce((sum, point) => sum + (point.actual - point.predicted) ** 2, 0);
    const total = points.reduce((sum, point) => sum + (point.actual - mean) ** 2, 0);
    return { points, r2: total > 0 ? 1 - residual / total : Number.NaN, left: contrast.entries.length - points.length };
};

// ---------------------------------------------------------------------------------------------------------------
// Which properties of a forecast make one metric weigh it more than the other: a linear regression of the log share
// ratio on the forecast's size, miss and spread.

export interface ContrastFactor {
    id: string;
    /** What the factor is, in plain words (marked for translation: show it with `i18n.t(name)`). */
    name: string;
    value: (forecast: ForecastQuantiles, observed: number, horizon: number) => number;
}

const log1pPos = (value: number) => Math.log1p(Math.max(value, 0));

export const CONTRAST_FACTORS: ContrastFactor[] = [
    { id: 'observed', name: N_('Real cases'), value: (_, y) => log1pPos(y) },
    { id: 'miss', name: N_('Size of the miss'), value: (f, y) => Math.log1p(Math.abs(f.q50 - y)) },
    { id: 'over', name: N_('Middle line above the real value'), value: (f, y) => log1pPos(f.q50) - log1pPos(y) },
    { id: 'band-log', name: N_('Band width, log scale'), value: f => log1pPos(f.q90) - log1pPos(f.q10) },
    { id: 'band-cases', name: N_('Band width, cases'), value: f => log1pPos(f.q90 - f.q10) },
    { id: 'inside', name: N_('Real value inside the 10–90% band'), value: (f, y) => (y >= f.q10 && y <= f.q90 ? 1 : 0) },
    { id: 'horizon', name: N_('Periods ahead'), value: (_, __, h) => h },
];

/** Solves A x = b for a small symmetric positive definite A, by Gaussian elimination with partial pivoting. */
const solve = (a: number[][], b: number[]) => {
    const n = b.length;
    const m = a.map((row, i) => [...row, b[i]]);
    for (let col = 0; col < n; col++) {
        let pivot = col;
        for (let row = col + 1; row < n; row++) if (Math.abs(m[row][col]) > Math.abs(m[pivot][col])) pivot = row;
        [m[col], m[pivot]] = [m[pivot], m[col]];
        for (let row = col + 1; row < n; row++) {
            const factor = m[row][col] / m[col][col];
            for (let k = col; k <= n; k++) m[row][k] -= factor * m[col][k];
        }
    }
    const x = new Array<number>(n).fill(0);
    for (let row = n - 1; row >= 0; row--) {
        let sum = m[row][n];
        for (let k = row + 1; k < n; k++) sum -= m[row][k] * x[k];
        x[row] = sum / m[row][row];
    }
    return x;
};

export interface FactorEffect {
    factor: ContrastFactor;
    /** Change in log(share_b / share_a) for one standard deviation more of the factor; positive: metric B weighs it more. */
    effect: number;
}

/**
 * A ridge regression (small penalty, standardized factors) of log(share_b / share_a) on the factors, over the forecasts
 * where both shares are above 0. Factors that do not vary are left out. Null with fewer than 20 forecasts.
 */
export const explainContrast = (contrast: MetricContrast, factors = CONTRAST_FACTORS, penalty = 1e-3) => {
    const rows = contrast.entries.filter(entry => entry.forecast && entry.observed !== null && entry.shareA && entry.shareB);
    if (rows.length < 20) return null;
    const y = rows.map(entry => Math.log(entry.shareB! / entry.shareA!));
    const columns = factors.map(factor => rows.map(entry => factor.value(entry.forecast!, entry.observed!, entry.horizonDistance)));
    const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
    const sd = (values: number[], m: number) => Math.sqrt(values.reduce((sum, value) => sum + (value - m) ** 2, 0) / values.length);
    const used = factors.map((factor, index) => ({ factor, values: columns[index] }))
        .map(item => ({ ...item, mean: mean(item.values) }))
        .map(item => ({ ...item, sd: sd(item.values, item.mean) }))
        .filter(item => item.sd > 1e-9);
    const z = used.map(item => item.values.map(value => (value - item.mean) / item.sd));
    const yMean = mean(y);
    const yc = y.map(value => value - yMean);
    const n = rows.length;
    const xtx = z.map((a, i) => z.map((b, j) => a.reduce((sum, value, k) => sum + value * b[k], 0) + (i === j ? penalty * n : 0)));
    const xty = z.map(a => a.reduce((sum, value, k) => sum + value * yc[k], 0));
    const beta = solve(xtx, xty);
    const fitted = yc.map((_, k) => z.reduce((sum, column, i) => sum + beta[i] * column[k], 0));
    const sse = yc.reduce((sum, value, k) => sum + (value - fitted[k]) ** 2, 0);
    const sst = yc.reduce((sum, value) => sum + value * value, 0);
    const effects: FactorEffect[] = used.map((item, i) => ({ factor: item.factor, effect: beta[i] })).sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));
    return { effects, r2: sst > 0 ? 1 - sse / sst : Number.NaN, n, spread: Math.sqrt(sst / n) };
};
