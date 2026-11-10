import type {
    AlertRead,
    BacktestRead,
    DataSetWithObservations,
    EvaluationEntry,
    PredictionEntry,
    PredictionInfo,
    PredictionSetupReadWithPredictions,
    SystemInfoResponse,
} from '@chap-blocks/api';
import { toPresentationDataset, type PresentationDataset } from './format';

/**
 * One prediction setup from a Chap server and everything around it, saved with `pnpm snapshot --setup <id>`:
 * the dataset its backtest ran on, every backtest on that dataset (metrics and forecasts), the setup's predictions
 * (forecasts) and their alerts. Shapes are Chap Core's own, from the generated client.
 */
export interface ChapSnapshot {
    taken: { server: string; chapCoreVersion: string; takenAt: string; quantiles: number[] };
    setup: PredictionSetupReadWithPredictions;
    dataset: PresentationDataset;
    backtests: { info: BacktestRead; forecasts: EvaluationEntry[] }[];
    predictions: { info: PredictionInfo; forecasts: PredictionEntry[] }[];
    alerts: AlertRead[];
}

/** The quantiles saved for forecasts: the 80% interval and the median. */
export const SNAPSHOT_QUANTILES = [0.1, 0.5, 0.9];

type Request<T> = PromiseLike<T>;

/** The Chap Core requests a snapshot needs. A `ChapClient` satisfies it; tests pass a fake. */
export interface SnapshotReader {
    system: { systemInfoSystemInfoGet: () => Request<SystemInfoResponse> };
    predictionSetups: { getPredictionSetupV1CrudPredictionSetupsPredictionSetupIdGet: (id: number) => Request<PredictionSetupReadWithPredictions> };
    datasets: { getDatasetV1CrudDatasetsDatasetIdGet: (id: number) => Request<DataSetWithObservations> };
    backtests: {
        getBacktestInfoV1CrudBacktestsBacktestIdGet: (id: number) => Request<BacktestRead>;
        getBacktestsV1CrudBacktestsGet: (specificationId?: number | null, datasetId?: number | null) => Request<BacktestRead[]>;
        getEvaluationEntriesV1AnalyticsEvaluationEntryGet: (backtestId: number, quantiles: number[]) => Request<EvaluationEntry[]>;
    };
    predictions: { getPredictionEntriesV1AnalyticsPredictionEntryPredictionIdGet: (id: number, quantiles: number[]) => Request<PredictionEntry[]> };
    alerts: { listAlertsV1CrudAlertsGet: (alertPolicyId?: number | null, predictionId?: number | null) => Request<AlertRead[]> };
}

/** Two decimals are plenty for slides and keep the saved file a third of the size. */
const round = <T extends { value: number | null }>(row: T): T => (row.value === null ? row : { ...row, value: Math.round(row.value * 100) / 100 });

export const takeSnapshot = async (chap: SnapshotReader, setupId: number, server: string, now = new Date()): Promise<ChapSnapshot> => {
    const quantiles = SNAPSHOT_QUANTILES;
    const [info, setup] = await Promise.all([
        chap.system.systemInfoSystemInfoGet(),
        chap.predictionSetups.getPredictionSetupV1CrudPredictionSetupsPredictionSetupIdGet(setupId),
    ]);
    const { datasetId } = await chap.backtests.getBacktestInfoV1CrudBacktestsBacktestIdGet(setup.backtestId);
    const [dataset, backtestList] = await Promise.all([
        chap.datasets.getDatasetV1CrudDatasetsDatasetIdGet(datasetId),
        chap.backtests.getBacktestsV1CrudBacktestsGet(null, datasetId),
    ]);
    const backtests = await Promise.all(backtestList.map(async backtest => ({
        info: backtest,
        forecasts: (await chap.backtests.getEvaluationEntriesV1AnalyticsEvaluationEntryGet(backtest.id, quantiles)).map(round),
    })));
    const predictions = await Promise.all((setup.predictions ?? []).map(async prediction => ({
        info: prediction,
        forecasts: (await chap.predictions.getPredictionEntriesV1AnalyticsPredictionEntryPredictionIdGet(prediction.id, quantiles)).map(round),
    })));
    const ids = new Set(predictions.map(prediction => prediction.info.id));
    const alerts = setup.alertPolicy ? (await chap.alerts.listAlertsV1CrudAlertsGet(setup.alertPolicy.id)).filter(alert => ids.has(alert.predictionId ?? -1)) : [];
    const presentationDataset = toPresentationDataset(dataset);
    return {
        taken: { server, chapCoreVersion: info.chap_core_version, takenAt: now.toISOString(), quantiles },
        setup,
        dataset: { ...presentationDataset, observations: presentationDataset.observations.map(round) },
        backtests: backtests.sort((a, b) => a.info.id - b.info.id),
        predictions: predictions.sort((a, b) => a.info.id - b.info.id),
        alerts: alerts.sort((a, b) => a.id - b.id),
    };
};
