import { N_ } from '@learning-material/deck/i18n';
import saved from './validationResults.json';

// Results of the team's validation-evaluation research (commit 9e00fb5, 2026-11-17), cleared for this deck: backtests
// of six configured models on monthly dengue cases per province (admin 1) in Laos, Vietnam and Thailand, from the
// harmonised climate-health-data CSVs (derived from OpenDengue). Every model is retrained each month and forecasts the
// next months; models are ranked by CRPS on log values, one month ahead.
//
// - `years`: each model's rank per year (results/ranking_consistency/<country>_ranks_h1.csv).
// - `regions`: each model's rank per province over all years, the same forecasts averaged per province (worked out
//   from results/backtest_table with the repo's own fresh_forecasts filter).
// - `rankingPrediction`: for each month, the model ranked best over the k months before it, and how often that pick is
//   the best over the next 12 months (`hit`, with 90% bootstrap intervals over whole years), for the three modeling
//   packages and the persistence baseline (results/ranking_prediction/ranking_prediction.csv, one month ahead).

export type Country = 'laos' | 'vietnam' | 'thailand';

export const COUNTRIES: { id: Country; name: string }[] = [
    { id: 'laos', name: N_('Laos') },
    { id: 'vietnam', name: N_('Vietnam') },
    { id: 'thailand', name: N_('Thailand') },
];

/** The six configured models: three modeling packages and three of Chap's built-in baselines. */
export const MODELS = [
    { id: 'ar_monthly_light', name: N_('Auto-regressive'), baseline: false },
    { id: 'mstl_multistep', name: N_('MSTL multistep'), baseline: false },
    { id: 'mstl_arima', name: N_('MSTL ARIMA'), baseline: false },
    { id: 'baseline_persistence', name: N_('Persistence (baseline)'), baseline: true },
    { id: 'baseline_seasonal_median', name: N_('Seasonal median (baseline)'), baseline: true },
    { id: 'baseline_global_median', name: N_('Global median (baseline)'), baseline: true },
];

interface Results {
    years: Record<Country, { year: number; ranks: Record<string, number> }[]>;
    regions: Record<Country, { location: string; name: string; ranks: Record<string, number> }[]>;
    rankingPrediction: {
        comparison: Country;
        k: string;
        hit: number;
        hit_lo: number;
        hit_hi: number;
        random_hit: number;
        spearman: number;
        rel_regret: number;
        random_regret: number;
    }[];
}

export const results = saved as unknown as Results;
