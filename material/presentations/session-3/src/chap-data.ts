import type { ChapClient } from '@chap-blocks/api';
import { casesAround, CHAP_ORG_UNIT, CHAP_QUANTILES, CHAP_REQUESTS, CHAP_SETUP, comparePeriodIds, defineChapData, readChapData } from '@learning-material/data';
import saved from './data/chap.json';

// What this presentation takes from Chap Core. CHAP_REQUESTS is the shared dataset (prediction setup 2 on master,
// one province: its dataset, backtests, latest forecast and alerts; the cases are simulated), which the slide library
// reads. Add a named request per extra thing a slide shows, cut down to what the slide uses (recipes: AGENTS.md,
// "Chap data"), then run `pnpm snapshot presentations/session-3`.

/**
 * Four configurations of the configurable baseline model that have a backtest on the setup's dataset. They make the
 * same median forecast and differ only in how wide the band around it is, from no band at all to a wide one.
 */
const SAME_MEDIAN = ['configurable_baseline_model:point', 'configurable_baseline_model:narrow', 'configurable_baseline_model:baseline', 'configurable_baseline_model:wide'];
const WEEKS_BEFORE_SPLIT = 12;
const round = (value: number, digits: number) => Number(value.toFixed(digits));

/**
 * For 'Four forecasts with the same median and different bands': each configuration's MAE, CRPS and coverage over its whole backtest, and its
 * forecast (median, 50% and 80% band) at the last split the four share, for the province, with what was reported.
 */
const sameMedian = async (chap: ChapClient) => {
    const setup = await chap.predictionSetups.getPredictionSetupV1CrudPredictionSetupsPredictionSetupIdGet(CHAP_SETUP);
    const { datasetId } = await chap.backtests.getBacktestInfoV1CrudBacktestsBacktestIdGet(setup.backtestId);
    const all = await chap.backtests.getBacktestsV1CrudBacktestsGet(null, datasetId);
    const backtests = SAME_MEDIAN.map(name => {
        const found = all.filter(item => item.configuredModel?.name === name).sort((a, b) => b.id - a.id)[0];
        if (!found) throw new Error(`sameMedian: no backtest of ${name} on dataset ${datasetId}`);
        return found;
    });
    const infos = await Promise.all(backtests.map(item => chap.backtests.getBacktestInfoV1CrudBacktestsBacktestIdGet(item.id)));
    const splitPeriod = [...(infos[0].splitPeriods ?? [])].sort(comparePeriodIds).at(-1);
    if (!splitPeriod || infos.some(info => !info.splitPeriods?.includes(splitPeriod))) throw new Error('sameMedian: the backtests do not share their last split');
    const [actual, ...entries] = await Promise.all([
        chap.backtests.getActualCasesAliasV1AnalyticsActualCasesBacktestIdGet(backtests[0].id, [CHAP_ORG_UNIT]),
        ...backtests.map(item => chap.backtests.getEvaluationEntriesV1AnalyticsEvaluationEntryGet(item.id, CHAP_QUANTILES, splitPeriod, [CHAP_ORG_UNIT])),
    ]);
    return {
        splitPeriod,
        splits: infos[0].splitPeriods?.length ?? null,
        orgUnits: infos[0].orgUnits?.length ?? null,
        configurations: backtests.map((item, index) => ({
            model: item.configuredModel?.name ?? item.modelId,
            options: item.configuredModel?.userOptionValues ?? null,
            mae: round(item.aggregateMetrics.mae, 2),
            crps: round(item.aggregateMetrics.crps, 2),
            coverage: round(item.aggregateMetrics.coverage_10_90, 3),
            forecast: [...new Set(entries[index].map(entry => entry.period))].sort(comparePeriodIds).map(period => ({
                period,
                quantiles: CHAP_QUANTILES.map(quantile => round(entries[index].find(entry => entry.period === period && entry.quantile === quantile)?.value ?? NaN, 1)),
            })),
        })),
        reported: casesAround(actual.data, splitPeriod, WEEKS_BEFORE_SPLIT).map(item => ({ period: item.pe, value: item.value })),
    };
};

export const requests = defineChapData({
    ...CHAP_REQUESTS,
    sameMedian,
});

/** What the requests above returned, typed by them: `chap.data.dataset`. Fails until `pnpm snapshot` has saved them. */
export const chap = readChapData(saved, requests);
