import { solve } from '@learning-material/seminar-statistics/regression';
import saved from './data/malawi-months.json';
import { N_ } from '@learning-material/deck/i18n';

// Every number the slides name, worked out once from the data saved with this presentation
// (data/malawi-months.json): the cases, population, rainfall and temperature of each district of Malawi in each month,
// from the public repository dhis2/climate-health-data (folder mwi, at the commit in the file's `source`; its
// `credits` and `processing` say where each column comes from). Here every district and month is one point, and the
// same linear regression as in the session before is fitted to all of them.

export const COUNTRY_NAME = saved.country;
export const PERIODS = saved.periods;
export const DISTRICTS = saved.districts.map(district => district.name);
const yearOf = (time: number) => Number(PERIODS[time].slice(0, 4));
const monthOf = (time: number) => Number(PERIODS[time].slice(5));
/** Cases per 1,000 people, for each district and month. */
export const INCIDENCE = saved.districts.map(district => district.cases.map((cases, time) => (cases / district.population[time]) * 1000));

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const mean = (values: number[]) => sum(values) / values.length;

/** The weather of the one, two and three months before, and the incidence one, three and twelve months before. */
const CLIMATE_LAGS = [1, 2, 3];
/** The first year: the first twelve months of the data are only used as "the months before". */
const START = 12;
export const ROWS = saved.districts.flatMap((district, at) => PERIODS.slice(START).map((_, index) => {
    const time = index + START;
    return {
        district: at,
        time,
        year: yearOf(time),
        month: monthOf(time),
        incidence: INCIDENCE[at][time],
        climate: [...CLIMATE_LAGS.map(lag => district.rainfall[time - lag]), ...CLIMATE_LAGS.map(lag => district.temperature[time - lag])],
        lastMonth: INCIDENCE[at][time - 1],
        threeMonthsAgo: INCIDENCE[at][time - 3],
        lastYear: INCIDENCE[at][time - 12],
    };
}));
export type Row = (typeof ROWS)[number];
export const YEARS = [...new Set(ROWS.map(row => row.year))];
export const POINTS = ROWS.length;

// Linear regression ---------------------------------------------------------------------------------------------------
// A model is a list of columns for each row, given as [column, value] pairs, so that a level for each district, month
// and year (one column each, 1 for the row's own) costs nothing. The sums the fit needs are kept for each held-out
// group, so that leaving a group out is a subtraction and not a pass over all the rows again. A very small ridge
// keeps the equations solvable when a level has no rows in the training data (a year left out): such a level gets
// the average of the levels that were trained.
type Columns = [number, number][];
type Model = { name: string; size: number; columns: (row: Row) => Columns };
const climateScale = CLIMATE_LAGS.concat(CLIMATE_LAGS).map((_, column) => {
    const values = ROWS.map(row => row.climate[column]);
    const middle = mean(values);
    return { middle, spread: Math.sqrt(mean(values.map(value => (value - middle) ** 2))) };
});
const climateColumns = (row: Row): Columns => row.climate.map((value, column) => [1 + column, (value - climateScale[column].middle) / climateScale[column].spread]);
const CLIMATE_SIZE = 1 + climateScale.length;

/** Rainfall and temperature of the three months before. */
export const CLIMATE_MODEL: Model = { name: 'Rainfall and temperature', size: CLIMATE_SIZE, columns: row => [[0, 1], ...climateColumns(row)] };
/** The same, with a level for each district, each month of the year and each year. */
export const LEVELS_MODEL: Model = {
    name: 'With a level for each district, month and year',
    size: CLIMATE_SIZE + DISTRICTS.length + 12 + YEARS.length,
    columns: row => [
        [0, 1], ...climateColumns(row),
        [CLIMATE_SIZE + row.district, 1],
        [CLIMATE_SIZE + DISTRICTS.length + row.month - 1, 1],
        [CLIMATE_SIZE + DISTRICTS.length + 12 + YEARS.indexOf(row.year), 1],
    ],
};
/** Nothing but the incidence of the month before. */
export const LAST_MONTH_MODEL: Model = { name: 'The incidence of the month before', size: 2, columns: row => [[0, 1], [1, row.lastMonth / 10]] };

const RIDGE = 1e-6;
type Sums = { xtx: number[][]; xty: number[]; count: number; total: number };
const noSums = (size: number): Sums => ({ xtx: Array.from({ length: size }, () => Array.from({ length: size }, () => 0)), xty: Array.from({ length: size }, () => 0), count: 0, total: 0 });
const addRow = (sums: Sums, columns: Columns, outcome: number) => {
    for (const [a, x] of columns) {
        sums.xty[a] += x * outcome;
        for (const [b, other] of columns) sums.xtx[a][b] += x * other;
    }
    sums.count += 1;
    sums.total += outcome;
};
const weightsOf = (all: Sums, left?: Sums) => {
    const matrix = all.xtx.map((row, a) => row.map((value, b) => value - (left?.xtx[a][b] ?? 0) + (a === b && a > 0 ? RIDGE : 0)));
    return solve(matrix, all.xty.map((value, a) => value - (left?.xty[a] ?? 0)));
};
const predicted = (weights: number[], columns: Columns) => sum(columns.map(([column, value]) => weights[column] * value));

/** The model fitted to all the rows: what it predicts for each, and its R squared on the data it was trained on. */
export const fitted = (model: Model, rows = ROWS) => {
    const sums = noSums(model.size);
    const columns = rows.map(model.columns);
    rows.forEach((row, index) => addRow(sums, columns[index], row.incidence));
    const weights = weightsOf(sums);
    const predictions = columns.map(item => predicted(weights, item));
    const middle = sums.total / sums.count;
    const r2 = 1 - sum(rows.map((row, index) => (row.incidence - predictions[index]) ** 2)) / sum(rows.map(row => (row.incidence - middle) ** 2));
    return { predictions, r2 };
};

/**
 * R squared on rows the model was not trained on. The rows are split into groups; each group is predicted by the
 * model fitted without it, and compared with guessing the mean of the rows it was fitted to. With `judged`, only
 * those groups are predicted (the others are only ever training data).
 */
export const heldOut = (model: Model, groupOf: (row: Row) => number, judged?: number[], rows = ROWS) => {
    const all = noSums(model.size);
    const groups = new Map<number, { sums: Sums; rows: { columns: Columns; outcome: number }[] }>();
    for (const row of rows) {
        const columns = model.columns(row);
        const key = groupOf(row);
        if (!groups.has(key)) groups.set(key, { sums: noSums(model.size), rows: [] });
        const group = groups.get(key)!;
        addRow(all, columns, row.incidence);
        addRow(group.sums, columns, row.incidence);
        group.rows.push({ columns, outcome: row.incidence });
    }
    let [missed, guessed] = [0, 0];
    for (const [key, group] of groups) {
        if (judged && !judged.includes(key)) continue;
        const weights = weightsOf(all, group.sums);
        const guess = (all.total - group.sums.total) / (all.count - group.sums.count);
        for (const row of group.rows) {
            missed += (row.outcome - predicted(weights, row.columns)) ** 2;
            guessed += (row.outcome - guess) ** 2;
        }
    }
    return 1 - missed / guessed;
};

/** A small seeded random number generator (mulberry32), so the random folds are the same every time. */
const seeded = (seed: number) => {
    let state = seed;
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};
export const FOLDS = 10;
const random = seeded(11);
const foldOf = new Map(ROWS.map(row => [row, Math.floor(random() * FOLDS)]));
/** The first year that is forecast when the data is split in time: the model is fitted to the years before it. */
export const SPLIT_YEAR = 2018;

/** Four ways to hold data out, from the one that is easiest for the model to the ones that ask more of it. */
export const SCHEMES = [
    { key: 'random', name: N_('Random months'), detail: `${FOLDS} random folds of district-months`, score: (model: Model) => heldOut(model, row => foldOf.get(row)!) },
    { key: 'years', name: N_('Whole years'), detail: 'one year at a time, all districts', score: (model: Model) => heldOut(model, row => row.year) },
    { key: 'forward', name: `${SPLIT_YEAR} onwards`, detail: `fitted to the years before ${SPLIT_YEAR}`, score: (model: Model) => heldOut(model, row => (row.year < SPLIT_YEAR ? 0 : 1), [1]) },
    { key: 'districts', name: N_('Whole districts'), detail: 'one district at a time, all years', score: (model: Model) => heldOut(model, row => row.district) },
] as const;
const scored = (model: Model) => ({ model: model.name, trained: fitted(model).r2, schemes: SCHEMES.map(scheme => ({ key: scheme.key, name: scheme.name, detail: scheme.detail, r2: scheme.score(model) })) });
export const CLIMATE_SCORES = scored(CLIMATE_MODEL);
export const LEVELS_SCORES = scored(LEVELS_MODEL);
export const LAST_MONTH_SCORES = scored(LAST_MONTH_MODEL);

// The errors of the climate model, district by district in the order of time ------------------------------------------
const climateFit = fitted(CLIMATE_MODEL);
export const CLIMATE_PREDICTIONS = climateFit.predictions;
/** The errors (reported minus predicted) of each district, month by month. */
export const ERRORS = DISTRICTS.map((_, at) => ROWS.flatMap((row, index) => (row.district === at ? [{ time: row.time, year: row.year + (row.month - 0.5) / 12, error: row.incidence - CLIMATE_PREDICTIONS[index] }] : [])));
const nextMonthCorrelation = (errors: number[][]) =>
    sum(errors.map(series => sum(series.slice(1).map((value, index) => value * series[index])))) / sum(errors.map(series => sum(series.slice(1).map(value => value ** 2))));
/** How alike the errors of one month and the next are, in the same district: 0 if they were independent, 1 if the same. */
export const ERROR_CORRELATION = nextMonthCorrelation(ERRORS.map(series => series.map(item => item.error)));
/** The same after taking each district's average error away, so that a district that is always above the line does not count. */
export const ERROR_CORRELATION_WITHIN = nextMonthCorrelation(ERRORS.map((series) => {
    const middle = mean(series.map(item => item.error));
    return series.map(item => item.error - middle);
}));
export const EXAMPLE_DISTRICT = 'Mzimba';
export const EXAMPLE = DISTRICTS.indexOf(EXAMPLE_DISTRICT);
export const EXAMPLE_SERIES = INCIDENCE[EXAMPLE].map((incidence, time) => ({ year: yearOf(time) + (monthOf(time) - 0.5) / 12, incidence }));

// Baseline models: a simple rule from the district's own earlier incidence ---------------------------------------------
/** R squared from `SPLIT_YEAR` onwards of a simple rule, against guessing the mean of all districts in the years before. */
const naive = (pick: (row: Row) => number) => {
    const guess = mean(ROWS.filter(row => row.year < SPLIT_YEAR).map(row => row.incidence));
    const later = ROWS.filter(row => row.year >= SPLIT_YEAR);
    return 1 - sum(later.map(row => (row.incidence - pick(row)) ** 2)) / sum(later.map(row => (row.incidence - guess) ** 2));
};
const forward = (scores: ReturnType<typeof scored>) => scores.schemes.find(scheme => scheme.key === 'forward')!.r2;
/** The mean of each district in the years before `SPLIT_YEAR`. */
const districtMeans = DISTRICTS.map((_, at) => mean(ROWS.filter(row => row.district === at && row.year < SPLIT_YEAR).map(row => row.incidence)));
/** Everything judged the same way: on the months from `SPLIT_YEAR` onwards, against the same guess. */
export const REFERENCES = [
    { name: N_('Weather only'), kind: 'model', r2: forward(CLIMATE_SCORES) },
    { name: N_('With levels'), kind: 'model', r2: forward(LEVELS_SCORES) },
    { name: N_('District mean'), kind: 'baseline', r2: naive(row => districtMeans[row.district]) },
    { name: N_('A year before'), kind: 'baseline', r2: naive(row => row.lastYear) },
    { name: N_('A month before'), kind: 'baseline', r2: naive(row => row.lastMonth) },
] as const;
/** "A month before" when the newest value known is three months old. */
export const THREE_MONTHS_OLD = naive(row => row.threeMonthsAgo);

export const two = (value: number) => value.toFixed(2);
export const one = (value: number) => value.toFixed(1);
export const count = (value: number) => Math.round(value).toLocaleString('en');
