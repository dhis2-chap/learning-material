import { describe, expect, it, vi } from 'vitest';
import type { ChapClient } from '@chap-blocks/api';
import { defineChapData, readChapData, takeChapData } from '../chapData';
import { chapConnection, chapServerUrl } from '../servers';

const fakeChap = () => ({
    system: { systemInfoSystemInfoGet: vi.fn(async () => ({ chap_core_version: '2.8.0.dev0' })) },
    backtests: { getBacktestsV1CrudBacktestsGet: vi.fn(async () => [{ id: 4, aggregateMetrics: { crps: 7.17 }, configuredModel: { name: 'mstl' } }]) },
}) as unknown as ChapClient;

describe('chap servers', () => {
    it('defaults to master and accepts a name or a url', () => {
        expect(chapServerUrl()).toBe('https://climate-demo.dhis2.org/chap/master');
        expect(chapServerUrl('stable')).toBe('https://climate-demo.dhis2.org/chap/stable');
        expect(chapServerUrl('http://localhost:9000/')).toBe('http://localhost:9000');
    });

    it('sends the token only to the server it is set for', () => {
        const env = { CHAP_PROXY_TARGET: 'stable', CHAP_TOKEN: 'stable-token' };
        expect(chapConnection(env)).toEqual({ server: 'https://climate-demo.dhis2.org/chap/stable', token: 'stable-token' });
        expect(chapConnection(env, 'stable')).toEqual({ server: 'https://climate-demo.dhis2.org/chap/stable', token: 'stable-token' });
        expect(chapConnection(env, 'master').token).toBeUndefined();
        expect(chapConnection(env, 'https://elsewhere.example').token).toBeUndefined();
        expect(chapConnection({ CHAP_TOKEN: 'master-token' })).toEqual({ server: 'https://climate-demo.dhis2.org/chap/master', token: 'master-token' });
    });
});

describe('chap data', () => {
    it('saves what each request returns, with the server, version and date', async () => {
        const requests = defineChapData({
            crpsByModel: async chap => (await chap.backtests.getBacktestsV1CrudBacktestsGet(null, 5))
                .map(backtest => ({ model: backtest.configuredModel?.name, crps: backtest.aggregateMetrics.crps })),
        });
        const chap = fakeChap();
        const saved = await takeChapData(chap, requests, 'https://chap.test', new Date('2026-11-10T12:00:00Z'));
        expect(saved).toEqual({
            taken: { server: 'https://chap.test', chapCoreVersion: '2.8.0.dev0', takenAt: '2026-11-10T12:00:00.000Z' },
            data: { crpsByModel: [{ model: 'mstl', crps: 7.17 }] },
        });
        expect(chap.backtests.getBacktestsV1CrudBacktestsGet).toHaveBeenCalledWith(null, 5);
    });

    it('fails on an empty result instead of saving an empty slide', async () => {
        const chap = fakeChap();
        await expect(takeChapData(chap, { none: async () => [] }, 'https://chap.test')).rejects.toThrow('"none" returned nothing');
        await expect(takeChapData(chap, { dataset: async () => ({ observations: [] }) }, 'https://chap.test')).rejects.toThrow('"dataset" returned nothing');
    });

    it('fails when a request has not been saved yet', () => {
        const requests = defineChapData({ dataset: async () => 1, crps: async () => 2 });
        expect(() => readChapData({ taken: null, data: {} }, requests)).toThrow('has no dataset, crps: run `pnpm snapshot');
        expect(readChapData({ taken: null, data: { dataset: 1, crps: 2 } }, requests).data.crps).toBe(2);
    });

    it('fails when the server refuses', async () => {
        const chap = fakeChap();
        vi.mocked(chap.system.systemInfoSystemInfoGet).mockRejectedValueOnce(new Error('Unauthorized'));
        await expect(takeChapData(chap, {}, 'https://chap.test')).rejects.toThrow('Unauthorized');
    });
});
