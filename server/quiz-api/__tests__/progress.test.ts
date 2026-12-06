import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, openDatabase } from '../app.ts';
import { chapReader, type ChapLists, leadingLabel, overview, startsWithLabel, summarizeProgress } from '../progress.ts';

const LISTS: ChapLists = {
    datasets: [
        { id: 1, name: 'W17 dengue staffing', created: '2026-12-10T09:00:00', orgUnits: ['a', 'b'], firstPeriod: '2020-01', lastPeriod: '2024-12', periodType: 'month', covariates: ['rainfall', 'mean_temperature'] },
        { id: 2, name: 'W170 malaria', created: '2026-12-10T09:05:00' },
        { id: 3, name: 'Example', created: '2026-12-08T09:00:00' },
        { id: 4, name: 'w4-dengue', created: '2026-12-11T09:00:00' },
    ],
    backtests: [
        { id: 10, datasetId: 1, name: 'W17 dengue staffing', modelId: 'chapkit_simple_multistep_model', created: '2026-12-10T09:20:00', nPeriods: 2, configuredModel: { name: 'monthly_webinar' } },
        { id: 11, datasetId: 3, name: 'Example', modelId: 'x', created: '2026-12-08T09:10:00', nPeriods: 2, configuredModel: null },
        { id: 12, datasetId: 4, name: 'w4-dengue', modelId: 'chapkit_simple_multistep_model', created: '2026-12-11T09:30:00', nPeriods: 3 },
    ],
    setups: [
        { id: 20, name: 'Dengue staffing', backtestId: 10, created: '2026-12-10T10:00:00', configuredModel: { name: 'monthly_webinar' } },
    ],
};

describe('progress in Chap Core', () => {
    it('matches a practice label only as the first word of a name, case ignored', () => {
        expect(startsWithLabel('W17 dengue', 'w17')).toBe(true);
        expect(startsWithLabel('  w17-dengue', 'W17')).toBe(true);
        expect(startsWithLabel('W17', 'W17')).toBe(true);
        expect(startsWithLabel('W170 dengue', 'W17')).toBe(false);
        expect(startsWithLabel('My W17 dengue', 'W17')).toBe(false);
        expect(startsWithLabel(null, 'W17')).toBe(false);
    });

    it('follows a label from its data to the evaluations on it and the prediction setup made from them', () => {
        const report = summarizeProgress('w17', LISTS);
        expect(report.label).toBe('W17');
        expect(report.stage).toBe('setup');
        expect(report.datasets).toEqual([{ name: 'W17 dengue staffing', created: '2026-12-10T09:00:00', orgUnits: 2, firstPeriod: '2020-01', lastPeriod: '2024-12', periodType: 'month', covariates: ['rainfall', 'mean_temperature'] }]);
        expect(report.evaluations).toEqual([{ name: 'W17 dengue staffing', dataset: 'W17 dengue staffing', model: 'monthly_webinar', horizon: 2, created: '2026-12-10T09:20:00' }]);
        // Found through its backtest, although its name lost the label.
        expect(report.setups).toEqual([{ name: 'Dengue staffing', model: 'monthly_webinar', created: '2026-12-10T10:00:00' }]);
        expect(summarizeProgress('W4', LISTS).stage).toBe('evaluated');
        expect(summarizeProgress('W170', LISTS).stage).toBe('imported');
        expect(summarizeProgress('W99', LISTS)).toEqual({ label: 'W99', stage: 'none', datasets: [], evaluations: [], setups: [] });
    });

    it('lists every label for trainers, leaving out names without one', () => {
        expect(leadingLabel('Example')).toBeNull();
        expect(leadingLabel('w4-dengue')).toBe('W4');
        const rows = overview(LISTS);
        expect(rows.map(row => [row.label, row.stage])).toEqual([['W4', 'evaluated'], ['W17', 'setup'], ['W170', 'imported']]);
        expect(rows[1]).toMatchObject({ imported: '2026-12-10T09:00:00', evaluated: '2026-12-10T09:20:00', setup: '2026-12-10T10:00:00', models: ['monthly_webinar'] });
    });

    it('reads Chap Core with the token at most once in a while, and again after a failure', async () => {
        const calls: { url: string; auth: string | null }[] = [];
        let fail = true;
        let time = 0;
        const fetchFn = (async (url: string, init: RequestInit) => {
            calls.push({ url, auth: new Headers(init.headers).get('authorization') });
            if (fail) return new Response('no', { status: 503 });
            return Response.json([]);
        }) as typeof fetch;
        const reader = chapReader({ url: 'https://chap.example/', token: 't0ken', ttl: 1000, fetchFn, now: () => time });
        await expect(reader.read()).rejects.toThrow('503');
        fail = false;
        await reader.read();
        await reader.read();
        expect(calls).toHaveLength(6);
        expect(calls[3]).toEqual({ url: 'https://chap.example/v1/crud/datasets', auth: 'Bearer t0ken' });
        time = 2000;
        await reader.read();
        expect(calls).toHaveLength(9);
    });
});

let server: Server | undefined;
afterEach(() => server?.close());

const start = async (chap?: { read: () => Promise<ChapLists> }) => {
    const db = openDatabase(':memory:');
    server = createServer(createApp({ db, resultsKey: 'secret', answersPerMinute: 20, chap }));
    await new Promise<void>(resolve => server!.listen(0, '127.0.0.1', resolve));
    return { db, base: `http://127.0.0.1:${(server.address() as AddressInfo).port}/quiz-api` };
};

describe('the progress routes', () => {
    const check = 'presentation=session-5&session=webinar-5&participant=p-00000001';

    it('reports a label and records each stage once per browser', async () => {
        let lists: ChapLists = { datasets: [], backtests: [], setups: [] };
        const { db, base } = await start({ read: async () => lists });
        expect((await (await fetch(`${base}/progress?label=W17&${check}`)).json()).stage).toBe('none');
        expect((await fetch(`${base}/progress?label=W17&${check}`)).status).toBe(200);
        lists = LISTS;
        const report = await (await fetch(`${base}/progress?label=W17&${check}`)).json();
        expect(report.stage).toBe('setup');
        await fetch(`${base}/progress?label=w17&${check}`);
        const rows = db.prepare('SELECT session, participant, label, stage FROM progress ORDER BY id').all();
        expect(rows).toEqual([
            { session: 'WEBINAR-5', participant: 'p-00000001', label: 'W17', stage: 'none' },
            { session: 'WEBINAR-5', participant: 'p-00000001', label: 'W17', stage: 'setup' },
        ]);
        // Without a browser ID it still answers, and records nothing.
        expect((await fetch(`${base}/progress?label=W17`)).status).toBe(200);
        expect(db.prepare('SELECT COUNT(*) AS n FROM progress').get()).toEqual({ n: 2 });
    });

    it('refuses bad labels, and says when Chap Core is not set up or not answering', async () => {
        const { base } = await start({ read: async () => { throw new Error('down'); } });
        expect((await fetch(`${base}/progress?label=W`)).status).toBe(400);
        expect((await fetch(`${base}/progress?label=W17%20x`)).status).toBe(400);
        expect((await fetch(`${base}/progress?label=W17`)).status).toBe(502);
        server!.close();
        const off = await start();
        expect((await fetch(`${off.base}/progress?label=W17`)).status).toBe(503);
    });

    it('shows trainers every label, with the checks made from the workbook, behind the results key', async () => {
        const { base } = await start({ read: async () => LISTS });
        await fetch(`${base}/progress?label=W99&${check}`);
        expect((await fetch(`${base}/progress/all?presentation=session-5`)).status).toBe(401);
        const response = await fetch(`${base}/progress/all?presentation=session-5`, { headers: { authorization: 'Bearer secret' } });
        const { error, labels } = await response.json();
        expect(error).toBeNull();
        expect(labels.map((row: { label: string; stage: string; browsers: number }) => [row.label, row.stage, row.browsers]))
            .toEqual([['W4', 'evaluated', 0], ['W17', 'setup', 0], ['W99', 'none', 1], ['W170', 'imported', 0]]);
        expect(labels[2].sessions).toEqual(['WEBINAR-5']);
    });
});
