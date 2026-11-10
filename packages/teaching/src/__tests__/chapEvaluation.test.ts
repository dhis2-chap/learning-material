import { describe, expect, it } from 'vitest';
import { SYNTHETIC_DISTRICT, nextMonths } from '@learning-material/data';
import { canBacktest, evaluationWindow, toChapEvaluation } from '../chapEvaluation';
import { TEST_YEARS } from '../backtest';

describe('evaluationWindow', () => {
    it('keeps the year before the test year and the test year', () => {
        const window = evaluationWindow(SYNTHETIC_DISTRICT.cases, '2025');
        expect(window[0].period).toBe('202401');
        expect(window[window.length - 1].period).toBe('202512');
        expect(window).toHaveLength(24);
    });

    it('drops periods that are not months', () => {
        const weekly = [{ period: '2025W01', value: 1 }, { period: '202501', value: 2 }];
        expect(evaluationWindow(weekly, '2025')).toEqual([{ period: '202501', value: 2 }]);
    });
});

describe('canBacktest', () => {
    it('needs every split month, with training data before it', () => {
        const cases = nextMonths('202411', 12).map(period => ({ period, value: 1 }));
        expect(canBacktest(cases, ['202501', '202504'])).toBe(true);
        expect(canBacktest(cases, ['202412'])).toBe(false);
        expect(canBacktest(cases, ['202601'])).toBe(false);
    });
});

describe('toChapEvaluation', () => {
    it('builds one split point with one location and one model', () => {
        const view = toChapEvaluation(SYNTHETIC_DISTRICT, 'seasonal_shift_persistence', '2025');
        expect(view).not.toBeNull();
        expect(view!.splitPoint).toBe(TEST_YEARS[0].splits[0]);
        expect(view!.evaluation).toHaveLength(1);
        const [orgUnit] = view!.evaluation;
        expect(orgUnit.orgUnitId).toBe(SYNTHETIC_DISTRICT.id);
        expect(orgUnit.orgUnitName).toBe(SYNTHETIC_DISTRICT.name);
        expect(orgUnit.models).toHaveLength(1);
        const { modelName, data } = orgUnit.models[0];
        expect(modelName).toBe('Seasonal shift persistence');
        expect(data.periods).toHaveLength(24);
        expect(data.realValues).toHaveLength(24);
        expect(data.averages.slice(0, 12).every(point => point === null)).toBe(true);
        expect(data.averages.slice(12).every(point => point !== null)).toBe(true);
        expect(data.ranges.slice(12).every(point => point !== null && point[0] <= point[1])).toBe(true);
        expect(data.midranges?.slice(12).every(point => point !== null && point[0] <= point[1])).toBe(true);
    });

    it('returns null for an unknown test year or too little data', () => {
        expect(toChapEvaluation(SYNTHETIC_DISTRICT, 'naive_model', '1999')).toBeNull();
        const short = { ...SYNTHETIC_DISTRICT, cases: SYNTHETIC_DISTRICT.cases.slice(-6) };
        expect(toChapEvaluation(short, 'naive_model', '2025')).toBeNull();
    });
});
