import { describe, expect, it } from 'vitest';
import { QUIZ_ABOUT_RIGHT, QUIZ_TOO_CERTAIN, QUIZ_TOO_CERTAIN_WIDER } from './certainty.data';
import { SAME_MEDIAN, scored } from './crpsExamples.data';

// The slides and the quiz explanations state these counts in words.
describe('the invented examples of too certain and too uncertain', () => {
    it('the two bands: far too few weeks inside, and about right', () => {
        const [narrow, wider] = SAME_MEDIAN.map(scored);
        expect(narrow.inside).toBe(3);
        expect(wider.inside).toBe(11);
    });

    it('the quiz plots: 4 of 12 weeks inside, and 10 of 12', () => {
        expect(scored(QUIZ_TOO_CERTAIN).inside).toBe(4);
        expect(scored(QUIZ_ABOUT_RIGHT).inside).toBe(10);
    });

    it('forecast 1 with a wider band: the same MAE, 10 of 12 weeks inside and a lower CRPS', () => {
        const narrow = scored(QUIZ_TOO_CERTAIN);
        const wider = scored(QUIZ_TOO_CERTAIN_WIDER);
        expect(wider.mae).toBeCloseTo(narrow.mae, 10);
        expect(wider.inside).toBe(10);
        expect(wider.crps).toBeLessThan(narrow.crps - 0.5);
    });
});
