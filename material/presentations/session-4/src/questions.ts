import type { LiveQuestion, QuizQuestion } from '@learning-material/deck';

/**
 * The quick questions of Session 4, answered on phones. Answers are saved under each `id`, so never reuse an id for a
 * different question: give a rewritten question a new id.
 */

/** After "Questions to answer before you import": matching the climate data to the case data. */
export const MATCH_QUESTIONS: QuizQuestion[] = [
    {
        id: 's4-match-org-units-periods',
        question: 'Your dengue cases are reported every week for each district. Which temperature does the model need?',
        options: [
            {
                label: 'One value for each district and each week',
                correct: true,
                explanation: 'The model puts the cases and the temperature side by side, so they need the same org units and the same weeks.',
            },
            {
                label: 'One value per province per month',
                explanation: 'The model needs a temperature for every district and every week it has cases for.',
            },
            {
                label: 'One value per grid cell per day, as the data source gives it',
                explanation: 'The grid cells do not line up with districts. The values have to be summarised to each district first.',
            },
        ],
    },
    {
        id: 's4-match-years',
        question: 'You want to evaluate models with a backtest. Your cases go back to 2018. Which years of temperature do you import?',
        options: [
            { label: 'Only the last year', explanation: 'A backtest trains and tests on earlier years too. Without temperature for those years, the model cannot use it.' },
            {
                label: 'The same years as your cases, from 2018',
                correct: true,
                explanation: 'Every week with cases needs a temperature, so the model can learn from the past and be tested on it.',
            },
            { label: 'Only the weeks you want to forecast', explanation: 'The model also needs the past, to learn how temperature and cases go together.' },
        ],
    },
];

/** After the step by step: the pipeline. */
export const PIPELINE_QUESTIONS: QuizQuestion[] = [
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

export const ALL_QUESTIONS: QuizQuestion[] = [...MATCH_QUESTIONS, ...PIPELINE_QUESTIONS];

/** Feedback at the end of the webinar, the same two questions as Sessions 2 and 3. */
export const FEEDBACK_QUESTIONS: LiveQuestion[] = [
    {
        id: 's4-feedback-pace',
        question: 'How was the pace today?',
        options: [{ label: 'Too slow' }, { label: 'About right' }, { label: 'Too fast' }],
    },
    {
        id: 's4-feedback-unclear',
        question: 'What was unclear today?',
        help: 'A few words is enough. Anonymous.',
    },
];
