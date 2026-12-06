// Model capacity: a small model that forecasts a few periods ahead from the last N values, trained by least
// squares on log cases. N is the configuration (how many numbers the model may learn); training finds their values.
// The deck runs it on the years before a held-out year, to show the fit on the training data next to the forecasts
// for the year it never saw. It is a teaching model, not one of Chap's.
import type { CaseSeries } from '@learning-material/data';
import { N_ } from '@learning-material/deck/i18n';

/** How far ahead every forecast is made, in periods. */
export const CAPACITY_HORIZON = 3;

/** The choices on the slider: how many past periods the model uses, for weekly and for monthly data. */
const WEEKLY_STEPS = [1, 2, 4, 8, 13, 26, 39, 52, 78, 104, 130, 156];
const MONTHLY_STEPS = [1, 2, 3, 4, 6, 9, 12, 18, 24, 30, 36];
/** Monthly choices for the train, validation and test grid: up to 28 past months, where it overfits without a penalty. */
const SPLIT_MONTHLY_STEPS = [1, 2, 3, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28];

/** Sine and cosine pairs in the grid's models: a smooth seasonal shape that every cell of the grid has. */
const GRID_HARMONICS = 2;

/** At least this many training rows more than the model has numbers to learn, so the fit is defined. */
const SPARE_ROWS = 20;

/**
 * How strongly the year numbers are pulled towards zero (a ridge penalty, in rows of data). A year the model has no
 * data from gets zero: an average year.
 */
const YEAR_PENALTY = 1;

const Z80 = 1.2815515655446004; // 10–90 %
const Z50 = 0.6744897501960817; // 25–75 %

export interface CapacityPoint {
    period: string;
    actual: number;
    /**
     * `train`: the fit on data the model learned from. `test`: a forecast for the held-out periods. `after`: the fit
     * on periods after the held-out ones that the model also trained on (see `fitCapacity`'s `hold`). `validation`: a
     * forecast for the year used to choose the model, before the test year (see `fitCapacitySplit`).
     */
    part: 'train' | 'validation' | 'test' | 'after';
    median: number;
    low: number;
    midLow: number;
    midHigh: number;
    high: number;
}

export interface CapacityFit {
    pastPeriods: number;
    /** Numbers the model learns: one per past period, plus a starting level, plus one per year with `yearEffect`. */
    parameters: number;
    points: CapacityPoint[];
    /** Mean absolute error of the median, in cases. */
    trainError: number;
    testError: number;
    /** Share of real values inside the 10–90 % band. */
    trainCoverage: number;
    testCoverage: number;
}

export interface CapacitySetup {
    values: number[];
    periods: string[];
    periodsPerYear: number;
    unit: 'week' | 'month';
    /** Index of the first held-out period: the last year of the series. */
    testStart: number;
    steps: number[];
}

/** What the model needs from a series, or the reason it cannot run on it (marked for translation: show it with `i18n.t`). */
export const capacitySetup = (series: CaseSeries): CapacitySetup | { problem: string } => {
    const periods = series.cases.map(point => point.period);
    const weekly = periods.length > 0 && periods.every(period => /^\d{4}W\d{1,2}$/.test(period));
    const monthly = periods.length > 0 && periods.every(period => /^\d{6}$/.test(period));
    if (!weekly && !monthly) return { problem: N_('This view needs weekly or monthly data.') };
    const periodsPerYear = weekly ? 52 : 12;
    if (periods.length < periodsPerYear * 4) return { problem: N_('This view needs at least four years of data: three to train on and one held out.') };
    const testStart = periods.length - periodsPerYear;
    const trainable = testStart - CAPACITY_HORIZON + 1;
    const steps = (weekly ? WEEKLY_STEPS : MONTHLY_STEPS).filter(step => trainable - step >= step + 1 + SPARE_ROWS);
    return { values: series.cases.map(point => point.value), periods, periodsPerYear, unit: weekly ? 'week' : 'month', testStart, steps };
};

const toLog = (value: number) => Math.log1p(Math.max(0, value));
const fromLog = (value: number) => Math.max(0, Math.expm1(value));

/**
 * Solves (XᵀX + λI) b = Xᵀy by Cholesky. λ is tiny: it only keeps the solve stable. `penalty` adds to λ for the
 * numbers that are pulled towards zero.
 */
const solve = (gram: number[][], rhs: number[], penalty: (index: number) => number = () => 0) => {
    const size = rhs.length;
    const ridge = 1e-9 * gram.reduce((sum, row, index) => sum + row[index], 0) / size;
    const lower = Array.from({ length: size }, () => new Array<number>(size).fill(0));
    for (let i = 0; i < size; i += 1) {
        for (let j = 0; j <= i; j += 1) {
            let sum = gram[i][j] + (i === j ? ridge + penalty(i) : 0);
            for (let k = 0; k < j; k += 1) sum -= lower[i][k] * lower[j][k];
            lower[i][j] = i === j ? Math.sqrt(Math.max(sum, 1e-12)) : sum / lower[j][j];
        }
    }
    const forward = new Array<number>(size).fill(0);
    for (let i = 0; i < size; i += 1) {
        let sum = rhs[i];
        for (let k = 0; k < i; k += 1) sum -= lower[i][k] * forward[k];
        forward[i] = sum / lower[i][i];
    }
    const result = new Array<number>(size).fill(0);
    for (let i = size - 1; i >= 0; i -= 1) {
        let sum = forward[i];
        for (let k = i + 1; k < size; k += 1) sum -= lower[k][i] * result[k];
        result[i] = sum / lower[i][i];
    }
    return result;
};

/**
 * Least squares on log cases for the model that uses the last `pastPeriods` values, each forecast made
 * CAPACITY_HORIZON periods ahead, trained on the periods `keep` lets in. Returns the forecast for period `t`, on the
 * log scale, the spread of the fit and how many numbers the model learned.
 *
 * With `years` (the year of every period) the model also learns one number per year: how high cases are that year,
 * pulled towards zero. A year it has no data from gets zero.
 */
const trainOn = (
    logs: number[], pastPeriods: number, keep: (t: number) => boolean, years?: string[], ridge = 0,
    season?: { harmonics: number; periodsPerYear: number },
) => {
    const first = pastPeriods + CAPACITY_HORIZON - 1;
    const yearNames = years ? [...new Set(years)] : [];
    // A seasonal shape: sine and cosine pairs over the year, as many as `season.harmonics`. The sine of the highest
    // possible pair is zero at every period, so it is left out.
    const seasonal = (t: number) => {
        const values: number[] = [];
        if (!season) return values;
        for (let k = 1; k <= season.harmonics; k += 1) {
            const angle = (2 * Math.PI * k * (t % season.periodsPerYear)) / season.periodsPerYear;
            if (2 * k !== season.periodsPerYear) values.push(Math.sin(angle));
            values.push(Math.cos(angle));
        }
        return values;
    };
    const seasonCount = seasonal(0).length;
    const yearsFrom = pastPeriods + 1 + seasonCount;
    const inputs = (t: number) => {
        const row = [1];
        for (let lag = 0; lag < pastPeriods; lag += 1) row.push(logs[t - CAPACITY_HORIZON - lag]);
        for (const value of seasonal(t)) row.push(value);
        if (years) for (const name of yearNames) row.push(name === years[t] ? 1 : 0);
        return row;
    };
    const size = yearsFrom + yearNames.length;
    const gram = Array.from({ length: size }, () => new Array<number>(size).fill(0));
    const rhs = new Array<number>(size).fill(0);
    for (let t = first; t < logs.length; t += 1) {
        if (!keep(t)) continue;
        const row = inputs(t);
        for (let i = 0; i < size; i += 1) {
            rhs[i] += row[i] * logs[t];
            for (let j = 0; j <= i; j += 1) gram[i][j] += row[i] * row[j];
        }
    }
    for (let i = 0; i < size; i += 1) for (let j = i + 1; j < size; j += 1) gram[i][j] = gram[j][i];
    // The ridge penalty pulls only the numbers for the past periods; the starting level and the seasonal shape are free.
    const weights = solve(gram, rhs, index => (index >= yearsFrom ? YEAR_PENALTY : index >= 1 && index <= pastPeriods ? ridge : 0));
    const predict = (t: number) => inputs(t).reduce((sum, value, index) => sum + value * weights[index], 0);
    // How far the fit missed on the periods it trained on, on the log scale: the width of its bands.
    let squared = 0;
    let rows = 0;
    for (let t = first; t < logs.length; t += 1) {
        if (!keep(t)) continue;
        squared += (predict(t) - logs[t]) ** 2;
        rows += 1;
    }
    // Only the years the model has data from count as learned.
    const yearsLearned = yearNames.filter((_, index) => gram[yearsFrom + index][yearsFrom + index] > 0).length;
    return { predict, spread: Math.sqrt(squared / Math.max(1, rows)), parameters: yearsFrom + yearsLearned };
};

/**
 * Trains the model that uses the last `pastPeriods` values, each forecast made CAPACITY_HORIZON periods ahead, on
 * everything before the held-out year. The band comes from how far the training fit missed, on the log scale: a model
 * that fits its training data closely is just as sure about the future.
 *
 * `hold` holds out only the periods up to `end` (an index, after `setup.testStart`). With `trainAfter` the model also
 * trains on the periods from `end` on: data from after the periods it is tested on, which a forecast never has. That
 * is data leakage, and the slide on it shows what it does to the score. Without it those periods are not used.
 *
 * With `yearEffect` the model also learns one number per year: how high cases are that year. For the held-out year
 * that number is zero, unless the model trained on later periods of the same year: then it has learned the level of
 * the year it is tested on.
 */
export const fitCapacity = (
    setup: CapacitySetup,
    pastPeriods: number,
    hold?: { end: number; trainAfter: boolean },
    { yearEffect = false }: { yearEffect?: boolean } = {},
): CapacityFit => {
    const logs = setup.values.map(toLog);
    const first = pastPeriods + CAPACITY_HORIZON - 1;
    const end = hold?.end ?? setup.values.length;
    const years = yearEffect ? setup.periods.map(period => period.slice(0, 4)) : undefined;
    const { predict, spread, parameters } = trainOn(logs, pastPeriods, t => t < setup.testStart || (Boolean(hold?.trainAfter) && t >= end), years);

    const points: CapacityPoint[] = [];
    for (let t = first; t < setup.values.length; t += 1) {
        if (t >= end && !hold?.trainAfter) break;
        const centre = predict(t);
        points.push({
            period: setup.periods[t],
            actual: setup.values[t],
            part: t < setup.testStart ? 'train' : t < end ? 'test' : 'after',
            median: fromLog(centre),
            low: fromLog(centre - Z80 * spread),
            midLow: fromLog(centre - Z50 * spread),
            midHigh: fromLog(centre + Z50 * spread),
            high: fromLog(centre + Z80 * spread),
        });
    }
    const train = points.filter(point => point.part === 'train');
    const test = points.filter(point => point.part === 'test');
    const error = (list: CapacityPoint[]) => list.reduce((sum, point) => sum + Math.abs(point.median - point.actual), 0) / list.length;
    const coverage = (list: CapacityPoint[]) => list.filter(point => point.actual >= point.low && point.actual <= point.high).length / list.length;
    return {
        pastPeriods,
        parameters,
        points,
        trainError: error(train),
        testError: error(test),
        trainCoverage: coverage(train),
        testCoverage: coverage(test),
    };
};

export interface CapacitySplitFit extends CapacityFit {
    /** Mean absolute error of the median on the validation year, in cases. */
    validationError: number;
    validationCoverage: number;
}

/** Spare training rows the grid needs beyond the numbers it learns: fewer than the slider, as the penalty steadies the fit. */
const GRID_SPARE_ROWS = 10;

/**
 * Ridge penalties for the grid, in rows of data: how strongly the numbers for the past periods are pulled towards
 * zero. Zero is plain least squares; larger values make the model rely less on any one past period.
 */
const RIDGE_PENALTIES = [0, 0.1, 0.3, 1, 3, 10, 30, 100];

/** Two settings for the train, validation and test split, and the model fitted for every pair. */
export interface CapacityGrid {
    /** Past periods used, the grid's columns. */
    steps: number[];
    /** Ridge penalties, the grid's rows (see `fitCapacitySplit`). */
    penalties: number[];
    /** `fits[row][column]`. */
    fits: CapacitySplitFit[][];
}

/**
 * Every pair of past periods and ridge penalty, each fitted with `fitCapacitySplit` with the same seasonal shape
 * (GRID_HARMONICS sine and cosine pairs). Null when the series has fewer
 * than five years: three to train on, one to validate on, one to test on.
 */
export const capacityGrid = (setup: CapacitySetup): CapacityGrid | null => {
    const validationStart = setup.testStart - setup.periodsPerYear;
    if (validationStart < setup.periodsPerYear * 3) return null;
    const trainable = validationStart - CAPACITY_HORIZON + 1;
    const steps = (setup.unit === 'month' ? SPLIT_MONTHLY_STEPS : WEEKLY_STEPS).filter(step => trainable - step >= step + 1 + GRID_SPARE_ROWS);
    const fits = RIDGE_PENALTIES.map(ridge => steps.map(step => fitCapacitySplit(setup, step, ridge, GRID_HARMONICS)));
    return { steps, penalties: RIDGE_PENALTIES, fits };
};

/**
 * A train, validation and test split: the model trains on the years before the last two, forecasts the second-last
 * year (validation: where the settings are chosen) and the last year (test: how well the chosen model does on a year
 * that played no part in training or choosing). It is not trained again on the validation year, so the two forecasts
 * come from the same model and differ only in the year they are for. `ridge` pulls the numbers for the past periods
 * towards zero (ridge regression), in rows of data. `harmonics` adds a seasonal shape of that many sine and cosine
 * pairs over the year. The starting level and the seasonal shape are not pulled.
 */
export const fitCapacitySplit = (setup: CapacitySetup, pastPeriods: number, ridge = 0, harmonics = 0): CapacitySplitFit => {
    const logs = setup.values.map(toLog);
    const validationStart = setup.testStart - setup.periodsPerYear;
    const season = harmonics > 0 ? { harmonics, periodsPerYear: setup.periodsPerYear } : undefined;
    const { predict, spread, parameters } = trainOn(logs, pastPeriods, t => t < validationStart, undefined, ridge, season);
    const points: CapacityPoint[] = [];
    for (let t = pastPeriods + CAPACITY_HORIZON - 1; t < setup.values.length; t += 1) {
        const centre = predict(t);
        points.push({
            period: setup.periods[t],
            actual: setup.values[t],
            part: t < validationStart ? 'train' : t < setup.testStart ? 'validation' : 'test',
            median: fromLog(centre),
            low: fromLog(centre - Z80 * spread),
            midLow: fromLog(centre - Z50 * spread),
            midHigh: fromLog(centre + Z50 * spread),
            high: fromLog(centre + Z80 * spread),
        });
    }
    const of = (part: CapacityPoint['part']) => points.filter(point => point.part === part);
    const error = (list: CapacityPoint[]) => list.reduce((sum, point) => sum + Math.abs(point.median - point.actual), 0) / list.length;
    const coverage = (list: CapacityPoint[]) => list.filter(point => point.actual >= point.low && point.actual <= point.high).length / list.length;
    return {
        pastPeriods,
        parameters,
        points,
        trainError: error(of('train')),
        validationError: error(of('validation')),
        testError: error(of('test')),
        trainCoverage: coverage(of('train')),
        validationCoverage: coverage(of('validation')),
        testCoverage: coverage(of('test')),
    };
};
