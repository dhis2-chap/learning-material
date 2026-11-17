/** One district's forecast, week by week: the median and what was reported. */
export interface ScaleWeek {
    median: number;
    reported: number;
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** MAE in cases: how far the median was from what was reported, averaged over the weeks. */
export const maeInCases = (weeks: ScaleWeek[]) => mean(weeks.map(week => Math.abs(week.median - week.reported)));

/** The same on the log scale Chap scores on: both numbers as log(1 + cases) before the difference is taken. */
export const maeOnLogScale = (weeks: ScaleWeek[]) => mean(weeks.map(week => Math.abs(Math.log1p(week.median) - Math.log1p(week.reported))));

/** The same forecast in a district with `factor` times the cases: every number multiplied, so it is as far off in percent. */
export const scaled = <Week extends ScaleWeek>(weeks: Week[], factor: number): Week[] =>
    weeks.map(week => ({ ...week, median: week.median * factor, reported: week.reported * factor }));

/** A small district and a `factor` times larger one with the same forecast, scored in cases and on the log scale. */
export const compareScales = (weeks: ScaleWeek[], factor: number) => {
    const large = scaled(weeks, factor);
    const cases = { small: maeInCases(weeks), large: maeInCases(large) };
    const log = { small: maeOnLogScale(weeks), large: maeOnLogScale(large) };
    return {
        cases: { ...cases, average: (cases.small + cases.large) / 2, largeShare: cases.large / (cases.small + cases.large) },
        log: { ...log, average: (log.small + log.large) / 2, largeShare: log.large / (log.small + log.large) },
    };
};
