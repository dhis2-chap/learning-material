import type { ChapClient } from '@chap-blocks/api';
import { CHAP_REQUESTS, comparePeriodIds, defineChapData, readChapData } from '@learning-material/data';
import saved from './data/chap.json';
import { aggregateScores, SAMPLE_QUANTILES, scoreSamples, type SampleScores } from './slides/metricScores.compute';

// What this presentation takes from Chap Core. CHAP_REQUESTS is the shared dataset (prediction setup 2 on master,
// one province: its dataset, backtests, latest forecast and alerts; the cases are simulated), which the slide library
// reads. `pnpm new` copied the shared snapshot from packages/data into data/chap.json, so this presentation has its
// own copy: later changes to the shared one do not change it. Add a named request per extra thing a slide shows, cut
// down to what the slide uses (recipes: AGENTS.md, "Chap data"), then run `pnpm snapshot presentations/session-2`.

/** The backtest the metric-against-metric slides show: setup 2's own, on the simulated dengue dataset. */
const SCORED_BACKTEST = 4;
const round = (value: number, digits: number) => Number(value.toFixed(digits));
/** Allowed relative difference between the averages worked out here and the backtest's aggregate metrics in Chap. */
const TOLERANCE = 0.005;

/**
 * Every forecast of the backtest (org unit, split, period) with what was reported, its 10–90% quantiles and its own MAE,
 * RMSE, CRPS and CRPS on log values, for 'What each metric weighs most' and 'Forecast windows each metric weighs most'.
 * The samples come as 101 quantiles, which are the samples themselves (see metricScores.compute.ts); only the
 * scores are kept. Fails if their averages differ from Chap's own aggregate metrics for the backtest.
 *
 * Saved compactly, quantiles in whole cases: `forecasts` rows are [org unit index, split index, period index, periods ahead, reported,
 * q10, q25, q50, q75, q90, |median − reported|, CRPS, CRPS on log values].
 */
const metricScores = async (chap: ChapClient) => {
    const backtest = await chap.backtests.getBacktestInfoV1CrudBacktestsBacktestIdGet(SCORED_BACKTEST);
    const orgUnits = [...(backtest.orgUnits ?? [])].sort();
    const splits = [...(backtest.splitPeriods ?? [])].sort(comparePeriodIds);
    const actual = await chap.backtests.getActualCasesAliasV1AnalyticsActualCasesBacktestIdGet(backtest.id, orgUnits);
    const reported = new Map<string, number>(actual.data.flatMap(item => (item.value == null ? [] : [[`${item.ou} ${item.pe}`, item.value] as const])));

    const scored: { orgUnit: string; split: string; period: string; horizon: number; reported: number; scores: SampleScores }[] = [];
    for (const split of splits) {
        const entries = await chap.backtests.getEvaluationEntriesV1AnalyticsEvaluationEntryGet(backtest.id, SAMPLE_QUANTILES, split, orgUnits);
        const samples = new Map<string, { orgUnit: string; period: string; values: number[] }>();
        for (const entry of entries) {
            const key = `${entry.orgUnit} ${entry.period}`;
            const forecast = samples.get(key) ?? { orgUnit: entry.orgUnit, period: entry.period, values: [] };
            forecast.values.push(entry.value);
            samples.set(key, forecast);
        }
        const periods = [...new Set(entries.map(entry => entry.period))].sort(comparePeriodIds);
        for (const [key, forecast] of samples) {
            const value = reported.get(key);
            if (value === undefined) continue;
            if (forecast.values.length !== SAMPLE_QUANTILES.length) throw new Error(`${key}: ${forecast.values.length} quantiles, expected ${SAMPLE_QUANTILES.length}`);
            scored.push({ ...forecast, split, horizon: periods.indexOf(forecast.period) + 1, reported: value, scores: scoreSamples(forecast.values, value) });
        }
    }

    const worked = aggregateScores(scored.map(item => item.scores));
    for (const [metric, value] of Object.entries(worked)) {
        const chapValue = backtest.aggregateMetrics[metric];
        if (chapValue === undefined || Math.abs(value - chapValue) > TOLERANCE * Math.abs(chapValue)) {
            throw new Error(`metricScores: ${metric} worked out from the samples is ${value}, Chap says ${chapValue}`);
        }
    }

    const periods = [...new Set(scored.map(item => item.period))].sort(comparePeriodIds);
    return {
        backtest: { id: backtest.id, model: backtest.configuredModel?.name ?? backtest.modelId, splits: splits.length },
        aggregate: Object.fromEntries(Object.keys(worked).map(metric => [metric, round(backtest.aggregateMetrics[metric], 4)])),
        orgUnits,
        splits,
        periods,
        forecasts: scored.map(({ orgUnit, split, period, horizon, reported: value, scores }) => [
            orgUnits.indexOf(orgUnit),
            splits.indexOf(split),
            periods.indexOf(period),
            horizon,
            value,
            ...Object.values(scores.quantiles).map(q => Math.round(q)),
            round(scores.absoluteError, 1),
            round(scores.crps, 2),
            round(scores.crpsLog1p, 3),
        ]),
    };
};

export const requests = defineChapData({
    ...CHAP_REQUESTS,
    metricScores,
});

/** What the requests above returned, typed by them: `chap.data.dataset`. Fails until `pnpm snapshot` has saved them. */
export const chap = readChapData(saved, requests);
