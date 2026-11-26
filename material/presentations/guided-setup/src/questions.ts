import type { LiveQuestion } from '@learning-material/deck';

/**
 * What the room answers from their phones at the end. Answers are saved under each `id`, so never reuse an id for a
 * changed question: give it a new one. The results page (for-trainers/quiz-results) reads these.
 */
export const FEEDBACK_QUESTIONS: LiveQuestion[] = [
    {
        id: 'gs-feedback-improvement',
        question: 'Would this flow be an improvement on the Modeling App today?',
        options: [
            { label: 'Yes, a clear improvement' },
            { label: 'Somewhat better' },
            { label: 'About the same' },
            { label: 'Worse' },
            { label: 'I do not know the app well enough to say' },
        ],
    },
    {
        id: 'gs-feedback-look-into',
        question: 'What else should we look into?',
        help: 'A step to change, something missing, an idea. A few words is enough. Anonymous.',
    },
];
