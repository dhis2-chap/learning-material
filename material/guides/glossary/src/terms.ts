// The terms of the webinar sessions on models, evaluation and metrics, each with the definition the slides use. Plain
// data: the glossary page shows it, and slides link to that page. The wording follows the team's terminology and the
// slides the terms come from; the metric facts are checked against chap-core. Add a term here and it is on the page.

export const GLOSSARY_GROUPS = ['Models', 'Evaluation', 'Metrics'] as const;

export type GlossaryGroup = (typeof GLOSSARY_GROUPS)[number];

export interface GlossaryTerm {
    group: GlossaryGroup;
    term: string;
    /** One short sentence, or two very short ones. */
    definition: string;
    /** Another name for the same thing that people will meet, e.g. on Chap's screens. */
    note?: string;
}

export const GLOSSARY: GlossaryTerm[] = [
    {
        group: 'Models',
        term: 'Modeling package',
        definition: 'The model’s code, with choices still open. It cannot forecast yet.',
        note: 'Chap’s screens still say “model template”.',
    },
    { group: 'Models', term: 'Configured model', definition: 'A modeling package with its covariates and hyperparameters chosen.' },
    { group: 'Models', term: 'Trained model', definition: 'A configured model, trained on historical data. It makes the forecast.' },
    { group: 'Models', term: 'Forecast', definition: 'Cases ahead, as a band of likely values, not one number.' },
    { group: 'Models', term: 'Baseline model', definition: 'A simple rule that uses only past cases. A model should beat it.' },
    { group: 'Models', term: 'Comparison model', definition: 'Any model you measure yours against. It can be as advanced as yours.' },

    {
        group: 'Evaluation',
        term: 'Evaluation',
        definition: 'Forecast from an earlier date, then compare with what was reported.',
        note: 'Also called a backtest.',
    },
    { group: 'Evaluation', term: 'Median', definition: 'The line in the forecast. Half of the possible values are above it, half below.' },
    { group: 'Evaluation', term: '80% band', definition: 'From the 10th to the 90th percentile: 8 of every 10 possible values.' },
    { group: 'Evaluation', term: '50% band', definition: 'From the 25th to the 75th percentile: half of the possible values.' },
    { group: 'Evaluation', term: 'Overfitting', definition: 'The model fits the years it trained on well, but forecasts new years badly.' },
    { group: 'Evaluation', term: 'Data leakage', definition: 'The model has seen data from the time it is tested on, so its score looks too good.' },

    { group: 'Metrics', term: 'MAE', definition: 'How far the median was from what was reported, averaged over all weeks and org units. Lower is better.' },
    { group: 'Metrics', term: 'CRPS', definition: 'Like MAE, but for the whole band of possible values. Lower is better.' },
    { group: 'Metrics', term: 'Coverage 10-90', definition: 'The share of reported values inside the 80% band. The goal is 80%, not 100%.' },
    { group: 'Metrics', term: 'Log scale', definition: 'Chap scores on log(1 + cases), so small and large districts count the same.' },
];

/** A term's anchor on the glossary page: `#configured-model`. */
export const termId = (term: string) => term.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
