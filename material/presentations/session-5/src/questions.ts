import type { QuizQuestion } from '@learning-material/deck';
import { N_ } from '@learning-material/deck/i18n';

const options = (labels: string[]) => labels.map(label => ({ label, explanation: '' }));
const progress = options([
    N_('Finished on my own'),
    N_('Finished with help'),
    N_('Got partway'),
    N_('Could not start'),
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
    N_('How easy or difficult was it to import the training data?'),
    N_('Which part of choosing or importing the data worked differently from what you expected? (Optional)'),
);

export const EVALUATION_FEEDBACK = feedback('evaluate',
    N_('How far did you get with the baseline comparison?'),
    N_('How easy or difficult was it to compare the scores?'),
    N_('What helped you read the comparison, or where did you lose track? (Optional)'),
    [...progress, { label: N_('Still waiting for results'), explanation: '' }],
);

export const SETUP_FEEDBACK = feedback('setup',
    N_('What did you decide about your prediction setup?'),
    N_('How easy or difficult was it to decide whether to use the model?'),
    N_('What evidence shaped your decision? What else did you want the app to show you? (Optional)'),
    options([N_('Created my prediction setup'), N_('Decided against using this model'), N_('Got partway'), N_('Could not start')]),
);

const tasks = [DATA_FEEDBACK, EVALUATION_FEEDBACK, SETUP_FEEDBACK];
export const RESULT_QUESTIONS = tasks.flatMap(task => task.choices);
export const OPEN_QUESTIONS = tasks.map(task => task.comment);
