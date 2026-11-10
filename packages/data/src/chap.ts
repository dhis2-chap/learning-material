import { createChapClient, type DataSetInfo, type DataSetWithObservations } from '@chap-blocks/api';
import type { PresentationDataset } from './format';

/** The two Chap Core requests a presentation needs. A `ChapClient` satisfies it; tests pass a fake. */
export interface DatasetReader {
    datasets: {
        getDatasetsV1CrudDatasetsGet: () => Promise<DataSetInfo[]>;
        getDatasetV1CrudDatasetsDatasetIdGet: (datasetId: number) => Promise<DataSetWithObservations>;
    };
}

export interface ChapSettings {
    /** `/chap-api` goes through the development proxy (not served on the hosted site yet). */
    baseUrl: string;
    /** Session-only bearer token. Never commit or build one into a presentation. */
    token?: string;
}

export const DEFAULT_CHAP_SETTINGS: ChapSettings = { baseUrl: '/chap-api' };

export const chapReader = ({ baseUrl, token }: ChapSettings): DatasetReader => createChapClient({ baseUrl, token: token || undefined });

export const listChapDatasets = (reader: DatasetReader) => reader.datasets.getDatasetsV1CrudDatasetsGet();

/** Converts Chap's response to the presentation format. Chap knows org unit ids only, so they double as names. */
export const toPresentationDataset = (dataset: DataSetWithObservations): PresentationDataset => {
    const ids = dataset.orgUnits?.length ? dataset.orgUnits : [...new Set(dataset.observations.map(row => row.orgUnit))];
    return {
        name: dataset.name,
        periodType: dataset.periodType ?? 'month',
        targetColumn: dataset.targetColumn ?? 'disease_cases',
        orgUnits: [...ids].sort().map(id => ({ id, name: id })),
        observations: dataset.observations,
        source: 'chap',
    };
};

export const loadChapDataset = async (reader: DatasetReader, datasetId: number) =>
    toPresentationDataset(await reader.datasets.getDatasetV1CrudDatasetsDatasetIdGet(datasetId));
