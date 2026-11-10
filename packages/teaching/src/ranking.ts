import type { DistrictSeries } from '@learning-material/data';
import { backtest } from './backtest';
import type { Forecaster } from './baselines';

/**
 * The org unit ranking metric from chap-core (`chap_core/assessment/metrics/org_unit_ranking.py`, PR #873): the
 * Spearman rank correlation between forecast and real incidence across org units, for each forecast month and
 * horizon, then averaged. Incidence is the median forecast and the real cases divided by the org unit's population,
 * so a large org unit does not rank high just by being large; org units without a population are left out.
 * 1: the forecast puts the org units in the right order. 0: no better than random. -1: the order reversed. Only the
 * order counts, not how close the numbers are.
 */

/** The deck shows incidence as cases per this many people. The ranking does not depend on it. */
export const INCIDENCE_PER = 10_000;

/** 1-based ranks, ties sharing their average rank, as pandas' `rank()` (Spearman in `corr(method='spearman')`). */
export const ranks = (values: number[]): number[] => {
    const order = values.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value);
    const result = new Array<number>(values.length);
    for (let start = 0; start < order.length;) {
        let end = start;
        while (end + 1 < order.length && order[end + 1].value === order[start].value) end += 1;
        const average = (start + end) / 2 + 1;
        for (let position = start; position <= end; position += 1) result[order[position].index] = average;
        start = end + 1;
    }
    return result;
};

const pearson = (x: number[], y: number[]) => {
    const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
    const mx = mean(x);
    const my = mean(y);
    const covariance = x.reduce((sum, value, index) => sum + (value - mx) * (y[index] - my), 0);
    const spread = Math.sqrt(x.reduce((sum, value) => sum + (value - mx) ** 2, 0) * y.reduce((sum, value) => sum + (value - my) ** 2, 0));
    return spread === 0 ? Number.NaN : covariance / spread;
};

/** Spearman rank correlation. NaN with fewer than two values or when one side has no spread, as pandas gives. */
export const spearman = (x: number[], y: number[]) => (x.length < 2 ? Number.NaN : pearson(ranks(x), ranks(y)));

export interface DistrictForecast {
    id: string;
    name: string;
    /** The median forecast for the target month, in cases. */
    forecast: number;
    observed: number;
    population: number;
    /** Forecast and real cases per INCIDENCE_PER people: what the ranking orders. */
    forecastIncidence: number;
    observedIncidence: number;
}

export interface RankedMonth {
    period: string;
    /** Months ahead of the last month seen. */
    horizon: number;
    districts: DistrictForecast[];
    /** The metric for this month and horizon. */
    correlation: number;
}

/** One forecast per district from `lastSeen`, `horizon` months ahead, ranked month by month. */
export const rankForecasts = (districts: DistrictSeries[], forecast: Forecaster, lastSeen: string, horizon: number): RankedMonth[] => {
    const perDistrict = districts.filter(district => district.population > 0).flatMap((district) => {
        const index = district.cases.findIndex(point => point.period === lastSeen);
        if (index < 1 || index + 1 >= district.cases.length) return [];
        return [{ district, points: backtest(district.cases, forecast, [district.cases[index + 1].period], horizon) }];
    });
    const months = perDistrict[0]?.points.map(point => point.period) ?? [];
    return months.map((period, step) => {
        const rows = perDistrict.flatMap(({ district, points }) =>
            points[step]?.period === period
                ? [{
                    id: district.id,
                    name: district.name,
                    forecast: points[step].forecast.median,
                    observed: points[step].observed,
                    population: district.population,
                    forecastIncidence: (points[step].forecast.median / district.population) * INCIDENCE_PER,
                    observedIncidence: (points[step].observed / district.population) * INCIDENCE_PER,
                }]
                : [],
        );
        const correlation = spearman(rows.map(row => row.forecastIncidence), rows.map(row => row.observedIncidence));
        return { period, horizon: step + 1, districts: rows, correlation };
    });
};

/** The metric over the months: the mean of the defined correlations, as chap-core's MEAN aggregation (NaN skipped). */
export const meanCorrelation = (months: RankedMonth[]) => {
    const defined = months.map(month => month.correlation).filter(Number.isFinite);
    return defined.length ? defined.reduce((sum, value) => sum + value, 0) / defined.length : Number.NaN;
};
