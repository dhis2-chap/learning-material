import type { ChapClient } from '@chap-blocks/api';
import { CHAP_ORG_UNIT, CHAP_REQUESTS, CHAP_SETUP, comparePeriodIds, defineChapData, readChapData } from '@learning-material/data';
import saved from './data/chap.json';

// What this presentation takes from Chap Core. CHAP_REQUESTS is the shared dataset (prediction setup 2 on master,
// one province: its dataset, backtests, latest forecast and alerts; the cases are simulated), which the slide library
// reads. The requests below add what the slides on signals and ranking show, all from the same setup's latest
// forecast. Run `pnpm snapshot moh-seminar/seminar-decisions` after changing a request.

/**
 * The possible values a slide counts above a threshold: the forecast's 1% to 99% quantiles, 99 evenly spaced values
 * for each week. Chap itself counts its samples (`alert_service.raise_alerts_for_prediction` in chap-core); the API
 * gives quantiles, so the share the slides show is that count to the nearest percent.
 */
const VALUE_QUANTILES = Array.from({ length: 99 }, (_, index) => (index + 1) / 100);
/** What the ranking draws for each org unit: the median and the 80% band. */
const RANKING_QUANTILES = [0.1, 0.5, 0.9];

const round = (value: number, digits = 2) => Number(value.toFixed(digits));

const setupOf = (chap: ChapClient) => chap.predictionSetups.getPredictionSetupV1CrudPredictionSetupsPredictionSetupIdGet(CHAP_SETUP);

const latestPrediction = async (chap: ChapClient) => {
    const own = (await chap.predictions.getPredictionsV1CrudPredictionsGet()).filter(item => item.predictionSetupId === CHAP_SETUP);
    if (!own.length) throw new Error(`Prediction setup ${CHAP_SETUP} has no predictions on this server`);
    return own.reduce((latest, item) => (item.id > latest.id ? item : latest));
};

export const requests = defineChapData({
    ...CHAP_REQUESTS,

    /**
     * The setup's signal policy (`AlertPolicy` in chap-core) and, for the province, each week of the latest forecast:
     * its possible values and the threshold of every level of the policy.
     */
    signals: async chap => {
        const [setup, prediction] = await Promise.all([setupOf(chap), latestPrediction(chap)]);
        const policy = setup.alertPolicy;
        if (!policy?.levels?.length) throw new Error(`Prediction setup ${CHAP_SETUP} has no alert policy with levels`);
        const entries = (await chap.predictions.getPredictionEntriesV1AnalyticsPredictionEntryPredictionIdGet(prediction.id, VALUE_QUANTILES))
            .filter(entry => entry.orgUnit === CHAP_ORG_UNIT);
        const periods = [...new Set(entries.map(entry => entry.period))].sort(comparePeriodIds);
        const thresholds = await Promise.all(policy.levels.map(level => chap.datasets.computeThresholdsV1AnalyticsThresholdsPost({
            datasetId: prediction.datasetId,
            periodIds: periods,
            locations: [CHAP_ORG_UNIT],
            params: level.thresholdParams,
        })));
        return {
            policy: {
                name: policy.name,
                levels: policy.levels.map(level => ({
                    name: level.name,
                    threshold: level.thresholdParams,
                    exceedanceThreshold: level.exceedanceThreshold,
                })),
            },
            predictionId: prediction.id,
            orgUnit: CHAP_ORG_UNIT,
            weeks: periods.map(period => ({
                period,
                values: entries
                    .filter(entry => entry.period === period)
                    .sort((a, b) => a.quantile - b.quantile)
                    .map(entry => round(entry.value)),
                thresholds: thresholds.map(response => {
                    const value = response.entries.find(entry => entry.period === period && entry.location === CHAP_ORG_UNIT)?.values[0];
                    return value === null || value === undefined ? null : round(value);
                }),
            })),
        };
    },

    /**
     * The same forecast for every org unit of the setup: the median and the 80% band for each week, and the
     * population the forecast's dataset has for the org unit, to rank by cases per person.
     */
    ranking: async chap => {
        const prediction = await latestPrediction(chap);
        const [entries, dataset] = await Promise.all([
            chap.predictions.getPredictionEntriesV1AnalyticsPredictionEntryPredictionIdGet(prediction.id, RANKING_QUANTILES),
            chap.datasets.getDatasetV1CrudDatasetsDatasetIdGet(prediction.datasetId),
        ]);
        const periods = [...new Set(entries.map(entry => entry.period))].sort(comparePeriodIds);
        const orgUnits = [...new Set(entries.map(entry => entry.orgUnit))].sort();
        const valueOf = (orgUnit: string, period: string, quantile: number) =>
            entries.find(entry => entry.orgUnit === orgUnit && entry.period === period && Math.abs(entry.quantile - quantile) < 1e-9)?.value;
        return {
            predictionId: prediction.id,
            periods,
            orgUnits: orgUnits.map((id) => {
                // The latest population the dataset has for the org unit.
                const population = dataset.observations
                    .filter(row => row.orgUnit === id && row.featureName === 'population' && row.value !== null)
                    .sort((a, b) => comparePeriodIds(a.period, b.period))
                    .at(-1)?.value ?? null;
                return {
                    id,
                    population,
                    weeks: periods.map((period) => {
                        const [low, median, high] = RANKING_QUANTILES.map(quantile => valueOf(id, period, quantile));
                        return { low: round(low ?? NaN), median: round(median ?? NaN), high: round(high ?? NaN) };
                    }),
                };
            }),
        };
    },
});

/** What the requests above returned, typed by them: `chap.data.dataset`. Fails until `pnpm snapshot` has saved them. */
export const chap = readChapData(saved, requests);
