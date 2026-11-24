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

/**
 * Too certain or too uncertain: each question has a plot on the presenter's screen (slides/certainty.tsx). The counts
 * in the explanations are checked in slides/certainty.test.ts.
 */
const CERTAINTY_OPTIONS = ['Too certain', 'About right', 'Too uncertain'];
export const CERTAINTY_QUESTIONS: QuizQuestion[] = [
    {
        id: 's3-certainty-plot-1',
        question: 'Forecast 1 on the screen: count the weeks where what was reported is inside the 80% band. Is the forecast too certain, about right or too uncertain?',
        options: [
            {
                label: CERTAINTY_OPTIONS[0],
                correct: true,
                explanation: 'The median is close, but what was reported is inside the 80% band in only 4 of 12 weeks. With a wider band the forecast would have been better: the same median, more weeks inside, and a lower CRPS.',
            },
            { label: CERTAINTY_OPTIONS[1], explanation: 'An 80% band should hold about 8 of 10 weeks. This one holds 4 of 12.' },
            { label: CERTAINTY_OPTIONS[2], explanation: 'A forecast that is too uncertain has a band much wider than it needs to be. Here 8 of 12 weeks are outside the band.' },
        ],
    },
    {
        id: 's3-certainty-plot-2',
        question: 'Forecast 2 on the screen: count the weeks where what was reported is inside the 80% band. Is the forecast too certain, about right or too uncertain?',
        options: [
            { label: CERTAINTY_OPTIONS[0], explanation: 'The band is narrow, but what was reported is inside it in 10 of 12 weeks. A narrow band is fine when it holds.' },
            {
                label: CERTAINTY_OPTIONS[1],
                correct: true,
                explanation: 'Inside in 10 of 12 weeks, which is about what an 80% band promises. The band can be narrow because the median is close to what was reported.',
            },
            { label: CERTAINTY_OPTIONS[2], explanation: 'A forecast that is too uncertain has a band much wider than it needs to be. This band is narrow, and 2 of 12 weeks are outside.' },
        ],
    },
];

export const ALL_QUESTIONS: QuizQuestion[] = [...CRPS_QUESTIONS, ...CERTAINTY_QUESTIONS];
