// BBC-CV (bootstrap bias corrected cross-validation; Tsamardinos, Greasidou and Borboudakis 2018) on a table of
// evaluation scores: one row per split point, one column per model. Draw split points with replacement, pick the best
// model on the drawn ones, and read its score on the ones not drawn. The mean of those left-out scores over many draws
// is the estimate; the best model's score on all split points minus it is the estimated selection bias.
// The paper draws independent observations. Split points are not, so here they are drawn in blocks of consecutive
// months (a circular block bootstrap), and a draw can keep a gap: a left-out month closer than the gap to a drawn one
// is not read. The scores here are made up, so each model's long-run score is known.

export const MODELS = ['A', 'B', 'C', 'D', 'E', 'F'];
/** What each made-up model scores in the long run, in percent better than the baseline model. */
export const LONG_RUN = [12, 11, 10, 8, 6, 4];
export const SPLITS = 24;
export const BLOCK = 3;

export type Rng = () => number;

export const rng = (seed: number): Rng => {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};

const gauss = (r: Rng) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

/**
 * Made-up scores [split point][model]: the long-run score, a month effect all models share, and each model's own noise.
 * With `shared` above 1 a model's noise is shared between that many neighbouring months, as when the forecasts of
 * neighbouring split points cover some of the same months.
 */
export const makeScores = (seed: number, shared = 1): number[][] => {
    const r = rng(seed);
    const month: number[] = [];
    let previous = 0;
    for (let i = 0; i < SPLITS; i++) {
        previous = 0.5 * previous + 5 * gauss(r);
        month.push(previous);
    }
    const mean = month.reduce((a, b) => a + b, 0) / SPLITS;
    const own = month.map(() => LONG_RUN.map(() => gauss(r)));
    const before = Array.from({ length: shared - 1 }, () => LONG_RUN.map(() => gauss(r)));
    const noise = (split: number, model: number) => {
        let sum = 0;
        for (let back = 0; back < shared; back++) sum += split - back >= 0 ? own[split - back][model] : before[back - split - 1][model];
        return sum / Math.sqrt(shared);
    };
    return month.map((effect, split) => LONG_RUN.map((skill, model) => Math.round(skill + effect - mean + 13 * noise(split, model))));
};

/** Where each block of a draw starts: SPLITS / BLOCK blocks of consecutive split points, with replacement. */
export const drawStarts = (r: Rng): number[] => Array.from({ length: SPLITS / BLOCK }, () => Math.floor(r() * SPLITS));

/** How many times each split point is drawn by blocks starting at `starts`; a block that passes the last one goes on at the first. */
export const countsOf = (starts: number[]): number[] => {
    const counts = new Array<number>(SPLITS).fill(0);
    for (const start of starts) for (let j = 0; j < BLOCK; j++) counts[(start + j) % SPLITS]++;
    return counts;
};

/** How many times each split point is drawn in one draw. */
export const drawBlocks = (r: Rng): number[] => countsOf(drawStarts(r));

/** Each model's average score, with every split point counted `weights[i]` times. */
export const averages = (scores: number[][], weights: number[]): number[] => {
    const total = weights.reduce((a, b) => a + b, 0);
    return MODELS.map((_, model) => scores.reduce((sum, row, i) => sum + weights[i] * row[model], 0) / total);
};

/** 1 for the split points a draw is read on: not drawn, and further than `gap` from every drawn one. */
export const leftOut = (counts: number[], gap = 0): number[] =>
    counts.map((_, i) => (counts.some((count, j) => count > 0 && Math.abs(i - j) <= gap) ? 0 : 1));

export const best = (values: number[]): number => values.reduce((top, value, i) => (value > values[top] ? i : top), 0);

export interface Draw {
    /** Where each drawn block starts, in the order they were drawn. */
    starts: number[];
    counts: number[];
    /** Each model's average on the drawn split points. */
    drawn: number[];
    /** The model picked on the drawn split points. */
    pick: number;
    /** That model's average on the split points left out. */
    leftOut: number;
    leftOutCount: number;
}

export const oneDraw = (scores: number[][], r: Rng, gap = 0): Draw => {
    let starts = drawStarts(r);
    while (!leftOut(countsOf(starts), gap).includes(1)) starts = drawStarts(r);
    const counts = countsOf(starts);
    const drawn = averages(scores, counts);
    const pick = best(drawn);
    const out = leftOut(counts, gap);
    return { starts, counts, drawn, pick, leftOut: averages(scores, out)[pick], leftOutCount: out.reduce((a: number, b) => a + b, 0) };
};

export interface Estimate {
    /** The left-out score of every draw. */
    values: number[];
    /** Their mean: the BBC-CV estimate of what the picked model scores on new data. */
    mean: number;
    /**
     * The middle 95% of the draws. The paper uses it as an interval for the estimate; on made-up scores it covers the
     * long-run value far more often than 95% of the time (chap-core#939), so the slides only use it as the spread of
     * single draws.
     */
    low: number;
    high: number;
    /** How many draws picked each model. */
    picks: number[];
}

export const estimate = (scores: number[][], draws: number, r: Rng, gap = 0): Estimate => {
    const all = Array.from({ length: draws }, () => oneDraw(scores, r, gap));
    const values = all.map(draw => draw.leftOut);
    const sorted = [...values].sort((a, b) => a - b);
    return {
        values,
        mean: values.reduce((a, b) => a + b, 0) / draws,
        low: sorted[Math.floor(0.025 * (draws - 1))],
        high: sorted[Math.ceil(0.975 * (draws - 1))],
        picks: MODELS.map((_, model) => all.filter(draw => draw.pick === model).length),
    };
};

/** The table the slides show. */
export const SCORES = makeScores(1);
export const ALL = new Array<number>(SPLITS).fill(1);

/**
 * BBC-CV on many made-up tables (seeds 1 to `tables`, 400 draws each): the mean estimated selection bias next to the
 * mean of what it should find, the winner's score minus its long-run score. The slides quote these; bbc.test.ts
 * recomputes them.
 */
export const MANY_TABLES = { tables: 400, estimated: 2.8, actual: 2.3 };

/**
 * The same on tables where a model's noise is shared between `shared` neighbouring months (seeds 1 to `tables`, 400
 * draws each): what the estimate should find, what it finds as on the slides, and what it finds when left-out months
 * keep a gap of `gap` months to the drawn ones. `scored` is the share of draws that then have a month left to read.
 * The slides quote these; bbc.test.ts recomputes them.
 */
export const SHARED_TABLES = { tables: 400, shared: 3, gap: 2, actual: 4.8, estimated: 3.7, estimatedWithGap: 5.2, scored: 0.61 };
