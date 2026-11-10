import { createChapClient, type DataSetInfo, type DataSetWithObservations } from '@chap-blocks/api';
import { toPresentationDataset } from './format';

/** The two Chap Core requests a presentation needs. A `ChapClient` satisfies it; tests pass a fake. */
export interface DatasetReader {
    datasets: {
        getDatasetsV1CrudDatasetsGet: () => Promise<DataSetInfo[]>;
        getDatasetV1CrudDatasetsDatasetIdGet: (datasetId: number) => Promise<DataSetWithObservations>;
    };
}

export interface ChapSettings {
    /** `/chap-api` goes through the development proxy to `CHAP_PROXY_TARGET` (Chap Core master by default). */
    baseUrl: string;
    /** Session-only bearer token. Never commit or build one into a presentation. */
    token?: string;
}

export const DEFAULT_CHAP_SETTINGS: ChapSettings = { baseUrl: '/chap-api' };

export const chapReader = ({ baseUrl, token }: ChapSettings): DatasetReader => createChapClient({ baseUrl, token: token || undefined });

export const listChapDatasets = (reader: DatasetReader) => reader.datasets.getDatasetsV1CrudDatasetsGet();

export const loadChapDataset = async (reader: DatasetReader, datasetId: number) =>
    toPresentationDataset(await reader.datasets.getDatasetV1CrudDatasetsDatasetIdGet(datasetId));
