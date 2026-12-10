import type { QuizOption, QuizQuestion } from '@learning-material/deck';
import { N_ } from '@learning-material/deck/i18n';

export interface QuizSection {
    title: string;
    questions: QuizQuestion[];
}

/**
 * The questions, one set per part, on what the seminar taught (Parts 1 to 5, the guide to the backtest parameters).
 * Answers are saved under each `id`, so never reuse an id for a different question: give a rewritten question a new
 * id. The results page (for-trainers/quiz-results) reads them to show the question text next to the totals.
 */
const PARTS: QuizSection[] = [
    {
        title: N_('Baseline models'),
        questions: [
            {
                id: 'what-is-a-baseline',
                question: N_('What is a baseline model in Chap?'),
                options: [
                    { label: N_('The best model found in an earlier evaluation, kept to compare new models with'), explanation: N_('A baseline model is not picked for being good. It is a simple rule that any model should beat.') },
                    { label: N_('A simple rule that uses only past cases'), correct: true, explanation: N_('A person could follow it with pen and paper. Chap runs the baseline models in every evaluation.') },
                    { label: N_('A model that uses rainfall and temperature, as well as past cases'), explanation: N_('Climate data is what other models add. A baseline model uses only past cases.') },
                    { label: N_('The data a model is trained on'), explanation: N_('That is the training data. A baseline model is a model, one that follows a simple rule.') },
                ],
            },
            {
                id: 'which-baseline-rule',
                question: N_('Which baseline model starts from the last period it saw, then rises or falls the way cases usually changed at that time of year?'),
                options: [
                    { label: N_('Global median'), explanation: N_('Global median gives the same forecast every period, from all the periods it has seen.') },
                    { label: N_('Seasonal median'), explanation: N_('Seasonal median takes the middle value of the same month in earlier years. It ignores whether this year is higher or lower than usual.') },
                    { label: N_('Seasonal shift persistence'), correct: true, explanation: N_('It follows the current level and the season. It is the default baseline model in Chap.') },
                    { label: N_('Persistence'), explanation: N_('Persistence forecasts the last period unchanged, so it ignores the season.') },
                ],
            },
            {
                id: 'worse-than-baseline',
                question: N_('A model that uses rainfall and temperature scores worse on CRPS than seasonal shift persistence, on the same backtest. What does that tell you?'),
                options: [
                    { label: N_('The model is still better, because it uses climate data and the baseline model does not'), explanation: N_('Using more data does not make a forecast better. The comparison says that here it did not.') },
                    { label: N_('Nothing: a model and a baseline model cannot be compared on the same metric'), explanation: N_('They can, when they are evaluated on the same data with the same backtest. That is what baseline models are for.') },
                    { label: N_('The baseline model is overfitted to this backtest, so its score is too good'), explanation: N_('A baseline model follows a fixed simple rule, so it has little to overfit with.') },
                    { label: N_('The model is not worth its extra data and effort, so do not put it into use'), correct: true, explanation: N_('A model has to beat a simple rule that uses only past cases before it is worth using.') },
                ],
            },
        ],
    },
    {
        title: N_('Metrics'),
        questions: [
            {
                id: 'mae-looks-at',
                question: N_('What does MAE look at?'),
                options: [
                    { label: N_('How far the median forecast was from what was reported, on average'), correct: true, explanation: N_('MAE uses one number per period, the median, and ignores the band around it.') },
                    { label: N_('How often what was reported fell inside the band'), explanation: N_('That is coverage.') },
                    { label: N_('All the possible values of the forecast'), explanation: N_('That is CRPS. MAE uses only the median.') },
                    { label: N_('Whether an alert was raised before an outbreak'), explanation: N_('That is what the outbreak metrics look at.') },
                ],
            },
            {
                id: 'crps-same-median',
                question: N_('Two models have the same median forecast every week, but one has a much narrower band. Which metric can tell which of them is better?'),
                options: [
                    { label: N_('MAE'), explanation: N_('MAE uses only the median, and the medians are the same, so it gives both the same score.') },
                    { label: N_('CRPS'), correct: true, explanation: N_('CRPS uses all the possible values, so the width of the band changes the score. Lower is better.') },
                    { label: N_('Neither: the models are the same'), explanation: N_('The medians are the same, but not the forecasts. A band that is as narrow as it can be while still holding what is reported is better.') },
                ],
            },
            {
                id: 'coverage-too-low',
                question: N_('A model’s Coverage 10-90 is 0.5: only 5 in 10 reported values fell inside its 80% band. What does that say?'),
                options: [
                    { label: N_('The model is too uncertain: its band is too wide'), explanation: N_('A band that is too wide holds more than 8 in 10 values, so coverage would be above 0.8.') },
                    { label: N_('The model is good: half of the values are inside, and that is enough'), explanation: N_('An 80% band should hold about 8 in 10 values. The aim is close to 0.8.') },
                    { label: N_('The model is too certain: its band is too narrow'), correct: true, explanation: N_('Too many reported values fall outside the band, so the forecast says it knows more than it does.') },
                    { label: N_('The median forecast is far from what was reported'), explanation: N_('Not necessarily. Coverage looks at the band, not the median. The MAE says how far the median was.') },
                ],
            },
            {
                id: 'coverage-one',
                question: N_('A model’s Coverage 10-90 is 1.0: every reported value fell inside its 80% band. Is that a good forecast?'),
                options: [
                    { label: N_('Yes: no reported value fell outside its band, so it never missed'), explanation: N_('A band wide enough to hold everything is not useful for a decision.') },
                    { label: N_('Not necessarily: its band is probably too wide'), correct: true, explanation: N_('An 80% band should hold about 8 in 10 values. One that holds all of them is likely too uncertain. Look at the CRPS and the evaluation plot too.') },
                    { label: N_('No: Coverage 10-90 should be as low as possible'), explanation: N_('Too low means a band that is too narrow. The aim for Coverage 10-90 is close to 0.8.') },
                ],
            },
        ],
    },
    {
        title: N_('Backtest parameters'),
        questions: [
            {
                id: 'backtest-trains-on',
                question: N_('In a backtest, which data may the model use for the forecast it makes at each split?'),
                options: [
                    { label: N_('All the data, also the months after the split'), explanation: N_('Then it has seen the periods it forecasts, and the score looks better than the model is. That is data leakage.') },
                    { label: N_('Everything except the period it forecasts'), explanation: N_('That is leave-one-out. It also trains on later data, which a real forecast never has.') },
                    { label: N_('Only the data that came before the split'), correct: true, explanation: N_('This is how the model is used: it knows the past and forecasts the future.') },
                    { label: N_('Only the last year before the split'), explanation: N_('A backtest lets the model use all the data before the split, not only the last year.') },
                ],
            },
            {
                id: 'which-months-scored',
                question: N_('A backtest on monthly data has 7 splits, one month apart, each forecasting 3 months ahead. Which forecasts get scored?'),
                options: [
                    { label: N_('Forecasts for the last 9 months of the data'), correct: true, explanation: N_('The 7 splits are one month apart and the last forecasts reach 3 months ahead, so every scored forecast is in the last 9 months.') },
                    { label: N_('Forecasts for every month of the data'), explanation: N_('Only what comes after the first split can be forecast and scored.') },
                    { label: N_('Forecasts for the last 3 months'), explanation: N_('Each split forecasts 3 months, and the splits are spread over the months before the end.') },
                    { label: N_('Forecasts for the first 9 months of the data'), explanation: N_('The model needs data to train on before the first split, so the splits come at the end of the data.') },
                ],
            },
            {
                id: 'more-splits',
                question: N_('What do you gain from more splits in a backtest, and what does it cost?'),
                options: [
                    { label: N_('Better forecasts from the model, at no cost, since the model is the same'), explanation: N_('More splits do not change the model. They change how many forecasts are scored.') },
                    { label: N_('Nothing: the score is the same with few splits as with many'), explanation: N_('With few splits, one lucky or unlucky stretch decides the score.') },
                    { label: N_('Forecasts further ahead, but fewer of them to score in each split'), explanation: N_('How far ahead each split forecasts is a parameter of its own.') },
                    { label: N_('More forecasts to score, but it needs more data and takes longer'), correct: true, explanation: N_('With more forecasts, one lucky or unlucky stretch counts for less. The first split moves further back, so there is less data to train on before it.') },
                ],
            },
            {
                id: 'periods-ahead',
                question: N_('How should you choose how many periods ahead each split forecasts?'),
                options: [
                    { label: N_('As far ahead as possible, to get the most forecasts'), explanation: N_('Forecasts further ahead are usually less certain. Test what the decision will use.') },
                    { label: N_('As far ahead as the decision needs'), correct: true, explanation: N_('The backtest then tests the forecasts you will act on.') },
                    { label: N_('Always one period, since that gives the best score'), explanation: N_('A good score for one period ahead says little about the forecast two or three periods ahead, if that is what the decision needs.') },
                ],
            },
        ],
    },
    {
        title: N_('Little data'),
        questions: [
            {
                id: 'flexible-model-little-data',
                question: N_('You have two years of monthly data. A flexible machine learning model with many covariates fits these two years almost perfectly. What do you expect?'),
                options: [
                    { label: N_('It will forecast well, since it fits these two years so closely'), explanation: N_('Fitting the training data closely says little about new data.') },
                    { label: N_('It may have learned random patterns, and forecast worse than a baseline model'), correct: true, explanation: N_('A flexible model needs more data. With little data it easily overfits, and only a test on data it has not seen shows how good it is.') },
                    { label: N_('It will do better than a baseline model, since it uses more covariates than past cases alone'), explanation: N_('More covariates make a model more flexible, not better. With little data they can make it worse.') },
                ],
            },
            {
                id: 'short-dataset-evaluation',
                question: N_('A model is evaluated on two years of monthly data with Chap’s default backtest. It does clearly better than the baseline models. What should you keep in mind?'),
                options: [
                    { label: N_('Nothing: a backtest is a fair test, however long the data is'), explanation: N_('It is fair, but on a short dataset it scores only a few forecasts.') },
                    { label: N_('The model was trained on the same months it was tested on'), explanation: N_('In a backtest it was not: each split trains only on what came before it.') },
                    { label: N_('Two years of monthly data is too short to train any model'), explanation: N_('Models can be trained on two years. What is limited is how much the evaluation can tell you.') },
                    { label: N_('The score comes from fewer than 12 months, so part of the season was never tested'), correct: true, explanation: N_('A short dataset gives few forecasts to score, and the model may have been lucky on easy months. Read such an evaluation with care.') },
                ],
            },
            {
                id: 'best-of-many-little-data',
                question: N_('When does the score of the best of many models say least about how it will do on new data?'),
                options: [
                    { label: N_('When few models were tried, on a lot of data'), explanation: N_('Then luck has few chances, and averages out over many scored forecasts.') },
                    { label: N_('When many models were tried, on little data'), correct: true, explanation: N_('Every model adds a chance to be lucky, and with few scored forecasts luck counts for more. We call the result selection bias.') },
                    { label: N_('It does not depend on the number of models or the data'), explanation: N_('It depends on both: the more models and the less data, the more the best score is too optimistic.') },
                ],
            },
        ],
    },
    {
        title: N_('From evaluation to routine use'),
        questions: [
            {
                id: 'check-before-setup',
                question: N_('What should you check before you create a prediction setup from an evaluation?'),
                options: [
                    { label: N_('That it beats the baseline models on the metric for your decision, with Coverage 10-90 close to 0.8'), correct: true, explanation: N_('Then the model is better than a simple rule, and its band is about as wide as it should be.') },
                    { label: N_('That the model uses climate data, such as rainfall and temperature, as well as past cases'), explanation: N_('Climate data does not make a model good. The comparison with the baseline model does.') },
                    { label: N_('That the model had the best score of all the configured models you tried in the evaluation'), explanation: N_('The best of many models looks better than it is. It still has to beat the baseline models.') },
                    { label: N_('Nothing: the prediction setup checks the model itself before its first run'), explanation: N_('The prediction setup uses the configured model you give it. Checking it is your job.') },
                ],
            },
            {
                id: 'monitor-first-runs',
                question: N_('A prediction setup has just been created from a model that passed its evaluation. When should people start acting on its forecasts?'),
                options: [
                    { label: N_('At once, since the model already passed its evaluation on past data'), explanation: N_('The evaluation was on past data. Late reporting or a change in the data pipeline only shows up once the model predicts.') },
                    { label: N_('After it has run for a while, and its forecasts were checked'), correct: true, explanation: N_('Many problems show up in the first runs, so monitor a new prediction setup before anyone acts on its forecasts.') },
                    { label: N_('Once a year, after the season, when all the cases are reported'), explanation: N_('By then the forecasts are too late for the decisions they are for. Check the first runs as their cases come in.') },
                ],
            },
            {
                id: 'late-reporting',
                question: N_('A forecast is made while the last month is only partly reported. What happens to a model that starts from the last month’s cases?'),
                options: [
                    { label: N_('Nothing: the model fills in what is missing'), explanation: N_('The model takes the cases it gets. It cannot tell that they are incomplete.') },
                    { label: N_('The run fails, so nobody sees a forecast'), explanation: N_('The run succeeds. The numbers are just too low.') },
                    { label: N_('It forecasts too low, for every period ahead'), correct: true, explanation: N_('It starts from a level that is too low and carries it into every period it forecasts.') },
                    { label: N_('It forecasts too high'), explanation: N_('Missing cases make the last month look lower than it was, so the forecast is too low.') },
                ],
            },
            {
                id: 'performance-drops-later',
                question: N_('A model in a prediction setup did well for months, and now does worse than the baseline model. What could be the reason?'),
                options: [
                    { label: N_('The data has changed: for example org units were merged, or the case definition changed'), correct: true, explanation: N_('A model trained on the old pattern is wrong for the new one. Monitoring shows the drop, so find out why before its forecasts are used.') },
                    { label: N_('Nothing has changed: a model that passed its evaluation stays good'), explanation: N_('The data and the disease can change after the evaluation, so keep following the model.') },
                    { label: N_('The model has forgotten what it learned'), explanation: N_('A trained model does not forget. The data it gets has changed, or its pattern has.') },
                ],
            },
        ],
    },
];

/** The last option of every question, so that nobody has to guess. */
const DO_NOT_KNOW: QuizOption = {
    label: N_('I don’t know'),
    unsure: true,
    explanation: N_('Thank you, that is useful for us to know. Go on to the next question.'),
};

export const SECTIONS: QuizSection[] = PARTS.map(section => ({
    ...section,
    questions: section.questions.map(question => ({ ...question, options: [...question.options, DO_NOT_KNOW] })),
}));

/** The last slide, after the quiz. The results page lists what was written. */
export const CLOSING_QUESTION = {
    id: 'still-unclear',
    question: N_('What is still unclear to you after the seminar?'),
    help: N_('Optional. A word or a sentence is enough. Do not write names or private details.'),
};

export const ALL_QUESTIONS: QuizQuestion[] = SECTIONS.flatMap(section => section.questions);
