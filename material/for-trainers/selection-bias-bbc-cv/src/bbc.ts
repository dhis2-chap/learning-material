// BBC-CV (bootstrap bias corrected cross-validation; Tsamardinos, Greasidou and Borboudakis 2018) on a table of
// evaluation scores: one row per split point, one column per model. Draw split points with replacement, pick the best
// model on the drawn ones, and read its score on the ones not drawn. The mean of those left-out scores over many draws
// is the estimate; the best model's score on all split points minus it is the estimated selection bias.
// Split points are drawn in blocks of consecutive months (a circular block bootstrap), because neighbouring months
// resemble each other and their forecasts overlap. The scores here are made up, so each model's long-run score is known.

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

/** Made-up scores [split point][model]: the long-run score, a month effect all models share, and each model's own noise. */
export const makeScores = (seed: number): number[][] => {
    const r = rng(seed);
    const month: number[] = [];
    let previous = 0;
    for (let i = 0; i < SPLITS; i++) {
        previous = 0.5 * previous + 5 * gauss(r);
        month.push(previous);
    }
    const mean = month.reduce((a, b) => a + b, 0) / SPLITS;
    return month.map(effect => LONG_RUN.map(skill => Math.round(skill + effect - mean + 13 * gauss(r))));
};

/** How many times each split point is drawn: SPLITS / BLOCK blocks of consecutive split points, with replacement. */
export const drawBlocks = (r: Rng): number[] => {
    const counts = new Array<number>(SPLITS).fill(0);
    for (let block = 0; block < SPLITS / BLOCK; block++) {
        const start = Math.floor(r() * SPLITS);
        for (let j = 0; j < BLOCK; j++) counts[(start + j) % SPLITS]++;
    }
    return counts;
};

/** Each model's average score, with every split point counted `weights[i]` times. */
export const averages = (scores: number[][], weights: number[]): number[] => {
    const total = weights.reduce((a, b) => a + b, 0);
    return MODELS.map((_, model) => scores.reduce((sum, row, i) => sum + weights[i] * row[model], 0) / total);
};

export const best = (values: number[]): number => values.reduce((top, value, i) => (value > values[top] ? i : top), 0);

export interface Draw {
    counts: number[];
    /** Each model's average on the drawn split points. */
    drawn: number[];
    /** The model picked on the drawn split points. */
    pick: number;
    /** That model's average on the split points left out. */
    leftOut: number;
    leftOutCount: number;
}

export const oneDraw = (scores: number[][], r: Rng): Draw => {
    let counts = drawBlocks(r);
    while (counts.every(count => count > 0)) counts = drawBlocks(r);
    const drawn = averages(scores, counts);
    const pick = best(drawn);
    const out = counts.map(count => (count ? 0 : 1));
    return { counts, drawn, pick, leftOut: averages(scores, out)[pick], leftOutCount: out.reduce((a: number, b) => a + b, 0) };
};

export interface Estimate {
    /** The left-out score of every draw. */
    values: number[];
    /** Their mean: the BBC-CV estimate of what the picked model scores on new data. */
    mean: number;
    /** The middle 95% of the draws (the percentile interval the paper uses). */
    low: number;
    high: number;
    /** How many draws picked each model. */
    picks: number[];
}

export const estimate = (scores: number[][], draws: number, r: Rng): Estimate => {
    const all = Array.from({ length: draws }, () => oneDraw(scores, r));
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
