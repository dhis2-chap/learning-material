// Each forecast's own value of MAE, RMSE, CRPS and CRPS on log values, worked out from its samples the way Chap does
// (chap_core/assessment/metrics): MAE and RMSE from the median of the samples (np.median), CRPS as
// E|X − y| − ½ E|X − X′| over all pairs (crps.py). Used when the snapshot is taken, to save only these numbers instead
// of every sample. The snapshot checks their averages against the backtest's own aggregate metrics in Chap.
import { crpsParts } from './crps.compute';

/** Quantiles at k/100: numpy's linear quantile at these levels returns each of 101 samples exactly. */
export const SAMPLE_QUANTILES = Array.from({ length: 101 }, (_, k) => k / 100);

/** numpy's default (linear) quantile of sorted values. */
export const quantileOf = (sorted: number[], q: number) => {
    const at = q * (sorted.length - 1);
    const below = Math.floor(at);
    const above = Math.min(below + 1, sorted.length - 1);
    return sorted[below] + (at - below) * (sorted[above] - sorted[below]);
};

export interface SampleScores {
    /** |median − reported|: the forecast's MAE, and its RMSE before squaring. */
    absoluteError: number;
    crps: number;
    crpsLog1p: number;
    quantiles: { q10: number; q25: number; q50: number; q75: number; q90: number };
}

export const scoreSamples = (samples: number[], reported: number): SampleScores => {
    const sorted = [...samples].sort((a, b) => a - b);
    return {
        absoluteError: Math.abs(quantileOf(sorted, 0.5) - reported),
        crps: crpsParts(sorted, reported).crps,
        crpsLog1p: crpsParts(sorted.map(Math.log1p), Math.log1p(reported)).crps,
        quantiles: {
            q10: quantileOf(sorted, 0.1),
            q25: quantileOf(sorted, 0.25),
            q50: quantileOf(sorted, 0.5),
            q75: quantileOf(sorted, 0.75),
            q90: quantileOf(sorted, 0.9),
        },
    };
};

/** The headline numbers Chap reports for a set of forecasts: means, and the root of the mean square for RMSE. */
export const aggregateScores = (scores: SampleScores[]) => {
    const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
    return {
        mae: mean(scores.map(score => score.absoluteError)),
        rmse: Math.sqrt(mean(scores.map(score => score.absoluteError ** 2))),
        crps: mean(scores.map(score => score.crps)),
        crps_log1p: mean(scores.map(score => score.crpsLog1p)),
    };
};
