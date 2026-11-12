import { describe, expect, it } from 'vitest';
import { ALL_QUESTIONS, BASELINE_QUESTIONS, METRIC_QUESTIONS, TERMINOLOGY_QUESTIONS } from '../questions';

describe('session 1 questions', () => {
    it('come in sets of four, three and three (part 1 ends with a question about a chart)', () => {
        expect(TERMINOLOGY_QUESTIONS).toHaveLength(4);
        expect(BASELINE_QUESTIONS).toHaveLength(3);
        expect(METRIC_QUESTIONS).toHaveLength(3);
        expect(ALL_QUESTIONS).toHaveLength(10);
    });

    it('have unique ids the answers service accepts', () => {
        const ids = ALL_QUESTIONS.map(question => question.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    });

    it('have exactly one right answer each, and distinct options', () => {
        for (const question of ALL_QUESTIONS) {
            expect(question.options.length, question.id).toBeGreaterThanOrEqual(3);
            expect(question.options.length, question.id).toBeLessThanOrEqual(4);
            expect(question.options.filter(option => option.correct), question.id).toHaveLength(1);
            expect(new Set(question.options.map(option => option.label)).size, question.id).toBe(question.options.length);
        }
    });

    it('explain every option', () => {
        for (const question of ALL_QUESTIONS) {
            for (const option of question.options) expect(option.explanation.trim(), `${question.id}: ${option.label}`).not.toBe('');
        }
    });
});
