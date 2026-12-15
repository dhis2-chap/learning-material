import type { LiveQuestion, QuizQuestion } from '@learning-material/deck';
import { N_ } from '@learning-material/deck/i18n';

/**
 * The quick questions of Session 1, one set per part of the session. Answers are saved under each `id`, so never
 * reuse an id for a different question: give a rewritten question a new id. The results page
 * (for-trainers/quiz-results) reads these to show the question text next to the totals.
 */

/** Part 1: what we call things. Modeling package, configured model, trained model. */
export const TERMINOLOGY_QUESTIONS: QuizQuestion[] = [
    {
        id: 's1-term-1',
        question: N_('You run an evaluation with the EWARS model in Chap using its default configuration. What did you run the evaluation on?'),
        options: [
            {
                label: N_('Still a modeling package: you changed nothing'),
                explanation: N_('The package is the code with its choices open. Keeping the defaults is making those choices, so it is now a configured model.'),
            },
            {
                label: N_('A configured model'),
                correct: true,
                explanation: N_('Every choice is made, even if you took the defaults. This is the thing Chap can train and run.'),
            },
            {
                label: N_('A trained model'),
                explanation: N_('Training comes later, when Chap fits the configured model to your historical data.'),
            },
        ],
    },
    {
        id: 's1-term-4',
        question: N_('Chap shows you a forecast for next month. Which stage of the model produced it?'),
        options: [
            {
                label: N_('The modeling package'),
                explanation: N_('The package has open choices and has seen no data. It cannot forecast until it is configured and trained.'),
            },
            {
                label: N_('The configured model'),
                explanation: N_('Close: the configured model is what Chap trains, and what a score belongs to. But it has to learn from your data before it can forecast.'),
            },
            {
                label: N_('The trained model'),
                correct: true,
                explanation: N_('Every forecast comes from a trained model: the configured model after it learned from your historical data.'),
            },
        ],
    },
    {
        id: 's1-term-3',
        question: N_('A report says “the model worked well”. Why is that sentence hard to act on?'),
        options: [
            {
                label: N_('It is fine: a model is a model'),
                explanation: N_('“A model” can mean the package, one configured model, or one trained model. Each can do well or badly on its own.'),
            },
            {
                label: N_('“A model” can mean the package, a configured model or a trained model, so you cannot tell what was tested'),
                correct: true,
                explanation: N_('To repeat the result you need to know the choices made and the data it was trained on.'),
            },
            {
                label: N_('It should say which country'),
                explanation: N_('The country helps, but the same package with other choices or other training data is a different model.'),
            },
        ],
    },
    {
        // Asked next to a chart: seasonal median tested on 2025 (the slide draws it).
        id: 's1-eval-plot-1',
        question: N_('The blue line is very close to what happened. Is this a good forecast?'),
        options: [
            {
                label: N_('Yes: the line is close to the orange, and the band covers what happened'),
                explanation: N_('The line is close, but the band does not cover it: half of the orange points sit outside the light band, so the forecast is more certain than it should be.'),
            },
            {
                label: N_('Not quite: the band is too narrow, so many real values fall outside it'),
                correct: true,
                explanation: N_('Only half of the real values are inside the light band, where about 8 in 10 should be. The line is close, but the forecast claims more certainty than it has.'),
            },
            {
                label: N_('No: it is a step behind, and only rises after cases have risen'),
                explanation: N_('The line rises with the cases, not after them. The problem is the band, not the timing.'),
            },
        ],
    },
];

/** Part 2: baselines. Pen-and-paper rules that every model must beat. */
export const BASELINE_QUESTIONS: QuizQuestion[] = [
    {
        id: 's1-base-1',
        question: N_('Which of these describes a baseline in Chap?'),
        options: [
            {
                label: N_('A simple rule on past cases that still gives a band of possible values'),
                correct: true,
                explanation: N_('A baseline uses only past cases, but it must give samples, not one number, so it can be scored like any other model.'),
            },
            {
                label: N_('A simple rule on past cases that gives one number per month'),
                explanation: N_('Close, but a baseline must give samples that form a band, or it cannot be scored the way the models are.'),
            },
            {
                label: N_('A simple model that also uses rainfall and temperature'),
                explanation: N_('A baseline uses past cases only. Climate data is what the real models add.'),
            },
            {
                label: N_('A model you set up before each evaluation'),
                explanation: N_('There is nothing to set up. The baselines have no settings and run on their own in every evaluation.'),
            },
        ],
    },
    {
        id: 's1-base-4',
        question: N_('On the same months, a new model is off by 35 cases on average. Seasonal median, a pen-and-paper rule, is off by 30. What does that tell you?'),
        options: [
            {
                label: N_('The new model is worse than a simple rule'),
                correct: true,
                explanation: N_('Lower is better, and 35 is more than 30. The model needs more data and effort, and still does worse than the rule.'),
            },
            {
                label: N_('The new model is good: 35 is a small number'),
                explanation: N_('Whether 35 is small depends on the district. Next to the baseline’s 30, it is worse.'),
            },
            {
                label: N_('Nothing: you cannot compare a model with a baseline'),
                explanation: N_('Comparing on the same months is exactly what baselines are for.'),
            },
        ],
    },
    {
        id: 's1-base-3',
        question: N_('A colleague adds a well-known advanced model to the evaluation “as a baseline”. Which word fits better?'),
        options: [
            {
                label: N_('Baseline, because it is there for comparison'),
                explanation: N_('A baseline is a pen-and-paper rule on past cases. This model has climate inputs and settings of its own.'),
            },
            {
                label: N_('Comparison model'),
                correct: true,
                explanation: N_('A more advanced model used for comparison is a comparison model. The baselines are the simple rules Chap runs on its own.'),
            },
            {
                label: N_('Persistence'),
                explanation: N_('Persistence is one particular baseline: carry the last month forward. An advanced model is not that.'),
            },
        ],
    },
];

/** Part 3: metrics. One number from the forecast and the truth, and how to read it. */
export const METRIC_QUESTIONS: QuizQuestion[] = [
    {
        id: 's1-metric-1',
        question: N_('Why does Chap score forecasts with metrics instead of only looking at plots?'),
        options: [
            {
                label: N_('A metric is the same calculation every time, so it works for many districts and periods at once'),
                correct: true,
                explanation: N_('A metric turns the forecast samples and the real cases into one number, the same way for every district and period.'),
            },
            {
                label: N_('A metric shows more detail than a plot'),
                explanation: N_('The plot shows more detail for one district. The metric sums it up into one number so you can compare many.'),
            },
            {
                label: N_('A metric does not need the real cases'),
                explanation: N_('Every metric compares the forecast samples with what really happened. Without the real cases there is nothing to score.'),
            },
        ],
    },
    {
        id: 's1-metric-2',
        question: N_('Two models have the same middle line, but one has a much wider band. Which metric tells them apart?'),
        options: [
            {
                label: N_('MAE'),
                explanation: N_('MAE looks only at the middle line, so both models get the same score.'),
            },
            {
                label: N_('CRPS'),
                correct: true,
                explanation: N_('CRPS scores all the predicted values (samples), which the band is a picture of. Chap computes it on log(1 + cases), so a big district does not drown out a small one.'),
            },
            {
                label: N_('Neither: the band does not count'),
                explanation: N_('The band is a picture of the predicted values, and they are part of the forecast. CRPS scores all of them, and coverage checks how often the real value fell inside the band.'),
            },
        ],
    },
];

export const ALL_QUESTIONS: QuizQuestion[] = [...TERMINOLOGY_QUESTIONS, ...BASELINE_QUESTIONS, ...METRIC_QUESTIONS];

/** Feedback at the end of the webinar, answered on phones. Read it before preparing the next session. */
export const FEEDBACK_QUESTIONS: LiveQuestion[] = [
    {
        id: 's1-feedback-pace',
        question: N_('How was the pace today?'),
        options: [{ label: N_('Too slow') }, { label: N_('About right') }, { label: N_('Too fast') }],
    },
    {
        id: 's1-feedback-unclear',
        question: N_('What should we explain better next week?'),
        help: N_('A few words is enough. Anonymous.'),
    },
];
