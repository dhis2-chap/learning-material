import type { QuizQuestion } from '@learning-material/deck';
import { N_ } from '@learning-material/deck/i18n';

/**
 * Two questions on the backtest parameters, after their slides and before Task 2. The live introduction asks them too,
 * under its own ids. Keep ids and option order stable after the session opens.
 */
export const BACKTEST_QUESTIONS: QuizQuestion[] = [
    {
        id: 'backtest-forecast-periods',
        question: N_('Your province needs four weeks to get extra staff ready. With weekly data, how many forecast periods should the evaluation have?'),
        options: [
            { label: '1', explanation: N_('One week ahead is less notice than you need. The evaluation would only score forecasts one week ahead.') },
            { label: '4', correct: true, explanation: N_('Forecast as far ahead as the decision needs: four weeks of notice, so four periods.') },
            { label: '12', explanation: N_('More than the decision needs. Forecasts further ahead are usually less certain, and Chap needs more splits to estimate selection bias.') },
        ],
    },
    {
        id: 'backtest-more-splits',
        question: N_('What do you get from more splits?'),
        options: [
            { label: N_('More forecasts to score, so one lucky stretch counts for less'), correct: true, explanation: N_('Each split adds forecasts to compare with what was reported. More splits also take longer to run.') },
            { label: N_('Forecasts further ahead'), explanation: N_('That is the forecast periods. Every split forecasts the same number of periods.') },
            { label: N_('A model trained more often'), explanation: N_('That is the number of training runs. With 1, the model is trained once, however many splits there are.') },
            { label: N_('A faster evaluation'), explanation: N_('More splits take longer to run, not shorter.') },
        ],
    },
];

const options = (labels: string[]) => labels.map(label => ({ label, explanation: '' }));
const progress = options([
    N_('Finished without the hints'),
    N_('Finished, using the hints'),
    N_('Finished with help from someone'),
    N_('Got partway'),
    N_('Could not start'),
    N_('Continued with the Example'),
]);
const ease = options([N_('1 (very difficult)'), '2', '3', '4', '5', '6', N_('7 (very easy)')]);

// The trainer results page reads these same questions. Keep IDs and option order stable after the session opens.
function feedback(id: string, outcome: string, difficulty: string, comment: string, outcomes = progress) {
    const choices: QuizQuestion[] = [
        { id: id + '-outcome', question: outcome, options: outcomes },
        { id: id + '-ease', question: difficulty, options: ease },
    ];
    return { choices, comment: { id: id + '-comment', question: comment } };
}

/** The open question after Tasks 1 and 2: anything about the task, not only where it went wrong. */
const ANYTHING = N_('Anything you want to tell us about this task? (Optional)');
/** The same for every task: each feedback slide is about one task. */
const DIFFICULTY = N_('Overall, how easy or difficult was this task?');

export const DATA_FEEDBACK = feedback('import',
    N_('How far did you get with the data import?'),
    DIFFICULTY,
    ANYTHING,
);

export const EVALUATION_FEEDBACK = feedback('evaluate',
    N_('How far did you get with the evaluation?'),
    DIFFICULTY,
    ANYTHING,
);

export const SETUP_FEEDBACK = feedback('setup',
    N_('What did you decide?'),
    DIFFICULTY,
    N_('What did you base your decision on, and what was missing? (Optional)'),
    options([
        N_('Use a model, and I created a prediction setup'),
        N_('Use a model, but I could not create the prediction setup'),
        N_('Use neither model for now'),
        N_('I could not decide'),
        N_('I did not get this far'),
    ]),
);

/** At the end: what people thought of a session set up as this one, with ideas first and tasks the workbook checks. */
export const FORMAT_FEEDBACK = {
    choices: [
        {
            id: 'format-again',
            question: N_('Would you like more sessions set up this way?'),
            options: options([N_('Yes, as it is'), N_('Yes, with changes'), N_('I prefer a session led by a trainer'), N_('Not sure')]),
        },
    ],
    comment: { id: 'format-comment', question: N_('What worked well in a session set up this way, and what would you change? (Optional)') },
};

/** Anything else, and what people wish the app did. The team turns requests into user stories (dhis2-chap/user-stories). */
export const REQUESTS = {
    choices: [{
        id: 'request-area',
        question: N_('What is your idea or request about?'),
        options: options([N_('Bringing in data'), N_('Evaluating models'), N_('Prediction setups'), N_('Signals'), N_('This session'), N_('Something else')]),
    }],
    comment: { id: 'request-text', question: N_('Your idea, request or other feedback. If it is something you want to do, try: “As a …, I want to …, so that …”.') },
};

/** After Task 2: what the participant read from the evaluation. The model names are as the Modeling App shows them. */
export const RESULTS = {
    choices: [
        {
            id: 'results-best',
            question: N_('Which model did best in your evaluation?'),
            options: options(['MSTL + AutoARIMA', 'MSTL + ARIMA + RF residual', N_('A simple baseline model'), N_('I could not tell')]),
        },
        {
            id: 'results-new-data',
            question: N_('Do you think that model would forecast well on new data, the weeks to come?'),
            options: options([N_('Yes'), N_('Probably'), N_('Not sure'), N_('Probably not'), N_('No')]),
        },
    ],
    comment: { id: 'results-why', question: N_('What in the results makes you think so? (Optional)') },
};

const tasks = [DATA_FEEDBACK, RESULTS, EVALUATION_FEEDBACK, SETUP_FEEDBACK, FORMAT_FEEDBACK, REQUESTS];
export const RESULT_QUESTIONS = [...BACKTEST_QUESTIONS, ...tasks.flatMap(task => task.choices)];
export const OPEN_QUESTIONS = tasks.map(task => task.comment);
