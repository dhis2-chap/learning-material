import { describe, expect, it } from 'vitest';
import { chapServerUrl, takeSnapshot } from '../snapshot';

const answers: Record<string, unknown> = {
    'https://chap.test/system/info': { chap_core_version: '2.8.0.dev0' },
    'https://chap.test/v1/crud/datasets/3': {
        name: 'Laos', periodType: 'month', targetColumn: 'disease_cases', orgUnits: ['LA02', 'LA01'],
        observations: [{ period: '202401', orgUnit: 'LA01', featureName: 'disease_cases', value: 12 }],
    },
};
const fakeFetch = async (url: string, init?: { headers?: Record<string, string> }) => ({
    ok: url in answers && init?.headers?.Authorization === 'Bearer secret',
    status: url in answers ? 401 : 404,
    json: async () => answers[url],
});

describe('chap servers', () => {
    it('defaults to master and accepts a name or a url', () => {
        expect(chapServerUrl()).toBe('https://climate-demo.dhis2.org/chap/master');
        expect(chapServerUrl('stable')).toBe('https://climate-demo.dhis2.org/chap/stable');
        expect(chapServerUrl('http://localhost:9000/')).toBe('http://localhost:9000');
    });
});

describe('snapshot', () => {
    it('saves the dataset in the presentation format with where and when it was taken', async () => {
        const snapshot = await takeSnapshot(fakeFetch, 'https://chap.test', 3, 'secret', new Date('2026-11-10T12:00:00Z'));
        expect(snapshot.source).toBe('chap');
        expect(snapshot.orgUnits.map(unit => unit.id)).toEqual(['LA01', 'LA02']);
        expect(snapshot.snapshot).toEqual({ server: 'https://chap.test', chapCoreVersion: '2.8.0.dev0', datasetId: 3, takenAt: '2026-11-10T12:00:00.000Z' });
    });

    it('fails with the status when the server refuses', async () => {
        await expect(takeSnapshot(fakeFetch, 'https://chap.test', 3)).rejects.toThrow('answered 401');
    });
});
