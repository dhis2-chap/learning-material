import type { QuizQuestion } from '@learning-material/deck';

/**
 * The quick questions of Session 3. Answers are saved under each `id`, so never reuse an id for a different question:
 * give a rewritten question a new id. The results page (for-trainers/quiz-results) reads these to show the question
 * text next to the totals.
 */

/** The recap of CRPS: the same MAE, a different CRPS. */
export const CRPS_QUESTIONS: QuizQuestion[] = [
    {
        id: 's3-crps-same-mae',
        question: 'Two models have the same MAE. Model A has a lower CRPS than model B. What does that tell you?',
        options: [
            {
                label: 'Model A’s median is closer to what was reported',
                explanation: 'The MAE is the same, so on average the medians are equally close. The difference is in the bands.',
            },
            {
                label: 'Model A’s band fits what was reported better',
                correct: true,
                explanation: 'CRPS also looks at the band. With the same MAE, the difference comes from the bands: model A’s fits what was reported better than model B’s.',
            },
            {
                label: 'Nothing: with the same MAE the models are equally good',
                explanation: 'MAE looks only at the median. Two models with the same MAE can have very different bands.',
            },
        ],
    },
];

export const ALL_QUESTIONS: QuizQuestion[] = [...CRPS_QUESTIONS];
