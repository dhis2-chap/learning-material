import { describe, expect, it } from 'vitest';
import { ALL_QUESTIONS, OPEN_QUESTION } from '../questions';

describe('session 1 practice questions', () => {
    it('have unique ids the answers service accepts', () => {
        const ids = [...ALL_QUESTIONS.map(question => question.id), OPEN_QUESTION.id];
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    });

    it('have exactly one right answer each, and distinct options', () => {
        for (const question of ALL_QUESTIONS) {
            expect(question.options.filter(option => option.correct), question.id).toHaveLength(1);
            expect(new Set(question.options.map(option => option.label)).size, question.id).toBe(question.options.length);
        }
    });
});
