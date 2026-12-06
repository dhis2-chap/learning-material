import type { QuizQuestion } from '@learning-material/deck';
import { N_ } from '@learning-material/deck/i18n';

/**
 * The questions of the Session 1 practice, one set per part of the session. Answers are saved under each `id`, so
 * never reuse an id for a different question: give a rewritten question a new id. The results page
 * (for-trainers/quiz-results) reads these to show the question text next to the totals; `RETIRED_QUESTIONS` keeps
 * the text of questions no longer asked, so old answers still read.
 */
export const QUESTIONS = {
    // Part 1: what is a model? ---------------------------------------------------------------------------------
    packageOrConfigured: {
        id: 'package-or-configured',
        question: N_('A colleague takes the EWARS modeling package, decides that it should only use rainfall as a covariate and calls it “rain2”. What is ewars_template:rain2?'),
        options: [
            { label: N_('A modeling package'), explanation: N_('The modeling package is ewars_template, with the choices still open. rain2 has them made.') },
            { label: N_('A configured model'), correct: true, explanation: N_('Every choice is filled in, so Chap can train, test and run it.') },
            { label: N_('A dataset'), explanation: N_('The data is what goes into the model. rain2 is a description of the model itself.') },
        ],
    },
    howManyConfigured: {
        id: 'how-many-configured-models',
        question: N_('Two colleagues start from the EWARS modeling package. One uses rainfall only, the other rainfall and temperature. How many configured models do they have?'),
        options: [
            { label: N_('One: they used the same package'), explanation: N_('The package is shared, but the choices differ. Each set of choices is its own configured model.') },
            { label: N_('Two'), correct: true, explanation: N_('Each set of choices is a configured model, and each is tested on its own.') },
            { label: N_('None until they are trained on data'), explanation: N_('A configured model exists as soon as every choice is made. Training on data comes after.') },
        ],
    },
    trainedInsidePredict: {
        id: 'trained-inside-predict',
        question: N_('A package trains itself every time it forecasts, as one step. You never pressed “train”. Is the forecast from a trained model?'),
        options: [
            { label: N_('No: nobody trained it'), explanation: N_('Training happened inside the forecast step. The model still learned from your historical data first.') },
            { label: N_('Yes: it learned from your data as part of forecasting'), correct: true, explanation: N_('Every forecast comes from a trained model. Here the training just hides inside the predict step.') },
            { label: N_('Only if you changed the default settings'), explanation: N_('Keeping the defaults still gives a configured model, and training happens whether or not you changed anything.') },
        ],
    },

    // Part 2: baseline models ----------------------------------------------------------------------------------
    followsLatestMonth: {
        id: 'baselines-that-follow-the-latest-month',
        question: N_('This January, cases are twice as high as in any earlier January. Which baselines raise their forecast for February because of it?'),
        options: [
            { label: N_('Persistence and seasonal shift persistence'), correct: true, explanation: N_('Both start from the latest month, so a high January gives a high February. The two medians hardly move.') },
            { label: N_('Seasonal median and global median'), explanation: N_('A median is the middle value of many months. One unusual January barely changes it.') },
            { label: N_('All four'), explanation: N_('The two medians take the middle value over six years of data, so one month barely moves them.') },
            { label: N_('None: baselines only look at earlier years'), explanation: N_('Persistence and seasonal shift persistence use only the latest month.') },
        ],
    },
    flatAtUsualLevel: {
        id: 'flat-at-the-usual-level',
        question: N_('Which baseline forecasts a flat line at the district’s usual level, the middle value of every month it has seen?'),
        options: [
            { label: N_('Global median'), correct: true, explanation: N_('It takes the middle value of all months, so its forecast ignores both the season and the latest month.') },
            { label: N_('Persistence'), explanation: N_('Its forecast is flat too, but at the latest month’s level, not the usual level.') },
            { label: N_('Seasonal median'), explanation: N_('It takes the middle value of the same month in earlier years, so it follows the season.') },
            { label: N_('Seasonal shift persistence'), explanation: N_('It starts from the latest month and moves it the way cases usually change at this time of year.') },
        ],
    },
    baselineBand: {
        id: 'why-a-baseline-gives-a-band',
        question: N_('A baseline is a pen-and-paper rule. Why does Chap still make it give a band of possible values, not one number?'),
        options: [
            { label: N_('So it can be scored with the same metrics as every other model'), correct: true, explanation: N_('Chap scores forecasts as samples. A baseline that gave one number could not be compared with the models.') },
            { label: N_('Because a wider band always scores better'), explanation: N_('A band that is too wide is punished by CRPS and shows up in coverage. The band is there to be honest, not to look good.') },
            { label: N_('Because the rule itself is uncertain'), explanation: N_('The rule is exact. The band says how far past months have strayed from what the rule would have said.') },
        ],
    },
    comparisonModel: {
        id: 'comparison-model',
        question: N_('A colleague adds a well-known published model to the evaluation “as a baseline”, to compare against. Which word fits?'),
        options: [
            { label: N_('Baseline'), explanation: N_('A baseline is a simple rule on past cases, with no configuration. A published model with climate inputs is more than that.') },
            { label: N_('Comparison model'), correct: true, explanation: N_('An advanced model used for comparison is a comparison model. The baselines are the simple rules Chap runs on its own.') },
            { label: N_('Trained model'), explanation: N_('It will be trained, like every model in the evaluation. That does not say what role it plays.') },
        ],
    },
    whatModelSees: {
        id: 'backtest-what-model-sees',
        question: N_('In a backtest, which data may the model use to forecast a month?'),
        options: [
            { label: N_('All the data, including that month'), explanation: N_('Then it would be copying the answer. The months being tested are hidden.') },
            { label: N_('Only the data before that month'), correct: true, explanation: N_('Like a real forecast: it only knows the past, and its forecast is compared with what was reported.') },
            { label: N_('Only that month in earlier years'), explanation: N_('Some baselines use only that, but a backtest allows everything before the tested month.') },
        ],
    },
    narrowBand: {
        id: 'band-too-narrow',
        question: N_('Only 4 in 10 of the reported values fell inside a forecast’s light band. What does that tell you?'),
        options: [
            { label: N_('It is very accurate'), explanation: N_('How close the blue line is shows accuracy. The band shows whether the model is honest about how unsure it is.') },
            { label: N_('It is too sure of itself'), correct: true, explanation: N_('The band is too narrow: real values often fell outside it. Aim for about 8 in 10 inside.') },
            { label: N_('Its band is too wide'), explanation: N_('A wider band would catch more real values, not fewer.') },
        ],
    },

    // Part 3: metrics ------------------------------------------------------------------------------------------
    whyMetrics: {
        id: 'why-metrics-at-scale',
        question: N_('You have 50 districts, 3 test years and 5 models. What does a metric give you that the plots do not?'),
        options: [
            { label: N_('One number per model, computed the same way every time, so the models can be ranked'), correct: true, explanation: N_('Hundreds of plots are read differently by every reader. A metric sums them up the same way for everyone.') },
            { label: N_('More detail about each district'), explanation: N_('The plot has more detail for one district. The metric gives up detail to make many districts comparable.') },
            { label: N_('A score that does not need the real cases'), explanation: N_('Every metric compares the forecast with what really happened. Without the real cases there is nothing to score.') },
        ],
    },
    bandMetric: {
        id: 'which-metric-sees-the-band',
        question: N_('Two forecasts have the same middle line. One has a band so narrow that the real value falls outside it most months. Which metric punishes it?'),
        options: [
            { label: N_('MAE'), explanation: N_('MAE measures how far the middle line is from the real value. The band does not enter.') },
            { label: N_('RMSE'), explanation: N_('RMSE also looks only at the middle line; it just counts big misses extra.') },
            { label: N_('CRPS'), correct: true, explanation: N_('CRPS scores the whole forecast: all the predicted values, not only the middle line. Being sure only pays off when you are right.') },
        ],
    },
    skillRatio: {
        id: 'skill-ratio-reading',
        question: N_('On the same backtest, a model’s CRPS is 0.12 and seasonal shift persistence’s is 0.15. How does Chap report that?'),
        options: [
            { label: N_('20% better than the baseline'), correct: true, explanation: N_('1 − 0.12 ÷ 0.15 = 0.2. Chap calls it the skill ratio, and always names the baseline it is against.') },
            { label: N_('0.03 cases better'), explanation: N_('CRPS on the log scale has no unit. The difference only means something as a share of the baseline’s score.') },
            { label: N_('20% worse than the baseline'), explanation: N_('Lower CRPS is better, and 0.12 is lower than 0.15.') },
            { label: N_('80% better than the baseline'), explanation: N_('0.12 ÷ 0.15 is 0.8, so the model keeps 80% of the baseline’s error: that is 20% better, not 80%.') },
        ],
    },
} satisfies Record<string, QuizQuestion>;

/** Questions from the first version of this practice, no longer asked. Kept so saved answers still show their text. */
export const RETIRED_QUESTIONS: QuizQuestion[] = [
    {
        id: 'trained-before',
        question: N_('You add a mechanistic model to Chap and run it. You never pressed anything to train it. Is the forecast from a trained model?'),
        options: [
            { label: N_('No: nobody trained it'), explanation: N_('It was fitted to data before you got it, often called calibration. That is training, done earlier.') },
            { label: N_('Yes: it was fitted to data before you got it'), correct: true, explanation: N_('Calibrating a mechanistic model on data is training. Every forecast comes from a trained model.') },
            { label: N_('Only if it uses climate data'), explanation: N_('Climate data is what goes in. Whether it was trained depends on fitting it to data, which happened before you got it.') },
        ],
    },
    {
        id: 'which-baseline-notices',
        question: N_('This January, cases are twice as high as in any earlier January. Whose forecast for February goes up the most?'),
        options: [
            { label: N_('Seasonal median'), explanation: N_('It looks at earlier Februaries only. One unusual January hardly changes it.') },
            { label: N_('Seasonal shift persistence'), correct: true, explanation: N_('It starts from the latest month, so a high January gives a high February.') },
            { label: N_('Global median'), explanation: N_('One extra month among six years of data barely moves the middle value.') },
            { label: N_('Naive model'), explanation: N_('One extra month among six years of data moves the average only a little.') },
        ],
    },
    {
        id: 'baseline-without-season',
        question: N_('Which baseline forecasts the same number for every month, ignoring the time of year?'),
        options: [
            { label: N_('Seasonal median'), explanation: N_('It takes the middle value of the same month in earlier years, so it follows the season.') },
            { label: N_('Seasonal shift persistence'), explanation: N_('It rises or falls the way cases usually change at this time of year.') },
            { label: N_('Global median'), correct: true, explanation: N_('It takes the middle value of every month seen, so its forecast is a flat line.') },
        ],
    },
    {
        id: 'beat-the-baseline',
        question: N_('In a backtest, a new model is off by 40 cases a month on average. The best baseline is off by 38. What do you conclude?'),
        options: [
            { label: N_('The model is good: 40 cases is small'), explanation: N_('An error only means something next to the baseline. Here a simple rule did better.') },
            { label: N_('It does not beat common sense yet, so do not use it for forecasts'), correct: true, explanation: N_('A model must beat the baselines to be worth the extra data, effort and trust.') },
            { label: N_('Ignore the baseline: it was just lucky'), explanation: N_('The baselines are tested on the same periods as the model. Test more periods if you doubt it, but do not ignore them.') },
        ],
    },
    {
        id: 'outbreak-year-winner',
        question: N_('In the district’s outbreak year, 2024, which baseline was off by the fewest cases?'),
        options: [
            { label: N_('Seasonal median'), explanation: N_('It expects a usual year, so it stayed low while cases rose.') },
            { label: N_('Global median'), explanation: N_('A flat line misses both the season and the outbreak.') },
            { label: N_('Seasonal shift persistence'), correct: true, explanation: N_('It starts from the latest month, so it rose with the outbreak.') },
            { label: N_('Naive model'), explanation: N_('A flat line misses both the season and the outbreak.') },
        ],
    },
];

export const OPEN_QUESTION = {
    id: 'most-unclear',
    question: N_('What was most unclear in Session 1, or in these questions?'),
};

/** The questions asked now, in order. */
export const ALL_QUESTIONS: QuizQuestion[] = Object.values(QUESTIONS);
/** Every question answers may have been saved under, for the results page. */
export const RESULT_QUESTIONS: QuizQuestion[] = [...ALL_QUESTIONS, ...RETIRED_QUESTIONS];
