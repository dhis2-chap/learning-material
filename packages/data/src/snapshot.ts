import type { DataSetWithObservations } from '@chap-blocks/api';
import { toPresentationDataset, type PresentationDataset } from './format.ts';

/** The Chap Core servers presentations take data from. `master` is the default. */
export const CHAP_SERVERS = {
    master: 'https://climate-demo.dhis2.org/chap/master',
    stable: 'https://climate-demo.dhis2.org/chap/stable',
    local: 'http://localhost:8000',
} as const;

export type ChapServerName = keyof typeof CHAP_SERVERS;

/** A server name (`master`, `stable`, `local`) or a url; nothing means master. */
export const chapServerUrl = (server?: string) =>
    (server ? (CHAP_SERVERS[server as ChapServerName] ?? server) : CHAP_SERVERS.master).replace(/\/+$/, '');

type Fetch = (url: string, init?: { headers?: Record<string, string> }) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

const getter = (fetcher: Fetch, server: string, token?: string) => async <T>(path: string): Promise<T> => {
    const response = await fetcher(`${server}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!response.ok) throw new Error(`${server}${path} answered ${response.status}`);
    return (await response.json()) as T;
};

export const listServerDatasets = (fetcher: Fetch, server: string, token?: string) =>
    getter(fetcher, server, token)<{ id: number; name: string }[]>('/v1/crud/datasets');

/** One dataset from a Chap server in the presentation format, with where and when it was taken. */
export const takeSnapshot = async (fetcher: Fetch, server: string, datasetId: number, token?: string, now = new Date()): Promise<PresentationDataset> => {
    const get = getter(fetcher, server, token);
    const [info, dataset] = await Promise.all([
        get<{ chap_core_version: string }>('/system/info'),
        get<DataSetWithObservations>(`/v1/crud/datasets/${datasetId}`),
    ]);
    return { ...toPresentationDataset(dataset), snapshot: { server, chapCoreVersion: info.chap_core_version, datasetId, takenAt: now.toISOString() } };
};
