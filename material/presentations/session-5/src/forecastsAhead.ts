import type { HighChartsData } from '@chap-blocks/ui';
import { week } from './progress';

// What the workbook's evaluation plot draws, from /quiz-api/progress/evaluation (server/quiz-api/progress.ts).

/** One forecast: the week it is for, the week its split started, and its 10, 25, 50, 75 and 90% quantiles. */
export type ForecastRow = [period: string, split: string, q10: number, q25: number, q50: number, q75: number, q90: number];

export interface EvaluationPlotData {
    label: string;
    orgUnits: { id: string; name: string }[];
    orgUnit: string | null;
    evaluations: { name: string; model: string; horizon: number | null; forecasts: ForecastRow[] }[];
    reported: [period: string, value: number | null][];
}

/** Weeks of reported cases shown before the first forecast, so the season the models forecast into is visible. */
export const CONTEXT_WEEKS = 26;

const sortable = (period: string) => week(period) ?? period;

/** Each forecast with its lead: how many weeks before the week it is for it was made, 1 for the split's first week. */
const withLeads = (forecasts: ForecastRow[]) => {
    const bySplit = new Map<string, ForecastRow[]>();
    for (const row of forecasts) bySplit.set(row[1], [...bySplit.get(row[1]) ?? [], row]);
    return [...bySplit.values()].flatMap(rows => [...rows]
        .sort((a, b) => sortable(a[0]).localeCompare(sortable(b[0])))
        .map((row, index) => ({ row, lead: index + 1 })));
};

/**
 * For each week, the forecast made the most weeks before it, at most `notice` weeks: one forecast a week, from the
 * splits joined. With a step of 1 between splits every week has one made exactly `notice` weeks before; with a larger
 * step, the weeks between have only shorter ones.
 */
const pick = (forecasts: ForecastRow[], notice: number) => {
    const picked = new Map<string, { row: ForecastRow; lead: number }>();
    for (const item of withLeads(forecasts)) {
        const week = sortable(item.row[0]);
        if (item.lead <= notice && item.lead > (picked.get(week)?.lead ?? 0)) picked.set(week, item);
    }
    // The line starts at the first week forecast the full notice before, not with the shorter leads of the first split.
    const start = [...picked].filter(([, item]) => item.lead === notice).map(([week]) => week).sort()[0];
    return new Map([...picked].filter(([week]) => start !== undefined && week >= start).map(([week, { row }]) => [week, row]));
};

/** The weeks from the first to the last that are in `weeks`, as the reported data has them: a gap is a week missing. */
const hasGap = (reported: string[], weeks: Set<string>) => {
    const inside = reported.filter(week => week >= [...weeks].sort()[0] && week <= [...weeks].sort().at(-1)!);
    return inside.some(week => !weeks.has(week));
};

/** The weeks of notice the plot can show without gaps in a model's line: with a step of 1, every one up to the horizon. */
export const noticeOptions = (plot: EvaluationPlotData) => {
    const reported = plot.reported.map(([period]) => sortable(period));
    const horizon = Math.max(0, ...plot.evaluations.map(evaluation => evaluation.horizon ?? 0));
    return Array.from({ length: horizon }, (_, index) => index + 1).filter(notice => plot.evaluations.every(evaluation => {
        const weeks = new Set(pick(evaluation.forecasts, notice).keys());
        return weeks.size > 0 && !hasGap(reported, weeks);
    }));
};

/**
 * Each model's forecasts made `notice` weeks before the week they are for, one from each split, joined into one line
 * and band over the evaluated weeks, with what was reported. The Modeling App shows one split at a time; joined, the
 * plot shows how well a model forecast with that much notice across the whole evaluation.
 */
export const weeksAhead = (plot: EvaluationPlotData, notice: number, context = CONTEXT_WEEKS): { periods: string[]; models: { model: string; data: HighChartsData }[] } | null => {
    const models = plot.evaluations.map(evaluation => ({ model: evaluation.model, picked: pick(evaluation.forecasts, notice) }));
    const forecastWeeks = models.flatMap(({ picked }) => [...picked.keys()]).sort();
    const reported = [...plot.reported].sort((a, b) => sortable(a[0]).localeCompare(sortable(b[0])));
    if (!forecastWeeks.length || !reported.length) return null;
    const first = reported.findIndex(([period]) => sortable(period) >= forecastWeeks[0]);
    const end = reported.findIndex(([period]) => sortable(period) > forecastWeeks.at(-1)!);
    const last = (end === -1 ? reported.length : end) - 1;
    if (first === -1 || last < first) return null;
    const window = reported.slice(Math.max(0, first - context), last + 1);
    const periods = window.map(([period]) => period);
    return {
        periods,
        models: models.map(({ model, picked }) => {
            const rows = window.map(([period]) => picked.get(sortable(period)) ?? null);
            return {
                model,
                data: {
                    periods,
                    realValues: window.map(([, value]) => value),
                    averages: rows.map(row => row ? [row[4]] : null),
                    ranges: rows.map(row => row ? [row[2], row[6]] : null),
                    midranges: rows.map(row => row ? [row[3], row[5]] : null),
                },
            };
        }),
    };
};

/** The largest value any model's band or the reported cases reach, so every model is drawn on the same scale. */
export const sharedMaxY = (models: { data: HighChartsData }[]) => Math.max(0, ...models.flatMap(({ data }) => [
    ...(data.realValues ?? []).map(value => value ?? 0),
    ...data.ranges.map(range => range?.[1] ?? 0),
]));
