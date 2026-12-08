import type { QuizQuestion } from '@learning-material/deck';
import { N_ } from '@learning-material/deck/i18n';
import { CONCEPT_QUESTIONS } from '@learning-material/session-5/questions';

/**
 * The workbook's three recap questions, asked live. Saved under their own ids, so the answers from this call stay
 * apart from the workbook's. Keep the ids once the session has run.
 */
export const RECAP_QUESTIONS: QuizQuestion[] = CONCEPT_QUESTIONS.map(question => ({ ...question, id: `s5i-${question.id}` }));

const options = (labels: string[]) => labels.map(label => ({ label, explanation: '' }));

/** A poll: who starts now, on the call, and who later. */
export const WHEN_QUESTION: QuizQuestion = {
    id: 's5i-when',
    question: N_('When will you do the tasks?'),
    options: options([N_('Now, on this call'), N_('Later, before 15 December'), N_('Not sure yet')]),
};
