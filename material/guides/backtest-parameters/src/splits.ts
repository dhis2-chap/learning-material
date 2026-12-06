// Where a backtest's splits fall, as chap-core places them (chap_core/assessment/dataset_splitting.py,
// train_test_generator; prediction_evaluator.py, _retrain_split_indices), and whether Chap can estimate the selection
// bias with that many split points (chap_core/services/selection_bias_service.py, estimate_selection_bias).

export interface BacktestParameters {
    /** Forecast periods: how many periods each split forecasts. */
    nPeriods: number;
    /** Number of splits. */
    nSplits: number;
    /** Step between splits, in periods. */
    stride: number;
    /** Number of training runs, evenly spaced across the splits. */
    nRetrain: number;
}

export interface Split {
    /** Index of the last period the model may read at this split: "today" for this split. */
    point: number;
    /** First and last index of the periods it forecasts. */
    first: number;
    last: number;
    /** Whether the model is trained (again) at this split. */
    trains: boolean;
}

export interface BacktestLayout {
    /** The periods at the end of the data that the forecasts cover: forecast periods + (splits − 1) × step. */
    windowLength: number;
    /** Index of the first split point: the model is first trained on the periods up to and including it. */
    trainEnd: number;
    splits: Split[];
}

/** The splits Chap makes for data with `length` periods. Null when the data is too short for these values. */
export const layoutBacktest = (length: number, { nPeriods, nSplits, stride, nRetrain }: BacktestParameters): BacktestLayout | null => {
    const windowLength = nPeriods + (nSplits - 1) * stride;
    const trainEnd = length - windowLength - 1;
    if (trainEnd < 0) return null;
    const retrainAt = new Set(Array.from({ length: Math.min(nRetrain, nSplits) }, (_, run) => Math.floor((run * nSplits) / nRetrain)));
    const splits = Array.from({ length: nSplits }, (_, index) => {
        const point = trainEnd + index * stride;
        return { point, first: point + 1, last: point + nPeriods, trains: retrainAt.has(index) };
    });
    return { windowLength, trainEnd, splits };
};

/** A small seeded random number generator (mulberry32), so the same values always give the same answer. */
const random = (seed: number) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const DRAWS = 1000;
const MIN_BLOCK = 3;
const MIN_SCORED_SHARE = 0.5;

/**
 * The share of Chap's bootstrap draws that leave out a split point to score: each draw takes blocks of consecutive
 * split points, and a left-out split only counts when it is more than (forecast periods − 1) splits from every drawn
 * one, so the two share no forecast period. Chap gives no estimate when fewer than half of the draws can be scored.
 */
export const scoredShare = (nSplits: number, nPeriods: number, seed = 1) => {
    const gap = Math.max(0, nPeriods - 1);
    const block = Math.max(MIN_BLOCK, gap + 1);
    const next = random(seed);
    let scored = 0;
    for (let draw = 0; draw < DRAWS; draw++) {
        const near = new Array<boolean>(nSplits).fill(false);
        for (let taken = 0; taken < nSplits; taken += block) {
            const start = Math.floor(next() * nSplits);
            for (let offset = 0; offset < block && taken + offset < nSplits; offset++) {
                const drawn = (start + offset) % nSplits;
                for (let shift = -gap; shift <= gap; shift++) {
                    const index = drawn + shift;
                    if (index >= 0 && index < nSplits) near[index] = true;
                }
            }
        }
        if (near.includes(false)) scored++;
    }
    return scored / DRAWS;
};

/** Whether Chap can estimate the selection bias with this many split points. */
export const canEstimateSelectionBias = (nSplits: number, nPeriods: number) => scoredShare(nSplits, nPeriods) >= MIN_SCORED_SHARE;

/** The fewest split points with which Chap can estimate the selection bias at this many forecast periods. */
export const splitsForSelectionBias = (nPeriods: number, max = 400) => {
    if (!canEstimateSelectionBias(max, nPeriods)) return null;
    // More split points never make it harder, so search between too few and enough.
    let low = 1;
    let high = max;
    while (high - low > 1) {
        const middle = Math.floor((low + high) / 2);
        if (canEstimateSelectionBias(middle, nPeriods)) high = middle;
        else low = middle;
    }
    return high;
};

/**
 * The fewest split points with which chap-core gives a selection bias estimate, by forecast periods: worked out with
 * chap-core's own estimator (2000 draws, seed 0, a step of 1). The slides show these; `splitsForSelectionBias` is the
 * same rule in the browser, with other random draws.
 */
export const SPLITS_FOR_SELECTION_BIAS: [periods: number, splits: number][] = [[1, 4], [2, 9], [3, 20], [4, 31], [6, 53], [8, 77], [12, 118]];
