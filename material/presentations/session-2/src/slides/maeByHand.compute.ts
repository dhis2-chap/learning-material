import { comparePeriodIds } from '@learning-material/data';

/** One forecast week, rounded as the slide shows it, so each row adds up as written: error = |middle − reported|. */
export interface MaeRow {
    period: string;
    /** The forecast's middle line (its 0.5 quantile, the median), to one decimal. */
    middle: number;
    reported: number;
    /** How far off the middle line was, as a positive number, to one decimal. */
    error: number;
}

export interface MaeWorkedOut {
    rows: MaeRow[];
    /** The sum of the row errors as shown. */
    total: number;
    /** `total` divided by the number of rows: MAE worked out from the rounded numbers. */
    mae: number;
    /** MAE from the unrounded median, as Chap computes it. Agrees with `mae` to within 0.05. */
    exactMae: number;
}

const oneDecimal = (value: number) => Math.round(value * 10) / 10;

/**
 * MAE for one org unit and one forecast, worked out the way Chap does it (chap_core/assessment/metrics: the absolute
 * error of the median of the forecast, then the plain mean). Weeks with nothing reported are left out, as in Chap.
 */
export const workOutMae = (
    entries: { orgUnit: string; period: string; quantile: number; value: number }[],
    actualCases: { pe: string; value: number | null }[],
    orgUnit?: string,
): MaeWorkedOut => {
    const reported = new Map(actualCases.flatMap(item => (item.value == null ? [] : [[item.pe, item.value] as const])));
    const medians = entries
        .filter(entry => entry.quantile === 0.5 && (orgUnit === undefined || entry.orgUnit === orgUnit))
        .filter(entry => reported.has(entry.period))
        .sort((a, b) => comparePeriodIds(a.period, b.period));
    const rows = medians.map(({ period, value }) => {
        const middle = oneDecimal(value);
        const real = reported.get(period)!;
        return { period, middle, reported: real, error: oneDecimal(Math.abs(middle - real)) };
    });
    const total = oneDecimal(rows.reduce((sum, row) => sum + row.error, 0));
    const exact = medians.map(({ period, value }) => Math.abs(value - reported.get(period)!));
    return {
        rows,
        total,
        mae: rows.length ? total / rows.length : Number.NaN,
        exactMae: exact.length ? exact.reduce((sum, value) => sum + value, 0) / exact.length : Number.NaN,
    };
};

/** MAE of a forecast given as weeks with their median and what was reported (the invented forecast of the recap). */
export const maeOfWeeks = (weeks: { week: number; median: number; reported: number }[]) => workOutMae(
    weeks.map(week => ({ orgUnit: '', period: String(week.week), quantile: 0.5, value: week.median })),
    weeks.map(week => ({ pe: String(week.week), value: week.reported })),
);
