import type { ChapClient } from '@chap-blocks/api';

/**
 * What one presentation takes from Chap Core: named requests made with the generated client, each cut down to what
 * its slide shows. `pnpm snapshot <collection>/<slug>` runs them and saves the results to `src/data/chap.json`.
 */
export type ChapRequests = Record<string, (chap: ChapClient) => Promise<unknown>>;

export const defineChapData = <T extends ChapRequests>(requests: T) => requests;

export type ChapDataOf<T extends ChapRequests> = { [K in keyof T]: Awaited<ReturnType<T[K]>> };

export interface SavedChapData<T> {
    /** Which server and Chap Core version the data came from, and when. */
    taken: { server: string; chapCoreVersion: string; takenAt: string };
    data: T;
}

type Reader = Pick<ChapClient, 'system'>;

export const takeChapData = async <T extends ChapRequests>(chap: Reader, requests: T, server: string, now = new Date()) => {
    const client = chap as ChapClient;
    const { chap_core_version } = await chap.system.systemInfoSystemInfoGet();
    const entries = await Promise.all(Object.entries(requests).map(async ([name, request]) => [name, await request(client)] as const));
    return { taken: { server, chapCoreVersion: chap_core_version, takenAt: now.toISOString() }, data: Object.fromEntries(entries) } as SavedChapData<ChapDataOf<T>>;
};

/** The saved file, typed by the requests that made it: `readChapData<typeof requests>(saved)`. */
export const readChapData = <T extends ChapRequests>(saved: unknown) => saved as SavedChapData<ChapDataOf<T>>;
