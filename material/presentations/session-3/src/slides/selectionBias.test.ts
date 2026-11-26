import { describe, expect, it } from 'vitest';
import { EXAMPLE, estimateOf, percent, percent1, points, settlesFrom, SHIFTS_EXAMPLE, SHIFTS_ONLY_EXAMPLE } from './selectionBias.data';

// The numbers the selection bias slides say, from the team's research on Thailand (selectionBiasThailand.json).
describe('the selection bias example', () => {
    it('says the numbers on the card', () => {
        expect(percent(EXAMPLE.validationValue)).toBe('18%');
        expect(points(EXAMPLE.estimatedBias)).toBe('1 percentage point');
        expect(percent(EXAMPLE.estimatedValue)).toBe('17%');
        expect(percent(EXAMPLE.nextYearValue)).toBe('13%');
    });

    it('says the bootstrap estimate (chap-core#939) on the evaluation slide and How rough the estimate is', () => {
        const estimate = estimateOf(EXAMPLE);
        expect(estimate.method).toBe('bootstrap');
        expect(estimate.estimatedBias).toBe(0.0086);
        expect(points(estimate.estimatedBias)).toBe('1 percentage point');
        expect(percent(estimate.estimatedValue)).toBe('17%');
        expect(estimate.estimatedValue).toBeCloseTo(EXAMPLE.validationValue - estimate.estimatedBias, 4);
        // The draws mostly pick the final model, so the bias is small; with only one model ever picked it is zero.
        expect(EXAMPLE.bootstrap.nDrawsPicked.timestral_malaria).toBeGreaterThan(EXAMPLE.bootstrap.nDraws / 2);
        expect(estimateOf(SHIFTS_EXAMPLE).estimatedBias).toBe(0);
        expect(SHIFTS_EXAMPLE.bootstrap.nDrawsPicked).toEqual({ timestral_malaria: SHIFTS_EXAMPLE.bootstrap.nDraws });
        expect(estimateOf(SHIFTS_ONLY_EXAMPLE).estimatedValue).toBeLessThan(0);
    });

    it('takes the bias off the score, and the rounded numbers add up', () => {
        expect(EXAMPLE.estimatedValue).toBeCloseTo(EXAMPLE.validationValue - EXAMPLE.estimatedBias, 3);
        expect(Math.round(EXAMPLE.validationValue * 100) - Math.round(EXAMPLE.estimatedBias * 100)).toBe(Math.round(EXAMPLE.estimatedValue * 100));
    });

    it('has 24 monthly split points, the pairs the slide names, and a falling window-size line', () => {
        expect(EXAMPLE.splits).toBe(24);
        expect([EXAMPLE.firstSplit, EXAMPLE.lastSplit]).toEqual(['2017-01', '2018-12']);
        expect(EXAMPLE.nPairs).toBe(2300);
        expect([EXAMPLE.nWindowsOtherPick, EXAMPLE.nWindows]).toEqual([123, 276]);
        expect(EXAMPLE.models).toBe(6);
        expect(Object.keys(EXAMPLE.crps)).toHaveLength(7);
        expect(EXAMPLE.coefficients.inverseSqrtK).toBeGreaterThan(0);
    });

    it('the best Timestral model among shifted baseline models: the same baseline, few other picks, a small bias', () => {
        expect(SHIFTS_EXAMPLE.models).toBe(21);
        expect(SHIFTS_EXAMPLE.selectedModel).toBe('timestral_malaria');
        expect(SHIFTS_EXAMPLE.crps.seasonal_shift_persistence).toBe(EXAMPLE.crps.seasonal_shift_persistence);
        expect(SHIFTS_EXAMPLE.validationValue).toBe(EXAMPLE.validationValue);
        expect(SHIFTS_EXAMPLE.candidates.slice(1).every(candidate => candidate.validationValue < 0)).toBe(true);
        expect([SHIFTS_EXAMPLE.nWindowsOtherPick, SHIFTS_EXAMPLE.nWindows]).toEqual([5, 276]);
        expect(SHIFTS_EXAMPLE.estimatedBias).toBeGreaterThan(0);
        expect(SHIFTS_EXAMPLE.estimatedBias).toBeLessThan(EXAMPLE.estimatedBias);
        expect(percent1(SHIFTS_EXAMPLE.validationValue)).toBe('17.9%');
        expect(percent1(SHIFTS_EXAMPLE.estimatedValue)).toBe('17.5%');
        expect(percent1(SHIFTS_EXAMPLE.nextYearValue)).toBe('12.7%');
    });

    it('only the 20 shifted baseline models on 2016-2017: a lucky winner, and the estimate holds in 2018', () => {
        const example = SHIFTS_ONLY_EXAMPLE;
        expect(example.models).toBe(20);
        expect([example.firstSplit, example.lastSplit, example.nextYear]).toEqual(['2016-01', '2017-12', 2018]);
        expect(example.selectedModel).toBe('cfg_s1.00_b-0.10');
        expect(percent1(example.validationValue)).toBe('1.1%');
        expect(percent1(example.candidates[1].validationValue)).toBe('0.9%');
        expect([example.nWindowsOtherPick, example.nWindows]).toEqual([209, 276]);
        expect(percent1(-example.estimatedValue)).toBe('2.3%');
        expect(percent1(-example.nextYearValue)).toBe('2.5%');
        // The slide: a gap of up to 16 points for windows of a few months, close to zero from about 7 months.
        expect(Math.round(Math.max(...example.windowSizePoints.map(point => point.value)) * 100)).toBe(16);
        expect(settlesFrom(example.windowSizePoints, 0.015)).toBe(7);
    });
});
