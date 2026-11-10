import { monthOf, nextMonths, type MonthlyCases } from '@learning-material/data';
import { quantile } from './baselines';

/**
 * How seasonal shift persistence turns the last observed month into samples, step by step, the way chap-core's
 * built-in model does it (`chap_core/models/builtin/seasonal_shift_persistence.py` and `empirical.py`). A baseline
 * is a pen-and-paper rule, but in Chap every model returns samples: here 100 per month, so the median and the band
 * are read off the samples as for any other model.
 */

export const N_SAMPLES = 100;

/** chap-core's quantile levels: 99 spread evenly and symmetric around 0.5, plus 0.5 once more, so the two middle
 * samples are both the median. */
export const SAMPLE_LEVELS: number[] = [...Array.from({ length: N_SAMPLES - 1 }, (_, index) => (index + 0.5) / (N_SAMPLES - 1)), 0.5].sort(
    (a, b) => a - b,
);

/** 100 deterministic samples spread over the values, sorted, with their median in the middle. */
export const quantileSamples = (values: number[]) => SAMPLE_LEVELS.map(level => quantile(values, level));

/** chap-core's ratio: one is added so a month with 0 cases still gives a usable change. */
export const shiftRatio = (from: number, to: number) => (to + 1) / (from + 1);

/** One earlier year: the cases in the starting month, in the target month, and the change between them. */
export interface Change {
    from: MonthlyCases;
    to: MonthlyCases;
    ratio: number;
}

export interface SampleSteps {
    /** Step 1: the last observed month. */
    last: MonthlyCases;
    /** Months ahead of `last`, 1 to 12. */
    horizon: number;
    /** The month forecast. */
    target: string;
    /** Step 2: the same jump in earlier years, oldest first. */
    changes: Change[];
    /** Step 3: the changes spread into 100 sorted samples. */
    ratioSamples: number[];
    /** Step 4: the last value scaled by each ratio sample, never below 0, sorted. */
    samples: number[];
    /** What the chart draws: the 10%, 50% and 90% points of the samples. */
    band: { low: number; median: number; high: number };
}

/**
 * The steps for the month `horizon` months after the last month of `training`. Null when the same jump was seen
 * fewer than twice: chap-core then borrows the changes of nearby months or a shorter horizon, which this view
 * does not show.
 */
export const sampleSteps = (training: MonthlyCases[], horizon: number): SampleSteps | null => {
    if (training.length < 2 || horizon < 1 || horizon > 12) return null;
    const last = training[training.length - 1];
    const [target] = nextMonths(last.period, horizon).slice(-1);
    const changes = training.flatMap((to, index) => {
        const from = training[index - horizon];
        return from && monthOf(to.period) === monthOf(target) ? [{ from, to, ratio: shiftRatio(from.value, to.value) }] : [];
    });
    if (changes.length < 2) return null;
    const ratioSamples = quantileSamples(changes.map(change => change.ratio));
    const samples = ratioSamples.map(ratio => Math.max((last.value + 1) * ratio - 1, 0));
    return {
        last,
        horizon,
        target,
        changes,
        ratioSamples,
        samples,
        band: { low: quantile(samples, 0.1), median: quantile(samples, 0.5), high: quantile(samples, 0.9) },
    };
};
