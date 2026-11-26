import type { ChapClient } from '@chap-blocks/api';
import { casesAround, CHAP_QUANTILES, CHAP_REQUESTS, CHAP_SETUP, comparePeriodIds, defineChapData, readChapData } from '@learning-material/data';
import type { PlotData, PlotWeek } from '@learning-material/session-2-practice/plots';
import saved from './data/chap.json';

// What this presentation takes from Chap Core. CHAP_REQUESTS is the shared dataset (prediction setup 2 on master,
// one province: its dataset, backtests, latest forecast and alerts; the cases are simulated). `models` of it is the
// table of the case: every backtest on the setup's dataset with its CRPS, MAE and coverage. `casePlots` adds the
// evaluation plots the case looks at. After changing a request: `pnpm snapshot presentations/session-3-practice`.

/** The baseline model of the case: seasonal shift persistence as it is. */
export const BASELINE = 'configurable_baseline_model:baseline';
/** The configured models the case draws: the one with the best CRPS, and the baseline model. */
export const PLOTTED = ['mstl_arima:laos_weekly', BASELINE] as const;
/**
 * The provinces drawn, called A and B on the slides: Chap knows them by id only. Picked to show one where the best
 * model does well and one where it forecasts too high.
 */
export const PROVINCES = ['rO2RVJWHpCe', 'vBWtCmNNnCG'] as const;
const WEEKS_BEFORE = 12;
const round = (value: number) => Number(value.toFixed(1));

/** One forecast per configured model and province, all at the last split of the setup's own backtest. */
const casePlots = async (chap: ChapClient) => {
    const setup = await chap.predictionSetups.getPredictionSetupV1CrudPredictionSetupsPredictionSetupIdGet(CHAP_SETUP);
    const own = await chap.backtests.getBacktestInfoV1CrudBacktestsBacktestIdGet(setup.backtestId);
    const splitPeriod = [...(own.splitPeriods ?? [])].sort(comparePeriodIds).at(-1);
    if (!splitPeriod) throw new Error(`casePlots: backtest ${own.id} has no split periods`);
    const all = await chap.backtests.getBacktestsV1CrudBacktestsGet(null, own.datasetId);
    const actual = await chap.backtests.getActualCasesAliasV1AnalyticsActualCasesBacktestIdGet(own.id, [...PROVINCES]);

    const plots: PlotData[] = [];
    for (const model of PLOTTED) {
        const backtest = all.filter(item => item.configuredModel?.name === model).sort((a, b) => b.id - a.id)[0];
        if (!backtest) throw new Error(`casePlots: no backtest of ${model} on dataset ${own.datasetId}`);
        const entries = await chap.backtests.getEvaluationEntriesV1AnalyticsEvaluationEntryGet(backtest.id, CHAP_QUANTILES, splitPeriod, [...PROVINCES]);
        for (const orgUnit of PROVINCES) {
            const cases = casesAround(actual.data.filter(item => item.ou === orgUnit), splitPeriod, WEEKS_BEFORE);
            const reported = new Map(cases.map(item => [item.pe, item.value]));
            const periods = [...new Set(entries.filter(entry => entry.orgUnit === orgUnit).map(entry => entry.period))].sort(comparePeriodIds);
            const weeks = periods.map((period): PlotWeek => {
                const quantile = (q: number) => {
                    const found = entries.find(entry => entry.orgUnit === orgUnit && entry.period === period && entry.quantile === q);
                    if (!found) throw new Error(`casePlots: ${model}, ${orgUnit}, ${period} has no ${q} quantile`);
                    return round(found.value);
                };
                return [period, quantile(0.1), quantile(0.25), quantile(0.5), quantile(0.75), quantile(0.9), reported.get(period) ?? null];
            });
            if (weeks.length === 0) throw new Error(`casePlots: ${model} has no forecast for ${orgUnit} at ${splitPeriod}`);
            plots.push({
                model,
                orgUnit,
                splitPeriod,
                before: cases.filter(item => comparePeriodIds(item.pe, splitPeriod) < 0).flatMap(item => (item.value == null ? [] : [[item.pe, item.value] as [string, number]])),
                weeks,
            });
        }
    }
    return {
        splitPeriod,
        /** How much the scores in the table are an average over. */
        backtest: { orgUnits: own.orgUnits?.length ?? 0, splits: own.splitPeriods?.length ?? 0 },
        plots,
    };
};

export const requests = defineChapData({
    ...CHAP_REQUESTS,
    casePlots,
});

/** What the requests above returned, typed by them: `chap.data.dataset`. Fails until `pnpm snapshot` has saved them. */
export const chap = readChapData(saved, requests);
