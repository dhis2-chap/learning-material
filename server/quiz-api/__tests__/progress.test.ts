import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, openDatabase } from '../app.ts';
import { chapReader, type ChapEvaluationEntry, type ChapLists, type ChapReader, type ChapSpecification, compareWithBaseline, latestPerModel, leadingLabel, overview, startsWithLabel, summarizeProgress, toForecastRows } from '../progress.ts';

const LISTS: ChapLists = {
    datasets: [
        { id: 1, name: 'W17 dengue staffing', created: '2026-12-10T09:00:00', orgUnits: ['a', 'b'], firstPeriod: '2020-01', lastPeriod: '2024-12', periodType: 'month', covariates: ['rainfall', 'mean_temperature'] },
        { id: 2, name: 'W170 malaria', created: '2026-12-10T09:05:00' },
        { id: 3, name: 'Example', created: '2026-12-08T09:00:00' },
        { id: 4, name: 'w4-dengue', created: '2026-12-11T09:00:00' },
    ],
    backtests: [
        { id: 10, datasetId: 1, name: 'W17 dengue staffing', modelId: 'chapkit_simple_multistep_model', created: '2026-12-10T09:20:00', nPeriods: 2, configuredModel: { name: 'monthly_webinar' }, specificationId: 7 },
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
        // A name of the participant's own, in any script, with - or _ inside.
        expect(startsWithLabel('Anna dengue', 'anna')).toBe(true);
        expect(startsWithLabel('Annabel dengue', 'anna')).toBe(false);
        expect(startsWithLabel('heron42-staffing', 'Heron42')).toBe(true);
        expect(startsWithLabel('ສົມ dengue', 'ສົມ')).toBe(true);
    });

    it('follows a label from its data to the evaluations on it and the prediction setup made from them', () => {
        const report = summarizeProgress('w17', LISTS);
        expect(report.label).toBe('W17');
        expect(report.stage).toBe('setup');
        expect(report.datasets).toEqual([{ id: 1, name: 'W17 dengue staffing', created: '2026-12-10T09:00:00', orgUnits: 2, firstPeriod: '2020-01', lastPeriod: '2024-12', periodType: 'month', covariates: ['rainfall', 'mean_temperature'] }]);
        expect(report.evaluations).toEqual([{ name: 'W17 dengue staffing', dataset: 'W17 dengue staffing', datasetId: 1, specificationId: 7, model: 'monthly_webinar', horizon: 2, created: '2026-12-10T09:20:00', comparison: null }]);
        // Found through its backtest, although its name lost the label.
        expect(report.setups).toEqual([{ name: 'Dengue staffing', model: 'monthly_webinar', created: '2026-12-10T10:00:00' }]);
        expect(summarizeProgress('W4', LISTS).stage).toBe('evaluated');
        expect(summarizeProgress('W170', LISTS).stage).toBe('imported');
        expect(summarizeProgress('W99', LISTS)).toEqual({ label: 'W99', stage: 'none', datasets: [], evaluations: [], setups: [] });
    });

    it('leaves out the dataset a prediction run saves, so the data stays the imported one', () => {
        const prediction = { id: 5, name: 'W17 dengue staffing prediction', created: '2026-12-10T11:00:00', covariates: ['disease_cases'], type: 'prediction' };
        const report = summarizeProgress('W17', { ...LISTS, datasets: [...LISTS.datasets, prediction] });
        expect(report.datasets.map(dataset => dataset.id)).toEqual([1]);
    });

    it('compares as the guided setup check does: the default baseline, on the first default metric', () => {
        const reference = (id: number, name: string, status = 'done') => ({ status, configuredModel: { id, name: `baseline/${name}`, modelTemplate: { name, displayName: name.replace(/_/g, ' ') } } });
        const specification: ChapSpecification = {
            id: 7,
            defaultBaselineModel: 'seasonal_shift_persistence',
            baselines: [reference(1, 'persistence'), reference(2, 'seasonal_shift_persistence'), reference(3, 'global_median', 'pending')],
            metrics: [
                { id: 'crps', displayName: 'CRPS', sortOrder: 2, isSelected: false, comparisonOp: 'skill_ratio' },
                { id: 'crps_log1p', displayName: 'CRPS (log1p)', sortOrder: 1, isSelected: true, comparisonOp: 'skill_ratio' },
                { id: 'mae', displayName: 'MAE', sortOrder: 3, isSelected: true, comparisonOp: 'difference' },
            ],
            backtests: [{
                id: 10,
                aggregateMetrics: { crps: 3.5, crps_log1p: 0.4, mae: 12, sample_count: 100 },
                comparisons: [{ configuredModelId: 1, values: { crps_log1p: 0.3 } }, { configuredModelId: 2, values: { crps_log1p: 0.12, mae: -2 } }],
            }],
        };
        expect(compareWithBaseline(specification, 10)).toEqual({ metric: 'CRPS (log1p)', baseline: 'seasonal shift persistence', value: 0.12, ratio: true });
        // No default baseline scored: the first scored one, as the app picks it.
        expect(compareWithBaseline({ ...specification, defaultBaselineModel: 'global_median' }, 10)).toMatchObject({ baseline: 'persistence', value: 0.3 });
        // Without the metric catalogue, the app's headline order.
        expect(compareWithBaseline({ ...specification, metrics: [] }, 10)).toEqual({ metric: 'crps_log1p', baseline: 'seasonal shift persistence', value: 0.12, ratio: false });
        expect(compareWithBaseline(specification, 11)).toBeNull();
        expect(compareWithBaseline(undefined, 10)).toBeNull();
        const report = summarizeProgress('W17', LISTS, new Map([[7, specification]]));
        expect(report.evaluations[0].comparison).toMatchObject({ value: 0.12, ratio: true });
    });

    it('lists every label for trainers, by the first word of each name', () => {
        expect(leadingLabel('Example')).toBe('EXAMPLE');
        expect(leadingLabel('w4-dengue')).toBe('W4');
        expect(leadingLabel('ສົມ dengue')).toBe('ສົມ');
        const rows = overview(LISTS);
        expect(rows.map(row => [row.label, row.stage])).toEqual([['EXAMPLE', 'evaluated'], ['W4', 'evaluated'], ['W17', 'setup'], ['W170', 'imported']]);
        expect(rows[2]).toMatchObject({ imported: '2026-12-10T09:00:00', evaluated: '2026-12-10T09:20:00', setup: '2026-12-10T10:00:00', models: ['monthly_webinar'] });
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

const entry = (period: string, splitPeriod: string, quantile: number, value: number, orgUnit = 'a'): ChapEvaluationEntry =>
    ({ orgUnit, period, splitPeriod, quantile, value });
const forecast = (period: string, split: string, median: number) =>
    [0.1, 0.25, 0.5, 0.75, 0.9].map(quantile => entry(period, split, quantile, median + (quantile - 0.5) * 10));

describe('the evaluation plot', () => {
    it('puts the quantiles of each forecast in one row, by split and week, and leaves out incomplete ones', () => {
        const entries = [...forecast('2026W10', '2026W09', 20), ...forecast('2026W09', '2026W09', 10), entry('2026W11', '2026W09', 0.5, 3)];
        expect(toForecastRows(entries)).toEqual([
            ['2026W09', '2026W09', 6, 7.5, 10, 12.5, 14],
            ['2026W10', '2026W09', 16, 17.5, 20, 22.5, 24],
        ]);
    });

    it('keeps the latest evaluation of each model', () => {
        const backtests = [
            { id: 1, datasetId: 1, modelId: 'a', created: '2026-12-10T09:00:00' },
            { id: 2, datasetId: 1, modelId: 'b', created: '2026-12-10T09:10:00' },
            { id: 3, datasetId: 1, modelId: 'a', created: '2026-12-10T09:20:00' },
        ];
        expect(latestPerModel(backtests).map(backtest => backtest.id)).toEqual([2, 3]);
    });

    it('serves the forecasts of a label in one province, named from DHIS2, with what was reported', async () => {
        const asked: string[] = [];
        const { base } = await start({
            read: async () => LISTS,
            entries: async (id, orgUnit) => {
                asked.push(`${id} ${orgUnit}`);
                return forecast('2024W10', '2024W09', 5, orgUnit);
            },
            reported: async () => [['2024W09', 4], ['2024W10', 6]],
        }, async ids => new Map(ids.map(id => [id, id === 'a' ? 'Zeta' : 'Alpha'])));
        const plot = await (await fetch(`${base}/progress/evaluation?label=w17`)).json();
        expect(plot.orgUnits).toEqual([{ id: 'b', name: 'Alpha' }, { id: 'a', name: 'Zeta' }]);
        expect(plot.orgUnit).toBe('b');
        expect(plot.evaluations).toEqual([{ name: 'W17 dengue staffing', model: 'monthly_webinar', horizon: 2, forecasts: [['2024W10', '2024W09', 1, 2.5, 5, 7.5, 9]] }]);
        expect(plot.reported).toEqual([['2024W09', 4], ['2024W10', 6]]);
        expect((await (await fetch(`${base}/progress/evaluation?label=W17&orgUnit=a`)).json()).orgUnit).toBe('a');
        expect((await (await fetch(`${base}/progress/evaluation?label=W17&orgUnit=zzz`)).json()).orgUnit).toBe('b');
        expect(asked).toEqual(['10 b', '10 a', '10 b']);
        expect((await (await fetch(`${base}/progress/evaluation?label=W99`)).json()).evaluations).toEqual([]);
        expect((await fetch(`${base}/progress/evaluation?label=W17&orgUnit=a%20b`)).status).toBe(400);
    });
});

let server: Server | undefined;
afterEach(() => server?.close());

const start = async (chap?: ChapReader, orgUnitNames?: (ids: string[]) => Promise<Map<string, string>>) => {
    const db = openDatabase(':memory:');
    server = createServer(createApp({ db, resultsKey: 'secret', answersPerMinute: 20, chap, orgUnitNames }));
    await new Promise<void>(resolve => server!.listen(0, '127.0.0.1', resolve));
    return { db, base: `http://127.0.0.1:${(server.address() as AddressInfo).port}/quiz-api` };
};

describe('the progress routes', () => {
    const check = 'presentation=session-5&session=webinar-5&participant=p-00000001';

    it('reports a label and records each stage once per browser', async () => {
        let lists: ChapLists = { datasets: [], backtests: [], setups: [] };
        const { db, base } = await start({
            read: async () => lists,
            specification: async id => ({
                id, defaultBaselineModel: 'naive',
                baselines: [{ status: 'done', configuredModel: { id: 5, name: 'naive', modelTemplate: { name: 'naive' } } }],
                metrics: [{ id: 'crps_log1p', displayName: 'CRPS (log1p)', sortOrder: 1, isSelected: true, comparisonOp: 'skill_ratio' }],
                backtests: [{ id: 10, aggregateMetrics: { crps_log1p: 0.4 }, comparisons: [{ configuredModelId: 5, values: { crps_log1p: -0.05 } }] }],
            }),
        });
        expect((await (await fetch(`${base}/progress?label=W17&${check}`)).json()).stage).toBe('none');
        expect((await fetch(`${base}/progress?label=W17&${check}`)).status).toBe(200);
        lists = LISTS;
        const report = await (await fetch(`${base}/progress?label=W17&${check}`)).json();
        expect(report.stage).toBe('setup');
        expect(report.evaluations[0].comparison).toEqual({ metric: 'CRPS (log1p)', baseline: 'naive', value: -0.05, ratio: true });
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
        expect((await fetch(`${base}/progress?label=W-17`)).status).toBe(400);
        expect((await fetch(`${base}/progress?label=${encodeURIComponent('ສົມ')}`)).status).toBe(502);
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
            .toEqual([['EXAMPLE', 'evaluated', 0], ['W4', 'evaluated', 0], ['W17', 'setup', 0], ['W99', 'none', 1], ['W170', 'imported', 0]]);
        expect(labels[3].sessions).toEqual(['WEBINAR-5']);
    });

    it('gives the training login only when the server has one', async () => {
        const db = openDatabase(':memory:');
        const login = { url: 'https://dhis2.example/training', username: 'learner', password: 'pw' };
        server = createServer(createApp({ db, trainingLogin: login }));
        await new Promise<void>(resolve => server!.listen(0, '127.0.0.1', resolve));
        const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/quiz-api`;
        expect(await (await fetch(`${base}/training-login`)).json()).toEqual(login);
        server.close();
        const off = await start();
        expect((await fetch(`${off.base}/training-login`)).status).toBe(503);
    });
});
