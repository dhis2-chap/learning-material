import type { LiveQuestion, QuizQuestion } from '@learning-material/deck';

/**
 * The quick questions of Session 1, one set per part of the session. Answers are saved under each `id`, so never
 * reuse an id for a different question: give a rewritten question a new id. The results page
 * (for-trainers/quiz-results) reads these to show the question text next to the totals.
 */

/** Part 1: what we call things. Modeling package, configured model, trained model. */
export const TERMINOLOGY_QUESTIONS: QuizQuestion[] = [
    {
        id: 's1-term-1',
        question: 'You open the EWARS modeling package in Chap and keep every default setting. What do you have now?',
        options: [
            {
                label: 'Still a modeling package: you changed nothing',
                explanation: 'The package is the code with its choices open. Keeping the defaults is making those choices, so it is now a configured model.',
            },
            {
                label: 'A configured model',
                correct: true,
                explanation: 'Every choice is made, even if you took the defaults. This is the thing Chap can train and run.',
            },
            {
                label: 'A trained model',
                explanation: 'Training comes later, when Chap fits the configured model to your historical data.',
            },
        ],
    },
    {
        id: 's1-term-2',
        question: 'A developer hands you a mechanistic model and says they calibrated it on data from their country. In Chap’s words, what did they do?',
        options: [
            {
                label: 'They trained it',
                correct: true,
                explanation: 'Calibrating a model on data is training, done before you got it. Every forecast comes from a trained model.',
            },
            {
                label: 'They configured it',
                explanation: 'Configuring is choosing the inputs and settings. Fitting those settings to data is training.',
            },
            {
                label: 'Nothing special: mechanistic models do not need training',
                explanation: 'A mechanistic model has numbers in it that were fitted to data. That fitting is training, whatever it is called.',
            },
        ],
    },
    {
        id: 's1-term-3',
        question: 'A report says “the model worked well”. Why is that sentence hard to act on?',
        options: [
            {
                label: 'It is fine: a model is a model',
                explanation: '“A model” can mean the package, one configured model, or one trained model. Each can do well or badly on its own.',
            },
            {
                label: '“A model” can mean the package, a configured model or a trained model, so you cannot tell what was tested',
                correct: true,
                explanation: 'To repeat the result you need to know the choices made and the data it was trained on.',
            },
            {
                label: 'It should say which country',
                explanation: 'The country helps, but the same package with other choices or other training data is a different model.',
            },
        ],
    },
];

/** Part 2: baselines. Pen-and-paper rules that every model must beat. */
export const BASELINE_QUESTIONS: QuizQuestion[] = [
    {
        id: 's1-base-1',
        question: 'Which of these describes a baseline in Chap?',
        options: [
            {
                label: 'A simple rule on past cases that still gives a band of possible values',
                correct: true,
                explanation: 'A baseline uses only past cases, but it must give samples, not one number, so it can be scored like any other model.',
            },
            {
                label: 'A simple rule on past cases that gives one number per month',
                explanation: 'Close, but a baseline must give samples that form a band, or it cannot be scored the way the models are.',
            },
            {
                label: 'A simple model that also uses rainfall and temperature',
                explanation: 'A baseline uses past cases only. Climate data is what the real models add.',
            },
            {
                label: 'A model you set up before each evaluation',
                explanation: 'There is nothing to set up. The baselines have no settings and run on their own in every evaluation.',
            },
        ],
    },
    {
        id: 's1-base-2',
        question: 'A new model is off by 35 cases a month, on average. The baselines are not shown. What can you say?',
        options: [
            {
                label: 'It is good: 35 is a small number',
                explanation: '35 is small in a big district and large in a small one. A score only means something next to a baseline on the same periods.',
            },
            {
                label: 'Nothing yet: compare it with the baselines on the same periods',
                correct: true,
                explanation: 'A score means nothing alone. The model earns its place by beating the simple rules with what they lack: climate data and patterns across districts.',
            },
            {
                label: 'It is bad: a good model is never off by more than 10',
                explanation: 'There is no fixed number for “good”. What counts is doing better than the simple rules on the same data.',
            },
        ],
    },
    {
        id: 's1-base-3',
        question: 'A colleague adds a well-known advanced model to the evaluation “as a baseline”. Which word fits better?',
        options: [
            {
                label: 'Baseline, because it is there for comparison',
                explanation: 'A baseline is a pen-and-paper rule on past cases. This model has climate inputs and settings of its own.',
            },
            {
                label: 'Comparison model',
                correct: true,
                explanation: 'A more advanced model used for comparison is a comparison model. The baselines are the simple rules Chap runs on its own.',
            },
            {
                label: 'Naive model',
                explanation: 'The naive model is one particular baseline: the average month with a narrow band. An advanced model is not that.',
            },
        ],
    },
];

/** Part 3: metrics. One number from the forecast and the truth, and how to read it. */
export const METRIC_QUESTIONS: QuizQuestion[] = [
    {
        id: 's1-metric-1',
        question: 'Why does Chap score forecasts with metrics instead of only looking at plots?',
        options: [
            {
                label: 'A metric is the same calculation every time, so it works for many districts and periods at once',
                correct: true,
                explanation: 'A metric turns the forecast samples and the real cases into one number, the same way for every district and period.',
            },
            {
                label: 'A metric shows more detail than a plot',
                explanation: 'The plot shows more detail for one district. The metric sums it up into one number so you can compare many.',
            },
            {
                label: 'A metric does not need the real cases',
                explanation: 'Every metric compares the forecast samples with what really happened. Without the real cases there is nothing to score.',
            },
        ],
    },
    {
        id: 's1-metric-2',
        question: 'Two models have the same middle line, but one has a much wider band. Which metric tells them apart?',
        options: [
            {
                label: 'MAE',
                explanation: 'MAE looks only at the middle line, so both models get the same score.',
            },
            {
                label: 'CRPS',
                correct: true,
                explanation: 'CRPS scores the whole band. Chap computes it on log(1 + cases), so a big district does not drown out a small one.',
            },
            {
                label: 'Neither: the band does not count',
                explanation: 'The band is part of the forecast. CRPS scores it, and coverage checks how often the real value fell inside it.',
            },
        ],
    },
    {
        id: 's1-metric-3',
        question: 'A model has a skill ratio of 0.2 against the baseline. What does that mean?',
        options: [
            {
                label: 'Its score is 20% better than the baseline’s',
                correct: true,
                explanation: 'The skill ratio is 1 minus the model’s score divided by the baseline’s. 0.2 means 20% better; below 0 means worse.',
            },
            {
                label: 'Its score is 20% worse than the baseline’s',
                explanation: 'Worse than the baseline gives a negative skill ratio. A positive 0.2 means better.',
            },
            {
                label: 'It was right 20% of the time',
                explanation: 'The skill ratio compares scores, not hits. How often the real value fell inside the band is coverage.',
            },
            {
                label: 'Its CRPS is 0.2',
                explanation: 'The skill ratio is not a score on its own. It says how a score compares with the baseline’s score.',
            },
        ],
    },
];

export const ALL_QUESTIONS: QuizQuestion[] = [...TERMINOLOGY_QUESTIONS, ...BASELINE_QUESTIONS, ...METRIC_QUESTIONS];

/** Feedback at the end of the webinar, answered on phones. Read it before preparing the next session. */
export const FEEDBACK_QUESTIONS: LiveQuestion[] = [
    {
        id: 's1-feedback-pace',
        question: 'How was the pace today?',
        options: [{ label: 'Too slow' }, { label: 'About right' }, { label: 'Too fast' }],
    },
    {
        id: 's1-feedback-unclear',
        question: 'What should we explain better next week?',
        help: 'A few words is enough. Anonymous.',
    },
];
