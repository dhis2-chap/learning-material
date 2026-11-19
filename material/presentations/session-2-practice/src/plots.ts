// The evaluation plots of this practice set: one forecast of one backtest for one org unit, as saved from Chap
// (see chap-data.ts), and what can be counted on it.

/** One forecast week: [period, 10%, 25%, 50%, 75%, 90% quantile, what was reported (null when Chap has no value)]. */
export type PlotWeek = [period: string, q10: number, q25: number, q50: number, q75: number, q90: number, reported: number | null];

export interface PlotData {
    /** The configured model's name in Chap. */
    model: string;
    orgUnit: string;
    splitPeriod: string;
    /** What was reported in the weeks before the forecast, oldest first. */
    before: [period: string, reported: number][];
    /** The forecast weeks, oldest first. */
    weeks: PlotWeek[];
}

/** '2026W24' as 24; any other period id as NaN. */
export const weekNumber = (period: string) => Number(/^\d{4}W(\d{1,2})$/.exec(period)?.[1] ?? NaN);

/** What can be counted on one plot: the weeks with a reported value, and where it fell against the 80% band. */
export const plotCounts = (plot: PlotData) => {
    const scored = plot.weeks.filter((week): week is [string, number, number, number, number, number, number] => week[6] !== null);
    const mean = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : NaN);
    return {
        weeks: scored.length,
        /** Reported inside the 80% band (from the 10th to the 90th percentile). */
        inside: scored.filter(week => week[6] >= week[1] && week[6] <= week[5]).length,
        /** Reported above the band: the forecast was too low. */
        above: scored.filter(week => week[6] > week[5]).length,
        /** Reported below the band: the forecast was too high. */
        below: scored.filter(week => week[6] < week[1]).length,
        /** Weeks where the median is above what was reported. */
        medianAbove: scored.filter(week => week[3] > week[6]).length,
        /** The average distance from the median to what was reported: the MAE of this one plot. */
        mae: mean(scored.map(week => Math.abs(week[3] - week[6]))),
        /** The average width of the 80% band. */
        width: mean(scored.map(week => week[5] - week[1])),
        /** The highest value reported in the forecast weeks, and the median that week. */
        peak: scored.reduce<{ reported: number; median: number } | null>((top, week) => (top === null || week[6] > top.reported ? { reported: week[6], median: week[3] } : top), null),
    };
};

/** The top of the y axis that fits every plot given, so plots side by side share a scale. */
export const sharedMax = (plots: PlotData[]) =>
    Math.max(1, ...plots.flatMap(plot => [...plot.before.map(item => item[1]), ...plot.weeks.flatMap(week => [week[5], week[6] ?? 0])]));
