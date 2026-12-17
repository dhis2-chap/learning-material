import { liveOptionId, type LiveQuestion, type QuizQuestion } from '@learning-material/deck';
import { N_ } from '@learning-material/deck/i18n';

// The two questions of the deck, answered from phones. Answers are saved under the ids: keep them once the deck has
// been shown, and add new options at the end, since an option of TOPICS_QUESTION is saved under its number.

/**
 * Four answers, from "keep it" to "does not work", with a few words on why. Not yes or no: most people feel they have
 * to say yes, and the answers in between are the ones we learn from.
 */
export const FORMAT_QUESTION: LiveQuestion = {
    id: 'wsf-format',
    question: N_('How have the format of the webinars and the way we present them worked for you so far?'),
    options: [
        { label: N_('Well. Keep it as it is') },
        { label: N_('Mostly well. A few things could be better') },
        { label: N_('Partly. Several things should change') },
        { label: N_('Not well. It does not work for me') },
    ],
    comment: {
        id: 'wsf-format-comment',
        question: N_('What has worked, and what should we change?'),
        help: N_('Optional. A few words is enough.'),
    },
};

/** What the January webinars should cover: people pick as many as they like, and can add their own. */
export const TOPICS_QUESTION: LiveQuestion = {
    id: 'wsf-topics',
    question: N_('What would you like us to cover in the webinars in January?'),
    help: N_('Pick as many as you like.'),
    multiple: true,
    options: [
        { label: N_('Methodology for signals and outbreaks') },
        { label: N_('More hands-on practice in the Modeling App') },
        { label: 'CAPS' }, // a name, the same in every language
        { label: N_('More about model evaluation') },
        { label: N_('Getting Chap into routine use') },
        { label: N_('Contributing to the ecosystem of tools and apps') },
        { label: N_('Monitoring models over time') },
    ],
    comment: {
        id: 'wsf-topics-comment',
        question: N_('Anything else you would like us to cover?'),
        help: N_('Optional.'),
    },
};

export const LIVE_QUESTIONS = [FORMAT_QUESTION, TOPICS_QUESTION];

// For the results page (for-trainers/quiz-results). Each topic is a question of its own there, picked or not.
const poll = (id: string, question: string, labels: string[]): QuizQuestion => ({ id, question, options: labels.map(label => ({ label, explanation: '' })) });

export const RESULT_QUESTIONS: QuizQuestion[] = [
    poll(FORMAT_QUESTION.id, FORMAT_QUESTION.question, FORMAT_QUESTION.options!.map(option => option.label)),
    ...TOPICS_QUESTION.options!.map((option, index) => poll(liveOptionId(TOPICS_QUESTION.id, index), option.label, [N_('Not picked'), N_('Picked')])),
];
export const OPEN_QUESTIONS = [FORMAT_QUESTION.comment!, TOPICS_QUESTION.comment!];
