// Model capacity: a small model that forecasts a few periods ahead from the last N values, trained by least
// squares on log cases. N is the configuration (how many numbers the model may learn); training finds their values.
// The deck runs it on the years before a held-out year, to show the fit on the training data next to the forecasts
// for the year it never saw. It is a teaching model, not one of Chap's.
import type { CaseSeries } from '@learning-material/data';

/** How far ahead every forecast is made, in periods. */
export const CAPACITY_HORIZON = 3;

/** The choices on the slider: how many past periods the model uses, for weekly and for monthly data. */
const WEEKLY_STEPS = [1, 2, 4, 8, 13, 26, 39, 52, 78, 104, 130, 156];
const MONTHLY_STEPS = [1, 2, 3, 4, 6, 9, 12, 18, 24, 30, 36];

/** At least this many training rows more than the model has numbers to learn, so the fit is defined. */
const SPARE_ROWS = 20;

const Z80 = 1.2815515655446004; // 10–90 %
const Z50 = 0.6744897501960817; // 25–75 %

export interface CapacityPoint {
    period: string;
    actual: number;
    /** `train`: the fit on data the model learned from. `test`: a forecast for the held-out year. */
    part: 'train' | 'test';
    median: number;
    low: number;
    midLow: number;
    midHigh: number;
    high: number;
}

export interface CapacityFit {
    pastPeriods: number;
    /** Numbers the model learns: one per past period, plus a starting level. */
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

/** What the model needs from a series, or the reason it cannot run on it. */
export const capacitySetup = (series: CaseSeries): CapacitySetup | { problem: string } => {
    const periods = series.cases.map(point => point.period);
    const weekly = periods.length > 0 && periods.every(period => /^\d{4}W\d{1,2}$/.test(period));
    const monthly = periods.length > 0 && periods.every(period => /^\d{6}$/.test(period));
    if (!weekly && !monthly) return { problem: 'This view needs weekly or monthly data.' };
    const periodsPerYear = weekly ? 52 : 12;
    if (periods.length < periodsPerYear * 4) return { problem: 'This view needs at least four years of data: three to train on and one held out.' };
    const testStart = periods.length - periodsPerYear;
    const trainable = testStart - CAPACITY_HORIZON + 1;
    const steps = (weekly ? WEEKLY_STEPS : MONTHLY_STEPS).filter(step => trainable - step >= step + 1 + SPARE_ROWS);
    return { values: series.cases.map(point => point.value), periods, periodsPerYear, unit: weekly ? 'week' : 'month', testStart, steps };
};

const toLog = (value: number) => Math.log1p(Math.max(0, value));
const fromLog = (value: number) => Math.max(0, Math.expm1(value));

/** Solves (XᵀX + λI) b = Xᵀy by Cholesky. λ is tiny: it only keeps the solve stable. */
const solve = (gram: number[][], rhs: number[]) => {
    const size = rhs.length;
    const ridge = 1e-9 * gram.reduce((sum, row, index) => sum + row[index], 0) / size;
    const lower = Array.from({ length: size }, () => new Array<number>(size).fill(0));
    for (let i = 0; i < size; i += 1) {
        for (let j = 0; j <= i; j += 1) {
            let sum = gram[i][j] + (i === j ? ridge : 0);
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
 * Trains the model that uses the last `pastPeriods` values, each forecast made CAPACITY_HORIZON periods ahead, on
 * everything before the held-out year. The band comes from how far the training fit missed, on the log scale: a model
 * that fits its training data closely is just as sure about the future.
 */
export const fitCapacity = (setup: CapacitySetup, pastPeriods: number): CapacityFit => {
    const logs = setup.values.map(toLog);
    const first = pastPeriods + CAPACITY_HORIZON - 1;
    const inputs = (t: number) => {
        const row = [1];
        for (let lag = 0; lag < pastPeriods; lag += 1) row.push(logs[t - CAPACITY_HORIZON - lag]);
        return row;
    };
    const size = pastPeriods + 1;
    const gram = Array.from({ length: size }, () => new Array<number>(size).fill(0));
    const rhs = new Array<number>(size).fill(0);
    for (let t = first; t < setup.testStart; t += 1) {
        const row = inputs(t);
        for (let i = 0; i < size; i += 1) {
            rhs[i] += row[i] * logs[t];
            for (let j = 0; j <= i; j += 1) gram[i][j] += row[i] * row[j];
        }
    }
    for (let i = 0; i < size; i += 1) for (let j = i + 1; j < size; j += 1) gram[i][j] = gram[j][i];
    const weights = solve(gram, rhs);
    const predict = (t: number) => inputs(t).reduce((sum, value, index) => sum + value * weights[index], 0);

    let squared = 0;
    for (let t = first; t < setup.testStart; t += 1) squared += (predict(t) - logs[t]) ** 2;
    const spread = Math.sqrt(squared / (setup.testStart - first));

    const points: CapacityPoint[] = [];
    for (let t = first; t < setup.values.length; t += 1) {
        const centre = predict(t);
        points.push({
            period: setup.periods[t],
            actual: setup.values[t],
            part: t < setup.testStart ? 'train' : 'test',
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
        parameters: size,
        points,
        trainError: error(train),
        testError: error(test),
        trainCoverage: coverage(train),
        testCoverage: coverage(test),
    };
};
