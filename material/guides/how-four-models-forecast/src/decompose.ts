// A simple split of a case series into a seasonal pattern and the rest, to show the idea behind MSTL. It is not MSTL:
// the pattern here is one average for each position in the year, the same every year, where MSTL smooths with LOESS
// and lets the pattern change slowly. Like the models, it works on log(1 + cases).

/** Periods in a year for the period types the MSTL models take (their `season_length_weekly` / `_monthly`). */
export const seasonLength = (periodType: string): number | undefined => ({ week: 52, month: 12 })[periodType];

export interface SeasonalSplit {
    /** log(1 + cases). */
    logged: number[];
    /** The seasonal pattern: for each period, how far its position in the year is from the series' average. */
    seasonal: number[];
    /** What is left: `logged - seasonal`. */
    rest: number[];
}

/** Splits `cases` into a pattern that repeats every `season` periods and the rest. Needs two full seasons. */
export const splitSeason = (cases: number[], season: number): SeasonalSplit | undefined => {
    if (!Number.isInteger(season) || season < 2 || cases.length < 2 * season) return undefined;
    const logged = cases.map(value => Math.log1p(Math.max(0, value)));
    const mean = logged.reduce((sum, value) => sum + value, 0) / logged.length;
    const sums = new Array<number>(season).fill(0);
    const counts = new Array<number>(season).fill(0);
    logged.forEach((value, index) => {
        sums[index % season] += value - mean;
        counts[index % season] += 1;
    });
    const pattern = sums.map((sum, position) => sum / counts[position]);
    // Centre the pattern, so it adds up to zero over a year and the level stays in the rest.
    const offset = pattern.reduce((sum, value) => sum + value, 0) / season;
    const seasonal = logged.map((_, index) => pattern[index % season] - offset);
    return { logged, seasonal, rest: logged.map((value, index) => value - seasonal[index]) };
};

export interface SplitForecast {
    seasonal: number[];
    rest: number[];
    /** `seasonal + rest`, on the scale of log(1 + cases). */
    sum: number[];
}

/**
 * Continues a split `periods` ahead, to show how the two parts are forecast apart and added. The seasonal pattern is
 * repeated, as the MSTL models do. The rest is only held at its recent level (the average of its last `periods`
 * values): the models forecast it with ARIMA.
 */
export const carryForward = (split: SeasonalSplit, season: number, periods: number): SplitForecast => {
    const length = split.logged.length;
    const recent = split.rest.slice(-periods);
    const level = recent.reduce((sum, value) => sum + value, 0) / recent.length;
    const seasonal = Array.from({ length: periods }, (_, ahead) => split.seasonal[length - season + (ahead % season)]);
    const rest = seasonal.map(() => level);
    return { seasonal, rest, sum: seasonal.map(value => value + level) };
};
