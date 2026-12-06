import { N_ } from '@learning-material/deck/i18n';

// Invented forecasts for the two example slides on CRPS and MAE ('Three forecasts with the same median' and 'MAE and
// CRPS pick different models'). Cleared as invented data by Ivar on 2026-11-24 (`custom-data` in presentation.yaml).
// A forecast is a median per week and one number for how wide its band is; its possible values per week are worked out
// from those two, with no random numbers, so the slides show the same every time. MAE and CRPS are computed from the
// possible values the way Chap does (chap_core/assessment/metrics): MAE from their median, CRPS as E|X − y| − ½ E|X − X′|.

/** Possible values per week. */
const SAMPLES = 41;
/** How far a band reaches below the median unless the forecast says otherwise: see `ExampleForecast.below`. */
const BELOW = 0.3;
/** Reported cases in the weeks before the forecast, and in the 12 weeks it covers: an outbreak that peaks in week 7. */
export const BEFORE = [12, 13, 15, 14, 17, 18, 20, 21];
export const REPORTED = [22, 25, 31, 38, 52, 71, 88, 79, 60, 47, 36, 30];

export interface ExampleForecast {
    name: string;
    /** The median per forecast week. */
    median: number[];
    /** How wide the band is: 0 is no band. */
    width: number;
    /** How far the band reaches below the median, as a share of how far it reaches above it (on the log scale). BELOW when left out. */
    below?: number;
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** CRPS of one week: the average distance from the possible values to what was reported, minus half the average distance between them. */
export const sampleCrps = (samples: number[], reported: number) =>
    mean(samples.map(value => Math.abs(value - reported))) - 0.5 * mean(samples.flatMap(a => samples.map(b => Math.abs(a - b))));

/** The possible values for one week, lowest first: spread around the median on the log scale, so none is below zero. */
export const samplesOf = (median: number, width: number, below = BELOW) =>
    Array.from({ length: SAMPLES }, (_, index) => quantile(median, width, (index + 0.5) / SAMPLES, below));

/**
 * The value a share `p` of the possible values is below. The band is skewed, as forecasts of case counts often are: it
 * reaches further above the median than below it (below, only `below` of the width).
 */
const quantile = (median: number, width: number, p: number, below: number) => {
    const z = Math.log(p / (1 - p));
    return median * Math.exp(width * (z > 0 ? z : z * below));
};

export const scored = (forecast: ExampleForecast) => {
    const below = forecast.below ?? BELOW;
    const weeks = forecast.median.map((median, index) => {
        const reported = REPORTED[index];
        const low = quantile(median, forecast.width, 0.1, below);
        const high = quantile(median, forecast.width, 0.9, below);
        return {
            week: index + 1,
            median,
            reported,
            low,
            high,
            midLow: quantile(median, forecast.width, 0.25, below),
            midHigh: quantile(median, forecast.width, 0.75, below),
            inside: reported >= low && reported <= high,
            crps: sampleCrps(samplesOf(median, forecast.width, below), reported),
        };
    });
    return {
        ...forecast,
        weeks,
        mae: mean(weeks.map(week => Math.abs(week.median - week.reported))),
        crps: mean(weeks.map(week => week.crps)),
        inside: weeks.filter(week => week.inside).length,
    };
};

export type ScoredForecast = ReturnType<typeof scored>;

/** One median, three bands: the forecast is too low at the peak in all three. */
const SHARED_MEDIAN = [21, 24, 28, 33, 40, 48, 54, 52, 45, 38, 32, 28];
export const SAME_MEDIAN: ExampleForecast[] = [
    { name: N_('Narrow band'), median: SHARED_MEDIAN, width: 0.04 },
    { name: N_('Wider band'), median: SHARED_MEDIAN, width: 0.22 },
    { name: N_('Very wide band'), median: SHARED_MEDIAN, width: 0.55 },
];

/**
 * Two models: A's median is clearly closer, but its band is far too narrow. B misses the peak by about a third more
 * with its median, and its band reaches up to what was reported. B cannot be much further off than this and still
 * have the lower CRPS: a narrow band's CRPS is about its MAE, and a band that fits takes CRPS down to a little over
 * half of its MAE.
 */
export const DIFFERENT_PICKS: ExampleForecast[] = [
    { name: N_('Model A'), median: [22, 24, 29, 34, 43, 54, 62, 59, 49, 41, 34, 29], width: 0.03 },
    { name: N_('Model B'), median: [22, 24, 28, 33, 40, 49, 54, 53, 46, 39, 33, 29], width: 0.25, below: 0.15 },
];
