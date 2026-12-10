import { describe, expect, it } from 'vitest';
import { appLink, findSetup, startTarget } from '../appLink';
import type { ProgressReport } from '../progress';

const dataset = (id: number) => ({
    id, name: `W17 dengue staffing ${id}`, created: null, orgUnits: 18, firstPeriod: null, lastPeriod: null, periodType: 'week', covariates: [],
});
const evaluation = (datasetId: number, specificationId: number | null) => ({
    name: 'W17 dengue staffing', dataset: '', datasetId, specificationId, model: 'chap-mstl-arima:weekly', horizon: 4, created: null, comparison: null,
});
const report = (datasets: ProgressReport['datasets'], evaluations: ProgressReport['evaluations'] = []) => ({ datasets, evaluations });

describe('opening the participant’s setup', () => {
    it('opens Evaluate on the newest data, in the setup it was last evaluated in', () => {
        expect(findSetup(report([dataset(5)]), 'evaluate')).toEqual({ datasetId: 5, specificationId: null });
        expect(findSetup(report([dataset(5)], [evaluation(5, 8), evaluation(5, 9)]), 'evaluate')).toEqual({ datasetId: 5, specificationId: 9 });
        // Data imported again after an evaluation is a new setup, as the check of Task 1 reads it.
        expect(findSetup(report([dataset(5), dataset(6)], [evaluation(5, 8)]), 'evaluate')).toEqual({ datasetId: 6, specificationId: null });
    });

    it('opens Create prediction setup in the setup of the newest evaluation', () => {
        expect(findSetup(report([dataset(5), dataset(6)], [evaluation(5, 8)]), 'model')).toEqual({ datasetId: 5, specificationId: 8 });
        // Not evaluated yet: the data's setup, which the app opens at Evaluate.
        expect(findSetup(report([dataset(5)]), 'model')).toEqual({ datasetId: 5, specificationId: null });
    });

    it('finds nothing without data, or from a server that gives no ids', () => {
        expect(findSetup(report([]), 'evaluate')).toBeUndefined();
        const { id: _id, ...noId } = dataset(5);
        expect(findSetup(report([noId]), 'model')).toBeUndefined();
    });

    it('names the setup and the step in the address', () => {
        const base = 'https://dhis2.example';
        expect(appLink(base, 'evaluate', undefined, { datasetId: 5, specificationId: 9 })).toBe(`${base}/apps/dhis2-chapmodeling-app#/guided/evaluate?datasetId=5&specificationId=9`);
        expect(appLink(base, 'model', undefined, { datasetId: 5, specificationId: null })).toBe(`${base}/apps/dhis2-chapmodeling-app#/guided/model?datasetId=5`);
        expect(appLink(base, 'model')).toBe(`${base}/apps/dhis2-chapmodeling-app#/guided`);
        expect(appLink(base, 'new', 'W17 dengue staffing')).toBe(`${base}/apps/dhis2-chapmodeling-app#/guided/data?import=true&name=W17%20dengue%20staffing`);
    });
});

describe('Task 1’s button', () => {
    it('opens the participant’s setup when their label has data, else a new setup', () => {
        expect(startTarget(report([dataset(5)]))).toBe('evaluate');
        // Also from a server that gives no ids: then the list of setups opens, not a second setup of the same name.
        const { id: _id, ...noId } = dataset(5);
        expect(startTarget(report([noId]))).toBe('evaluate');
        expect(startTarget(report([]))).toBe('new');
        // The check could not tell: a new setup, as before.
        expect(startTarget(undefined)).toBe('new');
    });
});
