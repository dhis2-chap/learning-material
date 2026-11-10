import type { QuizQuestion } from '@learning-material/deck';
import { SYNTHETIC_DISTRICT } from '@learning-material/data';

/**
 * The questions of the Session 1 practice. Answers are saved under each `id`, so never reuse an id for a
 * different question: give a rewritten question a new id. The results page (for-trainers/quiz-results) reads
 * these to show the question text next to the totals.
 */
export const QUESTIONS = {
    packageOrConfigured: {
        id: 'package-or-configured',
        question: 'A colleague takes the EWARS modeling package, chooses rainfall only, looks 2 months back, and calls it “rain2”. What is ewars_template:rain2?',
        options: [
            { label: 'A modeling package', explanation: 'The modeling package is ewars_template, with the choices still open. rain2 has them made.' },
            { label: 'A configured model', correct: true, explanation: 'Every choice is filled in, so Chap can train, test and run it.' },
            { label: 'A dataset', explanation: 'The data is what goes into the model. rain2 is a description of the model itself.' },
        ],
    },
    howManyConfigured: {
        id: 'how-many-configured-models',
        question: 'Two colleagues start from the EWARS modeling package. One uses rainfall only, the other rainfall and temperature. How many configured models do they have?',
        options: [
            { label: 'One: they used the same package', explanation: 'The package is shared, but the choices differ. Each set of choices is its own configured model.' },
            { label: 'Two', correct: true, explanation: 'Each set of choices is a configured model, and each is tested on its own.' },
            { label: 'None until they are trained on data', explanation: 'A configured model exists as soon as every choice is made. Training on data comes after.' },
        ],
    },
    trainedBefore: {
        id: 'trained-before',
        question: 'You add a mechanistic model to Chap and run it. You never pressed anything to train it. Is the forecast from a trained model?',
        options: [
            { label: 'No: nobody trained it', explanation: 'It was fitted to data before you got it, often called calibration. That is training, done earlier.' },
            { label: 'Yes: it was fitted to data before you got it', correct: true, explanation: 'Calibrating a mechanistic model on data is training. Every forecast comes from a trained model.' },
            { label: 'Only if it uses climate data', explanation: 'Climate data is what goes in. Whether it was trained depends on fitting it to data, which happened before you got it.' },
        ],
    },
    whichNotices: {
        id: 'which-baseline-notices',
        question: 'This January, cases are twice as high as in any earlier January. Whose forecast for February goes up the most?',
        options: [
            { label: 'Seasonal median', explanation: 'It looks at earlier Februaries only. One unusual January hardly changes it.' },
            { label: 'Seasonal shift persistence', correct: true, explanation: 'It starts from the latest month, so a high January gives a high February.' },
            { label: 'Global median', explanation: 'One extra month among six years of data barely moves the middle value.' },
            { label: 'Naive model', explanation: 'One extra month among six years of data moves the average only a little.' },
        ],
    },
    noSeason: {
        id: 'baseline-without-season',
        question: 'Which baseline forecasts the same number for every month, ignoring the time of year?',
        options: [
            { label: 'Seasonal median', explanation: 'It takes the middle value of the same month in earlier years, so it follows the season.' },
            { label: 'Seasonal shift persistence', explanation: 'It rises or falls the way cases usually change at this time of year.' },
            { label: 'Global median', correct: true, explanation: 'It takes the middle value of every month seen, so its forecast is a flat line.' },
        ],
    },
    beatTheBaseline: {
        id: 'beat-the-baseline',
        question: 'In a backtest, a new model is off by 40 cases a month on average. The best baseline is off by 38. What do you conclude?',
        options: [
            { label: 'The model is good: 40 cases is small', explanation: 'An error only means something next to the baseline. Here a simple rule did better.' },
            { label: 'It does not beat common sense yet, so do not use it for forecasts', correct: true, explanation: 'A model must beat the baselines to be worth the extra data, effort and trust.' },
            { label: 'Ignore the baseline: it was just lucky', explanation: 'The baselines are tested on the same periods as the model. Test more periods if you doubt it, but do not ignore them.' },
        ],
    },
    whatModelSees: {
        id: 'backtest-what-model-sees',
        question: 'In a backtest, which data may the model use to forecast a month?',
        options: [
            { label: 'All the data, including that month', explanation: 'Then it would be copying the answer. The months being tested are hidden.' },
            { label: 'Only the data before that month', correct: true, explanation: 'Like a real forecast: it only knows the past, and its forecast is compared with what was reported.' },
            { label: 'Only that month in earlier years', explanation: 'Some baselines use only that, but a backtest allows everything before the tested month.' },
        ],
    },
    narrowBand: {
        id: 'band-too-narrow',
        question: 'Only 4 in 10 of the reported values fell inside a forecast’s light band. What does that tell you?',
        options: [
            { label: 'It is very accurate', explanation: 'How close the blue line is shows accuracy. The band shows whether the model is honest about how unsure it is.' },
            { label: 'It is too sure of itself', correct: true, explanation: 'The band is too narrow: real values often fell outside it. Aim for about 8 in 10 inside.' },
            { label: 'Its band is too wide', explanation: 'A wider band would catch more real values, not fewer.' },
        ],
    },
    outbreakYear: {
        id: 'outbreak-year-winner',
        question: `Use the test above. In ${SYNTHETIC_DISTRICT.name}'s outbreak year, 2024, which baseline was off by the fewest cases?`,
        options: [
            { label: 'Seasonal median', explanation: 'It expects a usual year, so it stayed low while cases rose.' },
            { label: 'Global median', explanation: 'A flat line misses both the season and the outbreak.' },
            { label: 'Seasonal shift persistence', correct: true, explanation: 'It starts from the latest month, so it rose with the outbreak.' },
            { label: 'Naive model', explanation: 'A flat line misses both the season and the outbreak.' },
        ],
    },
} satisfies Record<string, QuizQuestion>;

export const OPEN_QUESTION = {
    id: 'most-unclear',
    question: 'What was most unclear in Session 1, or in these questions?',
};

export const ALL_QUESTIONS: QuizQuestion[] = Object.values(QUESTIONS);
