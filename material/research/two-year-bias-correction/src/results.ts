import { N_ } from '@learning-material/deck/i18n';
import results from './data/results.json';

// The study's results, exported by scripts/export_note_data.py in dhis2-chap/validation-evaluation at the commit in
// presentation.yaml (research.code). The slides only draw these numbers; they never recompute them. To change them,
// rerun the study there, export again into src/data/results.json, and publish a new version of the note.

export const COUNTRIES = ['laos', 'vietnam', 'thailand'] as const;
export type Country = (typeof COUNTRIES)[number];
export type Scope = Country | 'all';
export const ESTIMATORS = ['corrected', 'holdout', 'naive'] as const;
export type Estimator = (typeof ESTIMATORS)[number];

export type Errors = Record<Estimator, { rmse: number; bias: number }> & {
    optimism: number;
    estimate: number;
    samePick: number;
    gridPick: number;
    windows: number;
};
export type Pool = { id: string; models: Record<Country, number> } & Record<Scope, Errors>;
export type Difference = { pool: string; country: Scope; versus: 'holdout' | 'naive'; value: number; low: number; high: number };
export type Size = Record<Estimator, number> & {
    k: number;
    pools: number;
    withGrid: boolean;
    optimism: number;
    estimate: number;
    beatsHoldout: number;
    beatsNaive: number;
};
export type Decomposition = { pool: string; country: Country; optimism: number; drift: number; selection: number; estimate: number };
export type Series = { cutoff: string[] } & Record<'truth' | Estimator, number[]>;
export type GridConfig = {
    id: string;
    context: number;
    rnnFeatures: number;
    peakLearningRate: number;
    dropout: number;
    skill: Record<Country, number>;
};
export type GridSummary = { dropout: number; peakLearningRate: number; configs: number } & Record<Country, { mean: number; low: number; high: number }>;
export type Results = {
    source: { repository: string; commit: string; scriptsChanged: boolean; script: string };
    setup: {
        horizon: number;
        firstTarget: string;
        baseline: string;
        validationMonths: number;
        truthMonths: number;
        countries: Record<Country, { windows: number; provinces: number; firstCutoff: string; lastCutoff: string }>;
    };
    pools: Pool[];
    differences: Difference[];
    bySize: Size[];
    decomposition: Decomposition[];
    timeline: Record<string, Record<Country, Series>>;
    grid: GridConfig[];
    gridSummary: GridSummary[];
    sevenModels: { id: string; skill: Record<Country, number> }[];
};

export const RESULTS = results as Results;

export const COUNTRY_NAMES: Record<Scope, string> = {
    all: N_('All three'),
    laos: N_('Laos'),
    vietnam: N_('Vietnam'),
    thailand: N_('Thailand'),
};

export const POOL_NAMES: Record<string, string> = {
    train60_7: N_('7 models'),
    full: N_('All models'),
    dar_grid: N_('Deep AR grid'),
    train60_7_dar_grid: N_('7 models + grid'),
    full_dar_grid: N_('All models + grid'),
};

export const ESTIMATOR_NAMES: Record<Estimator, string> = {
    corrected: N_('Two years, corrected'),
    holdout: N_('Pick on year −2, score on year −1'),
    naive: N_('Two years, uncorrected'),
};

export const pool = (id: string): Pool => {
    const found = RESULTS.pools.find(p => p.id === id);
    if (!found) throw new Error(`No pool ${id} in results.json`);
    return found;
};

export const difference = (poolId: string, country: Scope, versus: 'holdout' | 'naive'): Difference => {
    const found = RESULTS.differences.find(d => d.pool === poolId && d.country === country && d.versus === versus);
    if (!found) throw new Error(`No difference for ${poolId}, ${country}, ${versus} in results.json`);
    return found;
};

/** A skill or skill difference to three decimals, with a real minus sign. */
export const fmt = (value: number, signed = false) =>
    `${signed && value > 0 ? '+' : ''}${value.toFixed(3)}`.replace('-', '−');

/** The models in a pool across the countries, e.g. "28–32", or one number when they agree. */
export const modelCount = (p: Pool) => {
    const counts = COUNTRIES.map(c => p.models[c]);
    const low = Math.min(...counts);
    const high = Math.max(...counts);
    return low === high ? String(low) : `${low}–${high}`;
};

export const repositoryAt = (path = '') => `${RESULTS.source.repository}/tree/${RESULTS.source.commit}${path ? `/${path}` : ''}`;
