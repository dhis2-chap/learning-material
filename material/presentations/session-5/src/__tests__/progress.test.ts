import { describe, expect, it } from 'vitest';
import { cleanLabel, isLabel, month, type ProgressReport, taskChecks } from '../progress';

const dataset = {
    name: 'W17 dengue staffing', created: '2026-12-10T09:00:00', orgUnits: 17,
    firstPeriod: '2020-01', lastPeriod: '2024-12', periodType: 'month', covariates: ['rainfall', 'mean_temperature'],
};
const report = (overrides: Partial<ProgressReport> = {}): ProgressReport => ({
    label: 'W17', stage: 'imported', datasets: [dataset], evaluations: [], setups: [], ...overrides,
});
const oks = (task: Parameters<typeof taskChecks>[1], value: ProgressReport) => taskChecks(value, task).map(check => check.ok);

describe('task checks', () => {
    it('cleans practice labels the way the server takes them', () => {
        expect(cleanLabel(' w-17 ')).toBe('W17');
        expect(isLabel(cleanLabel('w17'))).toBe(true);
        expect(isLabel(cleanLabel('w'))).toBe(false);
    });

    it('reads monthly periods in the forms Chap and DHIS2 write them', () => {
        expect(month('2020-01')).toBe('202001');
        expect(month('202412')).toBe('202412');
        expect(month('2020-01-01')).toBe('202001');
        expect(month('2020W01')).toBeNull();
        expect(month(null)).toBeNull();
    });

    it('checks the import for the months and climate data the exercise uses', () => {
        expect(oks('data', report())).toEqual([true, true, true]);
        expect(oks('data', report({ datasets: [{ ...dataset, lastPeriod: '2024-06', covariates: ['rainfall'] }] }))).toEqual([true, false, false]);
        expect(oks('data', report({ datasets: [{ ...dataset, firstPeriod: '2020W01', lastPeriod: '2024W52' }] }))).toEqual([true, false, true]);
        expect(oks('data', report({ datasets: [] }))).toEqual([false]);
    });

    it('checks the evaluation horizon and says when nothing has finished', () => {
        expect(oks('evaluate', report())).toEqual([false]);
        const evaluation = { name: 'W17 dengue staffing', dataset: dataset.name, model: 'monthly_webinar', horizon: 2, created: null };
        expect(oks('evaluate', report({ evaluations: [evaluation, { ...evaluation, horizon: 3 }] }))).toEqual([true, false]);
    });

    it('treats holding off as a valid outcome', () => {
        expect(oks('setup', report())).toEqual([false]);
        expect(taskChecks(report(), 'setup')[0].text).toContain('valid outcome');
        expect(oks('setup', report({ setups: [{ name: 'W17 dengue staffing', model: 'monthly_webinar', created: null }] }))).toEqual([true]);
    });
});
