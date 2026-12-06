import type { LiveQuestion, QuizQuestion } from '@learning-material/deck';
import { N_ } from '@learning-material/deck/i18n';

/**
 * The quick questions of Session 2, one set per part of the session. Answers are saved under each `id`, so never
 * reuse an id for a different question: give a rewritten question a new id. The results page
 * (for-trainers/quiz-results) reads these to show the question text next to the totals.
 */

/** Part 1: the recap. CRPS against MAE, coverage, and data leakage. */
export const RECAP_QUESTIONS: QuizQuestion[] = [
    {
        id: 's2-recap-crps',
        question: N_('Two models have the same median every week. One of them has a much wider band. Which metric can tell them apart?'),
        options: [
            {
                label: N_('MAE'),
                explanation: N_('MAE measures from the median only. The two medians are the same, so MAE is the same.'),
            },
            {
                label: N_('CRPS'),
                correct: true,
                explanation: N_('CRPS measures from every point the model thinks could happen, so the spread counts too.'),
            },
            {
                label: N_('Neither: a metric only looks at the median'),
                explanation: N_('That is true for MAE. CRPS measures from every point, so the spread counts too.'),
            },
        ],
    },
    {
        id: 's2-recap-coverage',
        question: N_('What was reported is inside a model’s 80% band in 4 of 10 weeks. What does that tell you?'),
        options: [
            {
                label: N_('The model is too unsure: its band is too wide'),
                explanation: N_('A band that is too wide would hold what was reported in more than 8 of 10 weeks, not fewer.'),
            },
            {
                label: N_('The model is too sure: its band is too narrow'),
                correct: true,
                explanation: N_('The 80% band should hold what was reported in about 8 of 10 weeks. Much lower means the model is too sure.'),
            },
            {
                label: N_('Nothing: 4 of 10 is normal for an 80% band'),
                explanation: N_('We expect about 8 of 10. Coverage this low is a clear sign that something is off.'),
            },
        ],
    },
    {
        id: 's2-recap-leakage',
        question: N_('A model is also trained on the weeks it forecasts, and gets a much better score than in a backtest. Which score do you trust?'),
        options: [
            {
                label: N_('The better score: the model had more data to train on'),
                explanation: N_('The extra data is the weeks it forecasts. A real forecast never has those, so the score looks better than the model is.'),
            },
            {
                label: N_('The backtest'),
                correct: true,
                explanation: N_('In a backtest the model sees only the weeks before, as in a real forecast. The other score has data leakage.'),
            },
            {
                label: N_('The average of the two'),
                explanation: N_('The better score has data leakage. Mixing it in still makes the model look better than it is.'),
            },
        ],
    },
];

/** Parts 2 and 3, asked together after part 3: what the flow is for, and what happens when you try many models. */
export const CHOOSING_QUESTIONS: QuizQuestion[] = [
    {
        id: 's2-choose-same',
        question: N_('You want to compare five configured models. What must be the same for all of them?'),
        options: [
            {
                label: N_('The modeling package'),
                explanation: N_('Configured models from different modeling packages can be compared, as long as they are backtested in the same way.'),
            },
            {
                label: N_('The data and the metric'),
                correct: true,
                explanation: N_('Run a backtest of every configured model on the same data, and compute the same metrics for all.'),
            },
            {
                label: N_('The covariates'),
                explanation: N_('Configured models often differ in covariates. That is one of the things you compare.'),
            },
        ],
    },
    {
        id: 's2-choose-compare',
        question: N_('In the table, a configured model is 12% better than the baseline model on CRPS. What does that mean?'),
        options: [
            {
                label: N_('Its CRPS is 12% lower than the baseline model’s'),
                correct: true,
                explanation: N_('For CRPS, lower is better. Chap shows how much lower the score is than the baseline model’s, as a share.'),
            },
            {
                label: N_('Its CRPS is 12% higher than the baseline model’s'),
                explanation: N_('For CRPS, lower is better. A higher CRPS would show as worse than the baseline model.'),
            },
            {
                label: N_('It is right in 12% more of the weeks'),
                explanation: N_('CRPS does not count right and wrong weeks. It measures how far the forecast is from what was reported.'),
            },
        ],
    },
    {
        id: 's2-choose-none-better',
        question: N_('No configured model in the table is better than the baseline model on CRPS. What do you do?'),
        options: [
            {
                label: N_('Pick the one with the best CRPS anyway'),
                explanation: N_('It is still worse than the baseline model, so it is not worth its extra data and effort.'),
            },
            {
                label: N_('Consider using the baseline model'),
                correct: true,
                explanation: N_('A model should beat the baseline model. If none does, the baseline model is the best you have.'),
            },
            {
                label: N_('Switch to a metric where one of them is better'),
                explanation: N_('Choosing the metric after seeing the scores makes a model look better than it is.'),
            },
        ],
    },
    {
        id: 's2-many-score',
        question: N_('You evaluate 100 configured models. The best one is 5% better than the baseline model. What do you expect on new data?'),
        options: [
            {
                label: N_('About 5% better: a backtest is a fair picture'),
                explanation: N_('It is a fair picture of one model. The best of many has often also been lucky, so its score is too optimistic.'),
            },
            {
                label: N_('Less than 5% better, and maybe not better at all'),
                correct: true,
                explanation: N_('The best of many is often both good and lucky. On new data the luck is gone.'),
            },
            {
                label: N_('More than 5% better: more models give a better pick'),
                explanation: N_('The pick does get better with more models. But its score looks better than it really is, not worse.'),
            },
        ],
    },
    {
        id: 's2-many-risky',
        question: N_('When is trying many models most risky?'),
        options: [
            {
                label: N_('When several models are each clearly better than the baseline model'),
                explanation: N_('This is the safer case. A new model that beats these is likely to be good.'),
            },
            {
                label: N_('When you only try models you expect to do well'),
                explanation: N_('This lowers the risk. Fewer tries means less room for a lucky winner.'),
            },
            {
                label: N_('When most are no better than the baseline model, and you keep trying until one is'),
                correct: true,
                explanation: N_('Try enough models and one will beat the baseline model by chance. That model has most likely been lucky.'),
            },
        ],
    },
];

export const ALL_QUESTIONS: QuizQuestion[] = [...RECAP_QUESTIONS, ...CHOOSING_QUESTIONS];

/** Feedback at the end of the webinar, answered on phones. Read it before preparing the next session. */
export const FEEDBACK_QUESTIONS: LiveQuestion[] = [
    {
        id: 's2-feedback-pace',
        question: N_('How was the pace today?'),
        options: [{ label: N_('Too slow') }, { label: N_('About right') }, { label: N_('Too fast') }],
    },
    {
        id: 's2-feedback-unclear',
        question: N_('What should we explain better next week?'),
        help: N_('A few words is enough. Anonymous.'),
    },
];
