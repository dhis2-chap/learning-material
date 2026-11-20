// The terms of the webinar sessions on models and evaluation. Their wording is not written here: it comes from the
// team's terminology, terminology.yaml in the public repo dhis2-chap/user-stories, saved as data/terminology.json by
// `pnpm sync:terminology` (a workflow runs it on a schedule). To change what a term says, change it there. This file
// only says which terms the page shows, and in which order; the metrics (MAE, CRPS, coverage) are explained in the
// slides, not here. Add an id here and the term is on the page.
import terminology from './data/terminology.json';

export const GLOSSARY_GROUPS = ['Models', 'Evaluation'] as const;

export type GlossaryGroup = (typeof GLOSSARY_GROUPS)[number];

export interface GlossaryTerm {
    group: GlossaryGroup;
    term: string;
    /** One short sentence, or two very short ones. */
    definition: string;
    /** Another name for the same thing that people will meet, e.g. on Chap's screens. */
    note?: string;
}

/** The ids, in terminology.yaml, of the terms on the page, in the order the page shows them within each group. */
export const GLOSSARY_IDS = [
    'modeling-package',
    'configured-model',
    'trained-model',
    'forecast',
    'baseline-model',
    'comparison-model',

    'evaluation',
    'backtest',
    'median-forecast',
    '80-band',
    '50-band',
    'overfitting',
    'data-leakage',
];

interface SourceTerm {
    id: string;
    term: string;
    group: string;
    definition: string;
    note?: string;
}

const isGlossaryGroup = (group: string): group is GlossaryGroup => (GLOSSARY_GROUPS as readonly string[]).includes(group);

/** The terms with these ids, as the page shows them. Fails on an id the terminology does not have, so a term that is
 *  removed or renamed at the source stops the build instead of leaving a hole on the page. */
export const pickTerms = (ids: string[], source: SourceTerm[]): GlossaryTerm[] => ids.map(id => {
    const found = source.find(item => item.id === id);
    if (!found) throw new Error(`The glossary shows the term '${id}', which the terminology does not have (data/terminology.json, from dhis2-chap/user-stories).`);
    if (!isGlossaryGroup(found.group)) throw new Error(`The term '${id}' is in the group '${found.group}', which the glossary page does not show (GLOSSARY_GROUPS).`);
    return { group: found.group, term: found.term, definition: found.definition, ...(found.note ? { note: found.note } : {}) };
});

export const GLOSSARY: GlossaryTerm[] = pickTerms(GLOSSARY_IDS, terminology.terms);

/** A term's anchor on the glossary page: `#configured-model`. */
export const termId = (term: string) => term.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
