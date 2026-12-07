import { describe, expect, it } from 'vitest';
import { ALL_QUESTIONS, CLOSING_QUESTION, OPEN_QUESTIONS, POLL_QUESTIONS } from '../questions';

describe('the quiz before the preparation sessions', () => {
    it('has unique ids the answers service accepts', () => {
        const ids = [...ALL_QUESTIONS, ...OPEN_QUESTIONS, ...POLL_QUESTIONS, CLOSING_QUESTION].map(question => question.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    });

    it('has one right answer for each question, more only where the question says so, and distinct options', () => {
        for (const question of ALL_QUESTIONS) {
            const right = question.options.filter(option => option.correct).length;
            if (question.many) expect(right, question.id).toBeGreaterThan(1);
            else expect(right, question.id).toBe(1);
            expect(new Set(question.options.map(option => option.label)).size, question.id).toBe(question.options.length);
        }
    });
});
