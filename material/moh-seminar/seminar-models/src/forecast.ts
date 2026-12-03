// One forecast from Chap, period by period: the median and the two bands for each period ahead, read from the
// quantiles Chap returns (0.1, 0.25, 0.5, 0.75, 0.9). Used by the slides that read one week of the saved forecast.

export interface QuantileEntry {
    period: string;
    quantile: number;
    value: number;
}

export interface PeriodForecast {
    /** DHIS2 period id, e.g. `2026W46`. */
    period: string;
    /** 1 for the first period of the forecast. */
    ahead: number;
    low80: number;
    low50: number;
    median: number;
    high50: number;
    high80: number;
}

const comparePeriods = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true });

/** The forecast in period order. Periods that lack one of the five quantiles are left out. */
export const forecastByPeriod = (entries: QuantileEntry[]): PeriodForecast[] => {
    const periods = new Map<string, Map<number, number>>();
    for (const entry of entries) {
        const quantiles = periods.get(entry.period) ?? new Map<number, number>();
        quantiles.set(entry.quantile, entry.value);
        periods.set(entry.period, quantiles);
    }
    return [...periods.entries()]
        .sort(([a], [b]) => comparePeriods(a, b))
        .map(([period, quantiles], index) => ({
            period,
            ahead: index + 1,
            low80: quantiles.get(0.1),
            low50: quantiles.get(0.25),
            median: quantiles.get(0.5),
            high50: quantiles.get(0.75),
            high80: quantiles.get(0.9),
        }))
        .filter((row): row is PeriodForecast => [row.low80, row.low50, row.median, row.high50, row.high80].every(value => value !== undefined));
};

/** `2026W46` as "week 46, 2026" and `202605` as "May 2026"; any other id as it is. */
export const periodName = (period: string) => {
    const week = /^(\d{4})W(\d{1,2})$/.exec(period);
    if (week) return `week ${Number(week[2])}, ${week[1]}`;
    const month = /^(\d{4})(\d{2})$/.exec(period);
    if (month) return `${new Date(Date.UTC(Number(month[1]), Number(month[2]) - 1, 1)).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' })} ${month[1]}`;
    return period;
};

/** `W46` or `May`: short enough for an axis. */
export const periodTick = (period: string) => {
    const week = /^\d{4}W(\d{1,2})$/.exec(period);
    if (week) return `W${Number(week[1])}`;
    const month = /^(\d{4})(\d{2})$/.exec(period);
    if (month) return new Date(Date.UTC(Number(month[1]), Number(month[2]) - 1, 1)).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });
    return period;
};

/** A number of cases the way it is said: one decimal below ten, whole numbers from ten. */
export const cases = (value: number) => (Math.abs(value) < 10 ? (Math.round(value * 10) / 10).toString() : Math.round(value).toString());

/** "week" for weekly period ids, "month" for monthly, else "period". */
export const periodWord = (period: string | undefined) => (period && /^\d{4}W\d{1,2}$/.test(period) ? 'week' : period && /^\d{6}$/.test(period) ? 'month' : 'period');
