import { describe, expect, it } from 'vitest';
import { cleanLabel, isLabel, sameLabel, suggestLabel } from '../label';
import { comparisonText, month, type ProgressReport, taskChecks, verdict } from '../progress';

const dataset = {
    name: 'W17 dengue staffing', created: '2026-12-10T09:00:00', orgUnits: 17,
    firstPeriod: '2020-01', lastPeriod: '2024-12', periodType: 'month', covariates: ['rainfall', 'mean_temperature'],
};
const report = (overrides: Partial<ProgressReport> = {}): ProgressReport => ({
    label: 'W17', stage: 'imported', datasets: [dataset], evaluations: [], setups: [], ...overrides,
});
const oks = (task: Parameters<typeof taskChecks>[1], value: ProgressReport) => taskChecks(value, task).map(check => check.ok);

describe('task checks', () => {
    it('cleans labels the way the server takes them, in any script', () => {
        expect(cleanLabel(' Heron-42 ')).toBe('Heron42');
        expect(isLabel(cleanLabel('Anna'))).toBe(true);
        expect(isLabel(cleanLabel('ສົມໃຈ'))).toBe(true);
        expect(isLabel(cleanLabel('w'))).toBe(false);
        expect(sameLabel('heron42', 'HERON42')).toBe(true);
    });

    it('suggests a label of a word and two digits', () => {
        expect(suggestLabel(() => 0)).toBe('Heron10');
        expect(suggestLabel(() => 0.999)).toMatch(/^[A-Z][a-z]+99$/);
        expect(isLabel(suggestLabel())).toBe(true);
    });

    it('reads the comparison with the baseline as the Modeling App does: any gain is better', () => {
        expect(verdict(0.12)).toBe('better');
        expect(verdict(0)).toBe('same');
        expect(verdict(-0.01)).toBe('worse');
        const comparison = { metric: 'CRPS (log1p)', baseline: 'seasonal shift persistence', value: 0.12, ratio: true };
        expect(comparisonText(comparison)).toBe('Yes, 12% better than seasonal shift persistence');
        expect(comparisonText({ ...comparison, value: -0.3 })).toBe('No, 30% worse than seasonal shift persistence');
        expect(comparisonText({ ...comparison, value: -2.5, ratio: false })).toBe('No, 2.5 worse than seasonal shift persistence');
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
        const evaluation = { name: 'W17 dengue staffing', dataset: dataset.name, model: 'monthly_webinar', horizon: 2, created: null, comparison: { metric: 'CRPS (log1p)', baseline: 'naive', value: 0.1, ratio: true } };
        // Each evaluation: its horizon, then its comparison with the baseline once Chap has scored the baseline.
        expect(oks('evaluate', report({ evaluations: [evaluation, { ...evaluation, horizon: 3, comparison: null }] }))).toEqual([true, true, false, false]);
    });

    it('treats holding off as a valid outcome', () => {
        expect(oks('setup', report())).toEqual([false]);
        expect(taskChecks(report(), 'setup')[0].text).toContain('valid outcome');
        expect(oks('setup', report({ setups: [{ name: 'W17 dengue staffing', model: 'monthly_webinar', created: null }] }))).toEqual([true]);
    });
});

describe('opening the Modeling App', () => {
    it('links a new setup with the decision name, and the setups list otherwise', async () => {
        const { appLink, sameSite } = await import('../appLink');
        expect(appLink('https://dhis2.example/training', 'new', 'Heron42 dengue staffing'))
            .toBe('https://dhis2.example/training/apps/dhis2-chapmodeling-app#/guided/data?import=true&name=Heron42%20dengue%20staffing');
        expect(appLink('https://dhis2.example/training', 'setups')).toBe('https://dhis2.example/training/apps/dhis2-chapmodeling-app#/guided');
        expect(sameSite('chap-sandbox.dhis2.org', 'climate.im.dhis2.org')).toBe(true);
        expect(sameSite('chap-learning-materials.edvinas.no', 'climate.im.dhis2.org')).toBe(false);
    });
});
