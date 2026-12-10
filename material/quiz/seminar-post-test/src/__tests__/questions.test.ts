import { describe, expect, it } from 'vitest';
import { ALL_QUESTIONS, CLOSING_QUESTION } from '../questions';

describe('the quiz after the seminar', () => {
    it('has unique ids the answers service accepts', () => {
        const ids = [...ALL_QUESTIONS, CLOSING_QUESTION].map(question => question.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    });

    it('has one right answer for each question and distinct options', () => {
        for (const question of ALL_QUESTIONS) {
            expect(question.options.filter(option => option.correct).length, question.id).toBe(1);
            expect(new Set(question.options.map(option => option.label)).size, question.id).toBe(question.options.length);
        }
    });

    it('has as many questions as its summary says', () => {
        expect(ALL_QUESTIONS).toHaveLength(18);
    });
});
