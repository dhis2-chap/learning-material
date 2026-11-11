import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_DHIS2_CALENDAR, getNextPeriodIds } from '@chap-blocks/core';
import type { DataSetWithObservations } from '@chap-blocks/api';
import { featureNames, seriesFromDataset, toPresentationDataset } from '../format';
import { listChapDatasets, loadChapDataset, type DatasetReader } from '../chap';
import { nextMonths, SYNTHETIC_DATASET, SYNTHETIC_DISTRICT } from '../synthetic';

const chapResponse: DataSetWithObservations = {
    id: 7,
    name: 'Laos provinces',
    created: null,
    periodType: 'month',
    targetColumn: 'disease_cases',
    orgUnits: ['LA02', 'LA01'],
    observations: [
        { period: '202402', orgUnit: 'LA01', featureName: 'disease_cases', value: 12 },
        { period: '202401', orgUnit: 'LA01', featureName: 'disease_cases', value: 10 },
        { period: '202401', orgUnit: 'LA01', featureName: 'rainfall', value: 140 },
        { period: '202403', orgUnit: 'LA01', featureName: 'disease_cases', value: null },
        { period: '202401', orgUnit: 'LA02', featureName: 'disease_cases', value: 3 },
    ],
};

const fakeReader = (response = chapResponse): DatasetReader => ({
    datasets: {
        getDatasetsV1CrudDatasetsGet: vi.fn(async () => [{ id: response.id, name: response.name, created: null }]),
        getDatasetV1CrudDatasetsDatasetIdGet: vi.fn(async () => response),
    },
});

describe('periods', () => {
    it('counts months across several years', () => {
        const periods = nextMonths('201912', 36);
        expect([periods[0], periods[12], periods[35]]).toEqual(['202001', '202101', '202212']);
    });

    it('gives the same months as the chap-blocks period engine', () => {
        let current = '202310';
        const expected = Array.from({ length: 15 }, () => ([current] = getNextPeriodIds({ periodId: current, count: 1, calendar: DEFAULT_DHIS2_CALENDAR }), current));
        expect(nextMonths('202310', 15)).toEqual(expected);
    });

    it('gives nothing for no months', () => {
        expect(nextMonths('202412', 0)).toEqual([]);
    });
});

describe('synthetic dataset', () => {
    it('uses the Chap observation format', () => {
        expect(SYNTHETIC_DATASET.source).toBe('synthetic');
        expect(featureNames(SYNTHETIC_DATASET)).toEqual(['disease_cases', 'rainfall']);
        expect(SYNTHETIC_DATASET.observations[0]).toEqual({ period: '202001', orgUnit: 'green-valley', featureName: 'disease_cases', value: expect.any(Number) });
    });

    it('gives slides six years of monthly cases for the district', () => {
        expect(SYNTHETIC_DISTRICT.name).toBe('Green Valley district');
        expect(SYNTHETIC_DISTRICT.cases).toHaveLength(72);
        expect(SYNTHETIC_DISTRICT.cases.at(-1)?.period).toBe('202512');
    });
});

describe('Chap datasets', () => {
    it('convert to the same format as the synthetic data', () => {
        const dataset = toPresentationDataset(chapResponse);
        expect(dataset).toMatchObject({ name: 'Laos provinces', periodType: 'month', targetColumn: 'disease_cases', source: 'chap' });
        expect(dataset.orgUnits).toEqual([{ id: 'LA01', name: 'LA01' }, { id: 'LA02', name: 'LA02' }]);
    });

    it('give a sorted series without missing values', () => {
        const series = seriesFromDataset(toPresentationDataset(chapResponse));
        expect(series).toEqual({ id: 'LA01', name: 'LA01', cases: [{ period: '202401', value: 10 }, { period: '202402', value: 12 }] });
        expect(seriesFromDataset(toPresentationDataset(chapResponse), { orgUnit: 'LA01', feature: 'rainfall' }).cases).toEqual([{ period: '202401', value: 140 }]);
    });

    it('take org units from the observations when Chap lists none', () => {
        expect(toPresentationDataset({ ...chapResponse, orgUnits: null }).orgUnits.map(unit => unit.id)).toEqual(['LA01', 'LA02']);
    });

    it('load through the client', async () => {
        const reader = fakeReader();
        await expect(listChapDatasets(reader)).resolves.toEqual([{ id: 7, name: 'Laos provinces', created: null }]);
        await expect(loadChapDataset(reader, 7)).resolves.toMatchObject({ name: 'Laos provinces', source: 'chap' });
        expect(reader.datasets.getDatasetV1CrudDatasetsDatasetIdGet).toHaveBeenCalledWith(7);
    });

    it('pass request errors to the caller', async () => {
        const reader = fakeReader();
        vi.mocked(reader.datasets.getDatasetV1CrudDatasetsDatasetIdGet).mockRejectedValueOnce(new Error('Unauthorized'));
        await expect(loadChapDataset(reader, 7)).rejects.toThrow('Unauthorized');
    });
});
