// The data behind 'Reading the bands'. It is INVENTED for teaching (cleared as custom-data in presentation.yaml): a
// forecast with a peak, more spread in some weeks than others, and twenty possible values per week, so the slide can show
// that the 80% band holds 8 of every 10 and the 50% band half of them. The band itself is worked out from those values the way Chap does it: the
// 10th and 90th percentile of the model's samples (numpy's default, straight lines between sorted values).

/** How many possible values the invented model gives per week. */
export const SAMPLES_PER_WEEK = 20;

/** The middle of the invented forecast per week, and how spread out the model is that week (on the log scale). */
const FORECAST = [
    { middle: 20, spread: 0.2 },
    { middle: 22, spread: 0.22 },
    { middle: 25, spread: 0.26 },
    { middle: 30, spread: 0.32 },
    { middle: 38, spread: 0.38 },
    { middle: 48, spread: 0.4 },
    { middle: 60, spread: 0.36 },
    { middle: 66, spread: 0.3 },
    { middle: 60, spread: 0.26 },
    { middle: 48, spread: 0.24 },
    { middle: 38, spread: 0.22 },
    { middle: 30, spread: 0.2 },
];
/** Invented reported cases: the weeks before the forecast, then the forecast weeks. */
const REPORTED_BEFORE = [13, 14, 17, 18];
const REPORTED = [21, 20, 28, 33, 52, 86, 104, 76, 55, 45, 36, 32];

/** A small seeded random number generator, so the slide shows the same points every time. */
const seeded = (seed: number) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** The value at level `q` (0 to 1) of sorted values, as numpy.quantile does it by default. */
export const quantile = (sorted: number[], q: number) => {
    const at = (sorted.length - 1) * q;
    const below = Math.floor(at);
    const above = Math.min(sorted.length - 1, below + 1);
    return sorted[below] + (sorted[above] - sorted[below]) * (at - below);
};

export interface BandWeek {
    /** 1 for the first forecast week. */
    week: number;
    /** The model's possible values this week, sorted. */
    samples: number[];
    low: number; // 10th percentile of the samples
    midLow: number; // 25th
    median: number;
    midHigh: number; // 75th
    high: number; // 90th percentile of the samples
    reported: number;
    /** Whether the reported value fell inside the 80% band. */
    inside: boolean;
}

export interface BandsView {
    /** What was reported in the weeks before the forecast, oldest first. */
    before: number[];
    weeks: BandWeek[];
    /** All possible values, and how many of them are inside the 80% band and the 50% band of their week. */
    samples: number;
    samplesInside: number;
    samplesInsideMid: number;
    /** How many weeks the reported value was inside the 80% band. */
    reportedInside: number;
}

const insideBand = (value: number, low: number, high: number) => value >= low && value <= high;

/** The standard normal value below which a share `p` of values fall (Acklam's approximation, central part and tails). */
export const normalAt = (p: number) => {
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
    const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    const tail = (q: number) => (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    if (p < 0.02425) return tail(Math.sqrt(-2 * Math.log(p)));
    if (p > 1 - 0.02425) return -tail(Math.sqrt(-2 * Math.log(1 - p)));
    const q = p - 0.5;
    const r = q * q;
    return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
};

/**
 * The invented forecast. Each week's values are spread over the model's whole range, evenly, each at a
 * seeded random place within its own slice of that range, so the points look scattered but no week has a freak value.
 */
export const bandsView = (seed = 7): BandsView => {
    const random = seeded(seed);
    const weeks = FORECAST.map(({ middle, spread }, index): BandWeek => {
        const samples = Array.from({ length: SAMPLES_PER_WEEK }, (_, slice) => middle * Math.exp(spread * normalAt((slice + 0.2 + 0.6 * random()) / SAMPLES_PER_WEEK)))
            .sort((a, b) => a - b);
        const low = quantile(samples, 0.1);
        const high = quantile(samples, 0.9);
        const reported = REPORTED[index];
        return { week: index + 1, samples, low, midLow: quantile(samples, 0.25), median: quantile(samples, 0.5), midHigh: quantile(samples, 0.75), high, reported, inside: insideBand(reported, low, high) };
    });
    return {
        before: REPORTED_BEFORE,
        weeks,
        samples: weeks.length * SAMPLES_PER_WEEK,
        samplesInside: weeks.reduce((sum, week) => sum + week.samples.filter(value => insideBand(value, week.low, week.high)).length, 0),
        samplesInsideMid: weeks.reduce((sum, week) => sum + week.samples.filter(value => insideBand(value, week.midLow, week.midHigh)).length, 0),
        reportedInside: weeks.filter(week => week.inside).length,
    };
};
