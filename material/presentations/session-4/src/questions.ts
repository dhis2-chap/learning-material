import type { LiveQuestion, QuizQuestion } from '@learning-material/deck';

/**
 * The quick questions of Session 4, answered on phones. Answers are saved under each `id`, so never reuse an id for a
 * different question: give a rewritten question a new id.
 */

/** After "Questions to answer before you import": matching the climate data to the case data. */
export const MATCH_QUESTIONS: QuizQuestion[] = [
    {
        id: 's4-match-org-units-months',
        question: 'Your dengue cases are reported every month for each district. Which relative humidity does the model need?',
        options: [
            {
                label: 'One value for each district and each month',
                correct: true,
                explanation: 'The model puts the cases and the humidity side by side, so they need the same org units and the same months.',
            },
            {
                label: 'One value for the whole country each month',
                explanation: 'The model needs a value for every district it has cases for.',
            },
            {
                label: 'One value per grid cell per day, as the data source gives it',
                explanation: 'The grid cells do not line up with districts. The values have to be summarised to each district first.',
            },
        ],
    },
    {
        id: 's4-match-years-monthly',
        question: 'You want to evaluate models with a backtest. Your cases go back to 2018. Which years of relative humidity do you import?',
        options: [
            { label: 'Only the last year', explanation: 'A backtest trains and tests on earlier years too. Without humidity for those years, the model cannot use it.' },
            {
                label: 'The same years as your cases, from 2018',
                correct: true,
                explanation: 'Every month with cases needs a value, so the model can learn from the past and be tested on it.',
            },
            { label: 'Only the months you want to forecast', explanation: 'The model also needs the past, to learn how humidity and cases go together.' },
        ],
    },
];

/** Round 1, after the first pipeline to DHIS2. */
export const DRY_RUN_QUESTIONS: QuizQuestion[] = [
    {
        id: 's4-pipeline-dry-run',
        question: 'What does a dry run of a pipeline do?',
        options: [
            {
                label: 'DHIS2 checks the values, but stores nothing',
                correct: true,
                explanation: 'Wrong data elements, org units or periods show up before anything is written to DHIS2.',
            },
            { label: 'It imports the data, and you can undo it later', explanation: 'A dry run imports nothing. Go live when the dry run looks right.' },
            { label: 'It fetches the data from the source again', explanation: 'Fetching is a separate step. A dry run checks what would be sent to DHIS2.' },
        ],
    },
];

/** Round 2, after making a monthly dataset from the daily humidity. */
export const MONTHLY_QUESTIONS: QuizQuestion[] = [
    {
        id: 's4-pipeline-monthly-from-daily',
        question: 'Your cases are monthly. Open Geo Service has relative humidity for every day. What do you do before the pipeline?',
        options: [
            {
                label: 'Make a monthly dataset from it, with the mean of each month',
                correct: true,
                explanation: 'Open Geo Service sends values for the dataset’s own period. The monthly dataset then matches your monthly case data.',
            },
            {
                label: 'Choose the mean in the pipeline',
                explanation: 'The mean in the pipeline combines the values inside each org unit. It does not turn days into months.',
            },
            { label: 'Send only the first day of each month', explanation: 'One day says little about the month. The mean of all its days does.' },
        ],
    },
];

/** Round 3, after reading the table: how much to trust a small gain. */
export const ROUNDS_QUESTIONS: QuizQuestion[] = [
    {
        id: 's4-rounds-small-gain-round-3',
        question: 'Round 3 has a slightly lower CRPS than round 2. What do you conclude?',
        options: [
            {
                label: 'It may help, but a small gain can be luck: check the selection bias first',
                correct: true,
                explanation: 'Every round is another model in the evaluation. The more you try, the better the best one looks by chance (Session 3).',
            },
            {
                label: 'The lowest and highest of each day make the forecasts better',
                explanation: 'A small gain among several models can be luck. Check the selection bias, and compare with the baseline models.',
            },
            { label: 'Always use every covariate you can get', explanation: 'More covariates do not always help. Each one is also more data to keep up to date.' },
        ],
    },
];

export const ALL_QUESTIONS: QuizQuestion[] = [...MATCH_QUESTIONS, ...DRY_RUN_QUESTIONS, ...MONTHLY_QUESTIONS, ...ROUNDS_QUESTIONS];

/** Feedback at the end of the webinar: the pace, as in Sessions 2 and 3, and what was unclear or missing. */
export const FEEDBACK_QUESTIONS: LiveQuestion[] = [
    {
        id: 's4-feedback-pace',
        question: 'How was the pace today?',
        options: [{ label: 'Too slow' }, { label: 'About right' }, { label: 'Too fast' }],
    },
    {
        id: 's4-feedback-unclear-or-missing',
        question: 'What was unclear or missing today?',
        help: 'A few words is enough. Anonymous.',
    },
];
