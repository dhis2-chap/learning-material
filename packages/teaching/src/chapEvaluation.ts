import type { EvaluationForSplitPoint, EvaluationPerOrgUnit } from '@chap-blocks/ui';
import type { CaseSeries, MonthlyCases } from '@learning-material/data';
import { BACKTEST_HORIZON, TEST_YEARS, backtest, toResultPlotData, type BacktestPoint } from './backtest';
import { baselineById, type BaselineId } from './baselines';

/**
 * The months the plot shows: the year before the test year, for context, and the test year itself.
 * Periods that are not monthly (YYYYMM) do not match and are left out.
 */
export const evaluationWindow = (cases: MonthlyCases[], testYear: string): MonthlyCases[] =>
    cases.filter(point => /^\d{6}$/.test(point.period) && point.period >= `${Number(testYear) - 1}01` && point.period <= `${testYear}12`);

/** True when every split month is in the data with at least one month of training before it. */
export const canBacktest = (cases: MonthlyCases[], splits: string[]) =>
    splits.every(split => cases.findIndex(point => point.period === split) >= 1);

/**
 * One teaching backtest in the shape the Chap modeling app hands to its evaluation plots: one split point,
 * one location, one model. Returns null when the data cannot be backtested for that year.
 */
export const toChapEvaluation = (data: CaseSeries, baseline: BaselineId, testYear: string): EvaluationForSplitPoint | null => {
    const test = TEST_YEARS.find(item => item.year === testYear);
    if (!test || !canBacktest(data.cases, test.splits)) return null;
    const points: BacktestPoint[] = backtest(data.cases, baselineById(baseline).forecast, test.splits, BACKTEST_HORIZON);
    const window = evaluationWindow(data.cases, testYear);
    const orgUnit: EvaluationPerOrgUnit = {
        orgUnitId: data.id,
        orgUnitName: data.name,
        models: [{ modelName: baselineById(baseline).name, data: toResultPlotData(window, points) }],
    };
    return { splitPoint: test.splits[0], evaluation: [orgUnit] };
};
