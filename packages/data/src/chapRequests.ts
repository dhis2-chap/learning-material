import type { ChapClient, DataElement } from '@chap-blocks/api';
import { defineChapData, type ChapDataOf } from './chapData';
import { toPresentationDataset } from './format';

/**
 * The shared Chap dataset: what most material shows, all from one prediction setup on Chap Core master. Prediction
 * setup 2 ("Weekly simulated dengue"): its dataset, the backtests on that dataset, its own backtest, its latest
 * forecast and its alerts, for one province. The case numbers are simulated: never present them as real cases.
 *
 * A presentation takes these into its own snapshot by spreading them into its `src/chap-data.ts`
 * (`defineChapData({ ...CHAP_REQUESTS, ... })`) and running `pnpm snapshot <collection>/<slug>`. Its slides then keep
 * showing the numbers it was made with, however the server or these requests change later. The slides in
 * `@learning-material/slides` read these names through `useChapData()`.
 */
export const CHAP_SETUP = 2;
/** The province with most of setup 2's alerts. Chap knows org units by id only. */
export const CHAP_ORG_UNIT = 'XKGgynPS1WZ';
/** The quantiles the Modeling App's charts draw: the 80% and 50% intervals and the median. */
export const CHAP_QUANTILES = [0.1, 0.25, 0.5, 0.75, 0.9];
/** Weeks of what happened shown before a forecast or a backtest split. */
const CONTEXT_PERIODS = 26;
const FEATURES = ['disease_cases', 'mean_temperature'];

/** Sorts DHIS2 period ids of one type: `2026W8` before `2026W10`, `202401` before `202402`. */
export const comparePeriodIds = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true });

/** What happened in the `count` periods before `period`, and after it, in period order. */
export const casesAround = (cases: DataElement[], period: string, count = CONTEXT_PERIODS) => {
    const sorted = [...cases].sort((a, b) => comparePeriodIds(a.pe, b.pe));
    const at = sorted.findIndex(item => comparePeriodIds(item.pe, period) >= 0);
    return at < 0 ? sorted.slice(-count) : sorted.slice(Math.max(0, at - count));
};

const setupOf = (chap: ChapClient) => chap.predictionSetups.getPredictionSetupV1CrudPredictionSetupsPredictionSetupIdGet(CHAP_SETUP);

const backtestOf = async (chap: ChapClient) =>
    chap.backtests.getBacktestInfoV1CrudBacktestsBacktestIdGet((await setupOf(chap)).backtestId);

const latestPrediction = async (chap: ChapClient) => {
    const own = (await chap.predictions.getPredictionsV1CrudPredictionsGet()).filter(item => item.predictionSetupId === CHAP_SETUP);
    if (!own.length) throw new Error(`Prediction setup ${CHAP_SETUP} has no predictions on this server`);
    return own.reduce((latest, item) => (item.id > latest.id ? item : latest));
};

export const CHAP_REQUESTS = defineChapData({
    /** The setup: its name, model and alert policy. */
    setup: async chap => {
        const setup = await setupOf(chap);
        return {
            id: setup.id,
            name: setup.name,
            model: setup.configuredModel.name,
            periodType: setup.periodType,
            alertPolicy: setup.alertPolicy?.name ?? null,
        };
    },

    /** One province of the setup's dataset, with the features slides draw; what `useDataset()` reads by default. */
    dataset: async chap => {
        const backtest = await backtestOf(chap);
        const dataset = toPresentationDataset(await chap.datasets.getDatasetV1CrudDatasetsDatasetIdGet(backtest.datasetId));
        if (!dataset.orgUnits.some(unit => unit.id === CHAP_ORG_UNIT)) throw new Error(`Dataset ${backtest.datasetId} has no org unit ${CHAP_ORG_UNIT}`);
        return {
            ...dataset,
            orgUnits: dataset.orgUnits.filter(unit => unit.id === CHAP_ORG_UNIT),
            observations: dataset.observations.filter(row => row.orgUnit === CHAP_ORG_UNIT && FEATURES.includes(row.featureName ?? '')),
        };
    },

    /** Every backtest on the setup's dataset with its headline metrics, best CRPS first. */
    models: async chap => {
        const { datasetId } = await backtestOf(chap);
        const backtests = await chap.backtests.getBacktestsV1CrudBacktestsGet(null, datasetId);
        return backtests
            .map(item => ({
                id: item.id,
                model: item.configuredModel?.name ?? item.modelId,
                splits: item.nSplits ?? null,
                crps: item.aggregateMetrics.crps ?? null,
                mae: item.aggregateMetrics.mae ?? null,
                coverage_10_90: item.aggregateMetrics.coverage_10_90 ?? null,
            }))
            .sort((a, b) => (a.crps ?? Infinity) - (b.crps ?? Infinity));
    },

    /** The setup's own backtest at its last split: the forecast it made then, and what happened. */
    evaluation: async chap => {
        const backtest = await backtestOf(chap);
        const splitPeriod = [...(backtest.splitPeriods ?? [])].sort(comparePeriodIds).at(-1);
        if (!splitPeriod) throw new Error(`Backtest ${backtest.id} has no split periods`);
        const [entries, actual] = await Promise.all([
            chap.backtests.getEvaluationEntriesV1AnalyticsEvaluationEntryGet(backtest.id, CHAP_QUANTILES, splitPeriod, [CHAP_ORG_UNIT]),
            chap.backtests.getActualCasesAliasV1AnalyticsActualCasesBacktestIdGet(backtest.id, [CHAP_ORG_UNIT]),
        ]);
        return {
            backtest: { id: backtest.id, name: backtest.name ?? null, modelId: backtest.modelId, model: backtest.configuredModel?.name ?? backtest.modelId, periodType: backtest.dataset.periodType ?? null },
            splitPeriod,
            entries,
            actualCases: casesAround(actual.data, splitPeriod),
        };
    },

    /** The setup's latest forecast for the province, with what happened before it. */
    forecast: async chap => {
        const prediction = await latestPrediction(chap);
        const [entries, actual] = await Promise.all([
            chap.predictions.getPredictionEntriesV1AnalyticsPredictionEntryPredictionIdGet(prediction.id, CHAP_QUANTILES),
            chap.backtests.getActualCasesAliasV1AnalyticsActualCasesBacktestIdGet(prediction.datasetId, [CHAP_ORG_UNIT], true),
        ]);
        const own = entries.filter(entry => entry.orgUnit === CHAP_ORG_UNIT);
        const first = [...own].sort((a, b) => comparePeriodIds(a.period, b.period))[0]?.period;
        return {
            prediction: { id: prediction.id, name: prediction.name, created: prediction.created, model: prediction.configuredModel?.name ?? prediction.modelId, periods: prediction.nPeriods },
            entries: own,
            actualCases: first ? casesAround(actual.data, first).filter(item => comparePeriodIds(item.pe, first) < 0) : [],
        };
    },

    /** The alerts the setup's policy raised for the province, on any of its forecasts. */
    alerts: async chap => {
        const setup = await setupOf(chap);
        const alerts = await chap.alerts.listAlertsV1CrudAlertsGet(setup.alertPolicy?.id ?? null, null, CHAP_ORG_UNIT);
        return alerts
            .map(({ orgUnit, timePeriod, level, predictionId }) => ({ orgUnit, timePeriod, level, predictionId: predictionId ?? null }))
            .sort((a, b) => comparePeriodIds(a.timePeriod, b.timePeriod));
    },
});

/** What the shared requests return, as saved in a snapshot. */
export type ChapSharedData = ChapDataOf<typeof CHAP_REQUESTS>;

/**
 * The six headline metrics Chap shows on every evaluation, by their `aggregateMetrics` id, and `crps` on cases, which
 * the CRPS guide compares with MAE.
 */
export const CHAP_METRIC_IDS = ['crps_log1p', 'winkler_score_25_75_log1p', 'mae', 'rmse', 'mape', 'coverage_10_90', 'crps'] as const;
export type ChapMetricId = (typeof CHAP_METRIC_IDS)[number];

/**
 * Chap's own scores for every backtest on the shared dataset: what the metric guides compare. A presentation takes them
 * by spreading these into its `src/chap-data.ts`, as with `CHAP_REQUESTS`.
 */
export const METRIC_REQUESTS = defineChapData({
    /** Each backtest on the setup's dataset: its configured model and options, how it was run, and its scores. */
    backtestScores: async chap => {
        const { datasetId } = await backtestOf(chap);
        const backtests = await chap.backtests.getBacktestsV1CrudBacktestsGet(null, datasetId);
        return backtests
            .map(item => ({
                id: item.id,
                model: item.configuredModel?.name ?? item.modelId,
                options: (item.configuredModel?.userOptionValues ?? {}) as Record<string, unknown>,
                specificationId: item.specificationId,
                dataset: item.dataset.name,
                periodType: item.dataset.periodType ?? null,
                orgUnits: item.orgUnits?.length ?? null,
                splits: item.nSplits ?? null,
                periods: item.nPeriods ?? null,
                metrics: Object.fromEntries(CHAP_METRIC_IDS.map(id => [id, item.aggregateMetrics[id] ?? null])) as Record<ChapMetricId, number | null>,
            }))
            .sort((a, b) => (a.metrics.crps_log1p ?? Infinity) - (b.metrics.crps_log1p ?? Infinity));
    },
});

/** One backtest's scores, as `METRIC_REQUESTS` saves them. */
export type ChapBacktestScores = ChapDataOf<typeof METRIC_REQUESTS>['backtestScores'][number];
