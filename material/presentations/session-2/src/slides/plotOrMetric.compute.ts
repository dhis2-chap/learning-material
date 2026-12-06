// Data shaping for 'What a plot shows and what a metric shows': one evaluation plot (one org unit, one split) from the
// quantile entries and reported cases Chap returned, and the models of the same dataset by one metric.

export interface EvaluationEntry {
    period: string;
    quantile: number;
    value: number;
}
export interface ReportedCases {
    pe: string;
    value: number | null;
}
export interface ModelMetrics {
    id: number;
    model: string;
    splits: number | null;
    crps: number | null;
    mae: number | null;
}

export interface PlotWeek {
    period: string;
    low: number;
    median: number;
    high: number;
    /** What was reported that week; null when Chap has no value for it. */
    reported: number | null;
    /** Whether what was reported is inside the 80% band (from the 10th to the 90th percentile). */
    inside: boolean;
}
export interface EvaluationPlot {
    /** What was reported in the weeks before the forecast, oldest first. */
    before: { period: string; reported: number }[];
    /** The forecast weeks, oldest first. */
    weeks: PlotWeek[];
}

/** Sorts weekly period ids ('2026W08'); they are zero-padded, so text order is time order. */
const byPeriod = (a: string, b: string) => a.localeCompare(b);

/** The week's number of a weekly period id ('2026W24' gives 24); any other period id as it is. */
const weekNumber = (period: string) => {
    const match = /^\d{4}W(\d{1,2})$/.exec(period);
    return match ? String(Number(match[1])) : null;
};

/** How weeks are written: the slide passes translated ones; this module stays free of the deck, so it runs in tests. */
export interface WeekWords {
    /** 'week 24' */
    one: (week: string) => string;
    /** 'weeks 30, 33 and 34', given '30, 33' and '34' */
    many: (weeks: string, last: string) => string;
}
const ENGLISH: WeekWords = { one: week => `week ${week}`, many: (weeks, last) => `weeks ${weeks} and ${last}` };

/** '2026W24' as 'week 24'; any other period id as it is. */
export const weekLabel = (period: string, words: WeekWords = ENGLISH) => {
    const week = weekNumber(period);
    return week === null ? period : words.one(week);
};

/** 'week 33', 'weeks 33 and 34', 'weeks 30, 33 and 34'. */
export const weekList = (periods: string[], words: WeekWords = ENGLISH) => {
    const numbers = periods.map(period => weekNumber(period) ?? period);
    if (numbers.length === 0) return '';
    if (numbers.length === 1) return words.one(numbers[0]);
    return words.many(numbers.slice(0, -1).join(', '), numbers[numbers.length - 1]);
};

/**
 * One evaluation plot: the 80% band and the median per forecast week, what was reported, and up to `weeksBefore` weeks
 * of reported cases before the forecast. A week without all three of the 0.1, 0.5 and 0.9 quantiles is left out.
 */
export const evaluationPlot = (entries: EvaluationEntry[], reportedCases: ReportedCases[], weeksBefore = 12): EvaluationPlot => {
    const reported = new Map(reportedCases.flatMap(item => (item.value === null ? [] : [[item.pe, item.value] as const])));
    const quantiles = new Map<string, Map<number, number>>();
    for (const entry of entries) {
        if (!quantiles.has(entry.period)) quantiles.set(entry.period, new Map());
        quantiles.get(entry.period)?.set(entry.quantile, entry.value);
    }
    const weeks = [...quantiles.entries()]
        .sort(([a], [b]) => byPeriod(a, b))
        .flatMap(([period, values]): PlotWeek[] => {
            const low = values.get(0.1);
            const median = values.get(0.5);
            const high = values.get(0.9);
            if (low === undefined || median === undefined || high === undefined) return [];
            const value = reported.get(period) ?? null;
            return [{ period, low, median, high, reported: value, inside: value !== null && value >= low && value <= high }];
        });
    const first = weeks[0]?.period;
    const before = first === undefined
        ? []
        : [...reported.entries()]
            .filter(([period]) => byPeriod(period, first) < 0)
            .sort(([a], [b]) => byPeriod(a, b))
            .slice(-weeksBefore)
            .map(([period, value]) => ({ period, reported: value }));
    return { before, weeks };
};

/** The forecast weeks where what was reported fell outside the 80% band. */
export const missedWeeks = (plot: EvaluationPlot) => plot.weeks.filter(week => week.reported !== null && !week.inside).map(week => week.period);

/** The models that have a CRPS, best (lowest) first, at most `limit` of them. */
export const metricRows = (models: ModelMetrics[], limit = 5) =>
    models
        .flatMap(item => (item.crps === null ? [] : [{ id: item.id, model: item.model, crps: item.crps, mae: item.mae }]))
        .sort((a, b) => a.crps - b.crps)
        .slice(0, limit);
