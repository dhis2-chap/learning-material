import { describe, expect, it, vi } from 'vitest';
import type { SnapshotReader } from '../snapshot';
import { chapServerUrl } from '../servers';
import { takeSnapshot } from '../snapshot';

const backtest = (id: number) => ({ id, datasetId: 5, modelId: 'm', specificationId: 1, aggregateMetrics: { crps: 7.123 }, configuredModel: null, dataset: {} as never });

const fakeReader = (): SnapshotReader => ({
    system: { systemInfoSystemInfoGet: vi.fn(async () => ({ chap_core_version: '2.8.0.dev0' }) as never) },
    predictionSetups: {
        getPredictionSetupV1CrudPredictionSetupsPredictionSetupIdGet: vi.fn(async () => ({
            id: 2, name: 'Weekly', backtestId: 4, alertPolicy: { id: 1, name: 'Seasonal', created: null },
            predictions: [{ id: 12 }, { id: 11 }],
        }) as never),
    },
    datasets: {
        getDatasetV1CrudDatasetsDatasetIdGet: vi.fn(async () => ({
            name: 'Lao weekly', periodType: 'week', targetColumn: 'disease_cases', orgUnits: ['LA01'],
            observations: [{ period: '2024W01', orgUnit: 'LA01', featureName: 'mean_temperature', value: 24.4567 }],
        }) as never),
    },
    backtests: {
        getBacktestInfoV1CrudBacktestsBacktestIdGet: vi.fn(async (id: number) => backtest(id) as never),
        getBacktestsV1CrudBacktestsGet: vi.fn(async () => [backtest(47), backtest(4)] as never),
        getEvaluationEntriesV1AnalyticsEvaluationEntryGet: vi.fn(async () => [{ orgUnit: 'LA01', period: '2025W32', quantile: 0.5, value: 38.14840491978825, splitPeriod: '2025W32' }]),
    },
    predictions: { getPredictionEntriesV1AnalyticsPredictionEntryPredictionIdGet: vi.fn(async () => [{ orgUnit: 'LA01', period: '2026W50', quantile: 0.9, value: 10.005 }]) },
    alerts: {
        listAlertsV1CrudAlertsGet: vi.fn(async () => [
            { id: 3, predictionId: 12, alertPolicyId: 1, level: 'monitor', orgUnit: 'LA01', timePeriod: '2026W50' },
            { id: 1, predictionId: 99, alertPolicyId: 1, level: 'monitor', orgUnit: 'LA01', timePeriod: '2026W10' },
        ]),
    },
});

describe('chap servers', () => {
    it('defaults to master and accepts a name or a url', () => {
        expect(chapServerUrl()).toBe('https://climate-demo.dhis2.org/chap/master');
        expect(chapServerUrl('stable')).toBe('https://climate-demo.dhis2.org/chap/stable');
        expect(chapServerUrl('http://localhost:9000/')).toBe('http://localhost:9000');
    });
});

describe('snapshot of a prediction setup', () => {
    it('saves the dataset of its backtest, every backtest on that dataset, its predictions and their alerts', async () => {
        const reader = fakeReader();
        const snapshot = await takeSnapshot(reader, 2, 'https://chap.test', new Date('2026-11-10T12:00:00Z'));
        expect(snapshot.taken).toEqual({ server: 'https://chap.test', chapCoreVersion: '2.8.0.dev0', takenAt: '2026-11-10T12:00:00.000Z', quantiles: [0.1, 0.5, 0.9] });
        expect(reader.backtests.getBacktestsV1CrudBacktestsGet).toHaveBeenCalledWith(null, 5);
        expect(snapshot.dataset).toMatchObject({ name: 'Lao weekly', periodType: 'week', source: 'chap' });
        expect(snapshot.backtests.map(item => item.info.id)).toEqual([4, 47]);
        expect(snapshot.predictions.map(item => item.info.id)).toEqual([11, 12]);
        expect(snapshot.alerts.map(alert => alert.id)).toEqual([3]);
    });

    it('rounds values to two decimals', async () => {
        const snapshot = await takeSnapshot(fakeReader(), 2, 'https://chap.test');
        expect(snapshot.dataset.observations[0].value).toBe(24.46);
        expect(snapshot.backtests[0].forecasts[0].value).toBe(38.15);
        expect(snapshot.predictions[0].forecasts[0].value).toBe(10.01);
    });

    it('fails when the server refuses', async () => {
        const reader = fakeReader();
        vi.mocked(reader.predictionSetups.getPredictionSetupV1CrudPredictionSetupsPredictionSetupIdGet).mockRejectedValueOnce(new Error('Unauthorized'));
        await expect(takeSnapshot(reader, 2, 'https://chap.test')).rejects.toThrow('Unauthorized');
    });
});
