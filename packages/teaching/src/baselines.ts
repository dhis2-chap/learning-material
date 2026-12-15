import type { QuantileKey } from '@chap-blocks/ui';
import { monthOf, type MonthlyCases } from '@learning-material/data';
import { N_ } from '@learning-material/deck/i18n';

/**
 * TypeScript versions of the four baseline models in chap-core (`chap_core/models/builtin/*`), for one location and
 * monthly data. Like chap-core, each forecast is made from N_SAMPLES samples that are all observed values (see
 * `evenSamples`); the charts then read the five quantiles off those samples.
 */

export type Quantiles = Record<QuantileKey, number>;

export const QUANTILE_LEVELS: Record<QuantileKey, number> = {
    quantile_low: 0.1,
    quantile_mid_low: 0.25,
    median: 0.5,
    quantile_mid_high: 0.75,
    quantile_high: 0.9,
};

/** Linear interpolation between order statistics, as numpy's default `np.quantile`. */
export const quantile = (values: number[], level: number) => {
    if (values.length === 0) throw new Error('quantile of no values');
    const sorted = [...values].sort((a, b) => a - b);
    const position = (sorted.length - 1) * level;
    const below = Math.floor(position);
    const above = Math.min(below + 1, sorted.length - 1);
    return sorted[below] + (sorted[above] - sorted[below]) * (position - below);
};

/** The number of samples chap-core's baselines give for each period (`N_SAMPLES` in `empirical.py`). */
export const N_SAMPLES = 101;

/**
 * chap-core's `even_samples` (`chap_core/models/builtin/empirical.py`): N_SAMPLES sorted samples in which every
 * value is repeated about equally often, mirrored around the middle, with the exact median as the middle sample.
 * Nothing is interpolated: every sample except the middle one is one of the values, and the middle one is too unless
 * there is an even number of values.
 */
export const evenSamples = (values: number[]): number[] => {
    if (values.length === 0) throw new Error('samples of no values');
    const sorted = [...values].sort((a, b) => a - b);
    const count = sorted.length;
    const spreadCount = N_SAMPLES - 1;
    const lower = Array.from({ length: spreadCount }, (_, position) => Math.floor(((2 * position + 1) * count) / (2 * spreadCount)));
    const spread = lower.map((_, position) =>
        position < spreadCount / 2 ? sorted[lower[position]] : sorted[count - 1 - lower[spreadCount - 1 - position]],
    );
    const half = Math.floor(spreadCount / 2);
    return [...spread.slice(0, half), quantile(sorted, 0.5), ...spread.slice(half)];
};

/** The five quantiles of the samples made from the values, each sample transformed first, as chap-core reads them. */
const quantilesOf = (values: number[], transform: (value: number) => number = value => value): Quantiles => {
    const samples = evenSamples(values).map(transform);
    return Object.fromEntries(Object.entries(QUANTILE_LEVELS).map(([key, level]) => [key, quantile(samples, level)])) as Quantiles;
};

/** Smallest k with P(X ≤ k) ≥ level for X ~ Poisson(mean). */
export const poissonQuantile = (mean: number, level: number) => {
    if (mean <= 0) return 0;
    let probability = Math.exp(-mean);
    let cumulative = probability;
    let k = 0;
    while (cumulative < level && k < 10_000) {
        k += 1;
        probability *= mean / k;
        cumulative += probability;
    }
    return k;
};

/** Training data in, one forecast per future period out. */
export type Forecaster = (training: MonthlyCases[], futurePeriods: string[]) => Quantiles[];

export type BaselineId = 'seasonal_shift_persistence' | 'seasonal_median' | 'global_median' | 'persistence';

export interface Baseline {
    id: BaselineId;
    name: string;
    /** The rule in one plain sentence. */
    rule: string;
    /** When it does well and when it does not. */
    note: string;
    /** Follows the time of year. */
    season: boolean;
    /** Follows the most recent month. */
    recent: boolean;
    forecast: Forecaster;
}

const values = (training: MonthlyCases[]) => training.map(point => point.value);

/** Differences log(y_t + 1) − log(y_{t−h} + 1) over every t, for one horizon h. */
export const logDifferences = (training: MonthlyCases[], horizon: number) => {
    const differences: number[] = [];
    for (let t = horizon; t < training.length; t += 1) {
        differences.push(Math.log(training[t].value + 1) - Math.log(training[t - horizon].value + 1));
    }
    return differences;
};

/**
 * The centred differences for a horizon: the horizon's own if it has at least two, else the longest shorter horizon
 * that has, else none. Centring on the median keeps the forecast's median at exactly the last value.
 */
export const centredDifferences = (training: MonthlyCases[], horizon: number): number[] => {
    for (let shorter = horizon; shorter > 0; shorter -= 1) {
        const differences = logDifferences(training, shorter);
        if (differences.length > 1) {
            const middle = quantile(differences, 0.5);
            return differences.map(difference => difference - middle);
        }
    }
    return [0];
};

const persistence: Forecaster = (training, futurePeriods) => {
    const maxHorizon = Math.min(12, training.length - 1);
    const last = training[training.length - 1].value;
    return futurePeriods.map((_, index) =>
        quantilesOf(centredDifferences(training, Math.min(index + 1, maxHorizon)), difference => Math.max((last + 1) * Math.exp(difference) - 1, 0)),
    );
};

const globalMedian: Forecaster = (training, futurePeriods) => {
    const forecast = quantilesOf(values(training));
    return futurePeriods.map(() => forecast);
};

const seasonalMedian: Forecaster = (training, futurePeriods) =>
    futurePeriods.map((period) => {
        const sameMonth = training.filter(point => monthOf(point.period) === monthOf(period)).map(point => point.value);
        // A month never observed falls back to the global median, as in chap-core.
        return quantilesOf(sameMonth.length ? sameMonth : values(training));
    });

/** Ratios (y_t + 1) / (y_{t-h} + 1), grouped by the month of t. */
const shiftRatios = (training: MonthlyCases[], horizon: number) => {
    const byMonth = new Map<number, number[]>();
    for (let t = horizon; t < training.length; t += 1) {
        const month = monthOf(training[t].period);
        const ratios = byMonth.get(month) ?? [];
        ratios.push((training[t].value + 1) / (training[t - horizon].value + 1));
        byMonth.set(month, ratios);
    }
    return byMonth;
};

/** The month's ratios, else the nearest earlier and later months together, else all months. */
const ratiosFor = (byMonth: Map<number, number[]>, month: number): number[] | undefined => {
    if (byMonth.size === 0) return undefined;
    if (byMonth.has(month)) return byMonth.get(month);
    const months = [...byMonth.keys()];
    const earlier = months.filter(other => other < month);
    const later = months.filter(other => other > month);
    if (earlier.length && later.length) {
        return [...byMonth.get(Math.max(...earlier))!, ...byMonth.get(Math.min(...later))!];
    }
    return [...byMonth.values()].flat();
};

const seasonalShiftPersistence: Forecaster = (training, futurePeriods) => {
    const maxHorizon = Math.min(12, training.length - 1);
    const shifts = Array.from({ length: maxHorizon + 1 }, (_, horizon) => (horizon === 0 ? new Map() : shiftRatios(training, horizon)));
    const last = training[training.length - 1].value;
    return futurePeriods.map((period, index) => {
        // A horizon without at least two ratios uses the longest shorter horizon that has them.
        let ratios: number[] = [1];
        let single: number[] | undefined;
        for (let horizon = Math.min(index + 1, maxHorizon); horizon > 0; horizon -= 1) {
            const candidate = ratiosFor(shifts[horizon], monthOf(period));
            if (candidate && candidate.length > 1) {
                ratios = candidate;
                single = undefined;
                break;
            }
            single ??= candidate;
        }
        return quantilesOf(single ?? ratios, ratio => Math.max((last + 1) * ratio - 1, 0));
    });
};

/** Ordered from the chap-core default to the simplest. */
export const BASELINES: Baseline[] = [
    {
        id: 'seasonal_shift_persistence',
        season: true,
        recent: true,
        name: N_('Seasonal shift persistence'),
        rule: N_('Start from the last month we saw, then rise or fall the way cases usually changed at this time of year.'),
        note: N_('The default baseline in Chap. Follows the current level, so it reacts quickly to an unusual year.'),
        forecast: seasonalShiftPersistence,
    },
    {
        id: 'seasonal_median',
        season: true,
        recent: false,
        name: N_('Seasonal median'),
        rule: N_('For each month, take the middle value of that same month in earlier years.'),
        note: N_('Captures the season well, but ignores whether this year is higher or lower than usual.'),
        forecast: seasonalMedian,
    },
    {
        id: 'global_median',
        season: false,
        recent: false,
        name: N_('Global median'),
        rule: N_('Take the middle value of every month we have seen, and forecast that every month.'),
        note: N_('A flat line. No season at all, so peaks and quiet months are both missed.'),
        forecast: globalMedian,
    },
    {
        id: 'persistence',
        season: false,
        recent: true,
        name: N_('Persistence'),
        rule: N_('Forecast the last month we saw, unchanged. Allow for how much cases have changed over the same number of months before.'),
        note: N_('Follows the current level but ignores the season, so it is always a step behind when cases rise or fall.'),
        forecast: persistence,
    },
];

export const baselineById = (id: BaselineId) => BASELINES.find(baseline => baseline.id === id)!;
