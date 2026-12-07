import { describe, expect, it } from 'vitest';
import { cleanLabel, isLabel, sameLabel, suggestLabel } from '../label';
import { comparisonText, modelName, type ProgressReport, taskChecks, verdict, week } from '../progress';

const dataset = {
    name: 'W17 dengue staffing', created: '2026-12-10T09:00:00', orgUnits: 18,
    firstPeriod: '2018W01', lastPeriod: '2026W46', periodType: 'week', covariates: ['mean_temperature', 'population'],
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

    it('makes a label of a word and four digits', () => {
        expect(suggestLabel(() => 0)).toBe('Heron1000');
        expect(suggestLabel(() => 0.99999)).toBe('Walnut9999');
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

    it('reads weeks in the forms Chap and DHIS2 write them', () => {
        expect(week('2018W01')).toBe('2018W01');
        expect(week('2018W1')).toBe('2018W01');
        expect(week('2026W46')).toBe('2026W46');
        expect(week('2024-12')).toBeNull();
        expect(week(null)).toBeNull();
    });

    it('checks the import for the weeks and covariates the exercise uses', () => {
        expect(oks('data', report())).toEqual([true, true, true]);
        expect(oks('data', report({ datasets: [{ ...dataset, firstPeriod: '2018W1', lastPeriod: '2026W46' }] }))).toEqual([true, true, true]);
        expect(oks('data', report({ datasets: [{ ...dataset, lastPeriod: '2026W40', covariates: ['mean_temperature'] }] }))).toEqual([true, false, false]);
        expect(oks('data', report({ datasets: [{ ...dataset, firstPeriod: '2018-01', lastPeriod: '2026-11' }] }))).toEqual([true, false, true]);
        expect(oks('data', report({ datasets: [] }))).toEqual([false]);
        expect(oks('data', report({ datasets: [{ ...dataset, orgUnits: 17 }] }))).toEqual([false, true, true]);
    });

    it('checks the evaluation horizon and says when nothing has finished', () => {
        expect(oks('evaluate', report())).toEqual([false]);
        const evaluation = { name: 'W17 dengue staffing', dataset: dataset.name, model: 'mstl_multistep_model:lao_weekly', horizon: 4, created: null, comparison: { metric: 'CRPS (log1p)', baseline: 'naive', value: 0.1, ratio: true } };
        // Each evaluation: its horizon, then its comparison with the baseline once Chap has scored the baseline.
        expect(oks('evaluate', report({ evaluations: [evaluation, { ...evaluation, horizon: 12, comparison: null }] }))).toEqual([true, true, false, false]);
    });

    it('names the models as the Modeling App does', () => {
        expect(modelName('mstl_multistep_model:lao_weekly')).toBe('MSTL + ARIMA + RF residual');
        expect(modelName('ewars_template:lao_weekly')).toBe('CHAP-EWARS Model');
        expect(modelName('something:else')).toBe('something:else');
    });

    it('treats holding off as a valid outcome', () => {
        expect(oks('setup', report())).toEqual([false]);
        expect(taskChecks(report(), 'setup')[0].text).toContain('valid outcome');
        expect(oks('setup', report({ setups: [{ name: 'W17 dengue staffing', model: 'mstl_multistep_model:lao_weekly', created: null }] }))).toEqual([true]);
        // A prediction setup made in the trainer's Example counts, though the label has no data of its own.
        expect(oks('setup', report({ datasets: [], setups: [{ name: 'W17 dengue staffing', model: 'mstl_multistep_model:lao_weekly', created: null }] }))).toEqual([true]);
    });
});

describe('opening the Modeling App', () => {
    it('links a new setup with the decision name, and the setups list otherwise', async () => {
        const { appLink, sameSite } = await import('../appLink');
        expect(appLink('https://dhis2.example/training', 'new', 'Heron42 dengue staffing'))
            .toBe('https://dhis2.example/training/apps/dhis2-chapmodeling-app#/guided/data?import=true&name=Heron42%20dengue%20staffing');
        expect(appLink('https://dhis2.example/training', 'setups')).toBe('https://dhis2.example/training/apps/dhis2-chapmodeling-app#/guided');
        expect(appLink('https://dhis2.example/training', 'example')).toBe('https://dhis2.example/training/apps/dhis2-chapmodeling-app#/guided/model?datasetId=4&specificationId=5');
        expect(sameSite('chap-sandbox.dhis2.org', 'climate.im.dhis2.org')).toBe(true);
        expect(sameSite('chap-learning-materials.edvinas.no', 'climate.im.dhis2.org')).toBe(false);
    });
});
