import type { LiveQuestion, QuizQuestion } from '@learning-material/deck';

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
                explanation: 'The MAE is the same, so on average the medians are equally close. The difference is in how the predicted values are spread.',
            },
            {
                label: 'Model A’s predicted values fit what was reported better',
                correct: true,
                explanation: 'CRPS looks at all the predicted values, not only the median. With the same MAE, the difference comes from how they are spread: model A’s spread fits what was reported better than model B’s. The bands in the plot show the spread.',
            },
            {
                label: 'Nothing: with the same MAE the models are equally good',
                explanation: 'MAE looks only at the median. Two models with the same MAE can spread their predicted values very differently.',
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

/** After the slides on selection bias: what it is, when it is larger, where it comes from, and which number to report. */
export const SELECTION_BIAS_QUESTIONS: QuizQuestion[] = [
    {
        id: 's3-selection-bias-what',
        question: 'What is selection bias in a model evaluation?',
        options: [
            {
                label: 'How much better the model you picked looks in the evaluation than it can be expected to do on new data',
                correct: true,
                explanation: 'The best model is partly good and partly lucky. The luck does not carry over to new data.',
            },
            {
                label: 'That the provinces in the data are not representative of the country',
                explanation: 'That is close to selection bias in epidemiology. Here it is about picking the best of many models.',
            },
            {
                label: 'That a model’s forecasts are always too high or too low',
                explanation: 'That is an error in one model. Selection bias comes from picking the best of many models.',
            },
        ],
    },
    {
        id: 's3-selection-bias-more-models',
        question: 'Two teams use the same data. Team A compares 3 configured models, team B compares 50. In both, the best one is 10% better than the baseline model. Which team should expect the larger drop on new data?',
        options: [
            { label: 'Team A', explanation: 'With few models there is less room for a lucky winner, so more of the lead is expected to hold.' },
            {
                label: 'Team B',
                correct: true,
                explanation: 'The more models you compare, the more likely the best one has also been lucky. Team B’s pick may well be a good model, but its score is more optimistic.',
            },
            { label: 'Both the same', explanation: 'The score is the same, but more of team B’s lead is expected to be luck.' },
        ],
    },
    {
        id: 's3-selection-bias-one-model',
        question: 'You evaluate only one configured model, decided on before you saw any scores. It is 10% better than the baseline model. Is there selection bias in that score?',
        options: [
            {
                label: 'No',
                correct: true,
                explanation: 'Selection bias comes from picking the best of many by their scores. Here nothing was picked. The next year can still be better or worse, but that is not selection bias.',
            },
            { label: 'Yes', explanation: 'Selection bias comes from picking the best of many by their scores. Here nothing was picked.' },
        ],
    },
    {
        id: 's3-selection-bias-report',
        question: 'The best model in an evaluation is 20% better than the baseline model. Chap estimates the bias at 5 percentage points. How much better do you expect it to be on new data?',
        options: [
            { label: '25%', explanation: 'The bias is how much better the picked model looks than it is. Take it off the score, do not add it.' },
            { label: '20%', explanation: 'That is the score on the evaluation. Part of the lead is luck, and it is gone on new data.' },
            { label: '15%', correct: true, explanation: 'The score on the evaluation minus the estimated bias: 20% − 5 percentage points = 15%. It is a rough figure, and the next year can still be better or worse.' },
            { label: '5%', explanation: '5 percentage points is the part of the lead that is expected to be luck, not what is left.' },
        ],
    },
];

export const ALL_QUESTIONS: QuizQuestion[] = [...CRPS_QUESTIONS, ...CERTAINTY_QUESTIONS, ...SELECTION_BIAS_QUESTIONS];

/** Feedback at the end of the webinar, answered on phones: the same two questions as Session 2. */
export const FEEDBACK_QUESTIONS: LiveQuestion[] = [
    {
        id: 's3-feedback-pace',
        question: 'How was the pace today?',
        options: [{ label: 'Too slow' }, { label: 'About right' }, { label: 'Too fast' }],
    },
    {
        id: 's3-feedback-unclear',
        question: 'What was unclear today?',
        help: 'A few words is enough. Anonymous.',
    },
];
