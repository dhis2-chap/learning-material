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
    { group: 'Models', term: 'Forecast', definition: 'Cases ahead, as many possible values for each time point, not one number. A plot shows them as a median and bands.' },
    { group: 'Models', term: 'Baseline model', definition: 'A model that follows a simple rule. It uses only past cases, no covariates such as rainfall or temperature. Other models should beat it.' },
    { group: 'Models', term: 'Comparison model', definition: 'Any model you measure yours against. It can be as advanced as yours.' },

    {
        group: 'Evaluation',
        term: 'Evaluation',
        definition: 'Finding out how good a model is. It does not say how: usually several backtests, read through metrics and plots.',
        note: 'Often used for the same thing as a backtest, but it is the wider word.',
    },
    {
        group: 'Evaluation',
        term: 'Backtest',
        definition: 'Go back in the historical data, let the model forecast ahead from there, and compare with what was reported.',
        note: 'One specific way to evaluate a model.',
    },
    { group: 'Evaluation', term: 'Median forecast', definition: 'The middle of the possible values for a time point: half of them are above it, half below. A plot shows it as the line through the bands.' },
    { group: 'Evaluation', term: '80% band', definition: 'The range that holds the middle 80% of the possible values for a time point. It goes from the 10th to the 90th percentile: 1 in 10 possible values is below it and 1 in 10 above. A plot shows it as the light band.' },
    { group: 'Evaluation', term: '50% band', definition: 'The range that holds the middle half of the possible values for a time point. It goes from the 25th to the 75th percentile. A plot shows it as the darker band inside the 80% band.' },
    { group: 'Evaluation', term: 'Overfitting', definition: 'The model fits the data it trained on well, but forecasts new data badly.' },
    { group: 'Evaluation', term: 'Data leakage', definition: 'The model has seen data from the time it is tested on, so its score looks too good.' },

    { group: 'Metrics', term: 'MAE', definition: 'How far the median was from what was reported, averaged over all time points and org units. Lower is better.' },
    { group: 'Metrics', term: 'CRPS', definition: 'Like MAE, but for the whole band of possible values. Lower is better.' },
    { group: 'Metrics', term: 'Coverage 10-90', definition: 'The share of reported values inside the 80% band. The goal is 80%, not 100%.' },
    { group: 'Metrics', term: 'Log scale', definition: 'Chap scores on log(1 + cases), so small and large districts count the same.' },
];

/** A term's anchor on the glossary page: `#configured-model`. */
export const termId = (term: string) => term.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
