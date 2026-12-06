import type { LiveQuestion } from '@learning-material/deck';
import { N_ } from '@learning-material/deck/i18n';

/**
 * What the room answers from their phones at the end. Answers are saved under each `id`, so never reuse an id for a
 * changed question: give it a new one. The results page (for-trainers/quiz-results) reads these.
 */
export const FEEDBACK_QUESTIONS: LiveQuestion[] = [
    {
        id: 'gs-feedback-improvement',
        question: N_('Would this flow be an improvement on the Modeling App today?'),
        options: [
            { label: N_('Yes, a clear improvement') },
            { label: N_('Somewhat better') },
            { label: N_('About the same') },
            { label: N_('Worse') },
            { label: N_('I do not know the app well enough to say') },
        ],
    },
    {
        id: 'gs-feedback-look-into',
        question: N_('What else should we look into?'),
        help: N_('A step to change, something missing, an idea. A few words is enough. Anonymous.'),
    },
];
