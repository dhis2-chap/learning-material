import type { QuizQuestion } from '@learning-material/deck';
import { N_ } from '@learning-material/deck/i18n';
import { QUESTIONS as SESSION_1 } from '@learning-material/session-1-practice/questions';

/** Three questions on the ideas the tasks need, from the Session 1 practice. Saved here under their own ids. */
export const CONCEPT_QUESTIONS: QuizQuestion[] = [SESSION_1.packageOrConfigured, SESSION_1.whatModelSees, SESSION_1.flatAtUsualLevel];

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

export const DATA_FEEDBACK = feedback('import',
    N_('How far did you get with the data import?'),
    N_('Overall, how easy or difficult was Task 1?'),
    N_('Where did you hesitate or get stuck? (Optional)'),
);

export const EVALUATION_FEEDBACK = feedback('evaluate',
    N_('How far did you get with the baseline comparison?'),
    N_('Overall, how easy or difficult was Task 2?'),
    N_('Where did you hesitate or get stuck? (Optional)'),
);

export const SETUP_FEEDBACK = feedback('setup',
    N_('What did you decide?'),
    N_('Overall, how easy or difficult was Task 3?'),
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

/**
 * The guess before Task 2. The check after it shows the guess next to what Chap found, in the order of
 * GUESS_VERDICTS in progress.ts.
 */
export const GUESS = {
    choices: [{
        id: 'guess-baseline',
        question: N_('Before you evaluate: will the two models forecast dengue cases better than a simple baseline model?'),
        options: options([N_('Better'), N_('Worse'), N_('I have no idea')]),
    }],
    comment: { id: 'guess-why', question: N_('Why do you think so? (Optional)') },
};

const tasks = [GUESS, DATA_FEEDBACK, EVALUATION_FEEDBACK, SETUP_FEEDBACK, FORMAT_FEEDBACK, REQUESTS];
export const RESULT_QUESTIONS = [...CONCEPT_QUESTIONS, ...tasks.flatMap(task => task.choices)];
export const OPEN_QUESTIONS = tasks.map(task => task.comment);
