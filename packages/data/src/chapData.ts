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

/** Set by `pnpm snapshot` while it loads chap-data.ts, whose saved file may not have the new requests yet. */
export const SNAPSHOT_RUNNING = '__chapSnapshotRunning';

const isEmpty = (value: unknown) =>
    value === null || value === undefined || (Array.isArray(value) && !value.length) ||
    (typeof value === 'object' && 'observations' in value && Array.isArray(value.observations) && !value.observations.length);

/** Runs every request. An empty result fails, so a wrong id or a reseeded server is not saved as an empty slide. */
export const takeChapData = async <T extends ChapRequests>(chap: ChapClient, requests: T, server: string, now = new Date()) => {
    const { chap_core_version } = await chap.system.systemInfoSystemInfoGet();
    const entries = await Promise.all(Object.entries(requests).map(async ([name, request]) => {
        const value = await request(chap);
        if (isEmpty(value)) throw new Error(`"${name}" returned nothing from ${server}: check the ids in it against \`pnpm snapshot\``);
        return [name, value] as const;
    }));
    return { taken: { server, chapCoreVersion: chap_core_version, takenAt: now.toISOString() }, data: Object.fromEntries(entries) } as SavedChapData<ChapDataOf<T>>;
};

/**
 * The saved file, typed by the requests that made it. Fails at once when a request has not been saved yet (a new
 * presentation, or a request added or renamed since the last snapshot), instead of letting a slide read `undefined`.
 */
export const readChapData = <T extends ChapRequests>(saved: unknown, requests: T) => {
    const file = saved as { taken: SavedChapData<unknown>['taken'] | null; data: Record<string, unknown> };
    const missing = Object.keys(requests).filter(name => !(name in (file.data ?? {})));
    if (missing.length && !(globalThis as Record<string, unknown>)[SNAPSHOT_RUNNING]) {
        throw new Error(`src/data/chap.json has no ${missing.join(', ')}: run \`pnpm snapshot <collection>/<slug>\` for this presentation`);
    }
    return file as SavedChapData<ChapDataOf<T>>;
};
