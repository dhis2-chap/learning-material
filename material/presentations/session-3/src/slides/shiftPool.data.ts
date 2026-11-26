import saved from './shiftPoolThailand.json';

/**
 * Session 2's experiment with more models in the evaluation (validation-evaluation, scripts/model_pool_selection.py),
 * with the 20 shifted configurations of seasonal shift persistence as the other models: every evaluation has the
 * baseline model and n - 1 of the shifts; the pick is the lowest CRPS (log values) on one whole year, scored on the
 * next, as a gain over the baseline model (1 - score / baseline score). The mean over every set of shifts is exact,
 * over every pair of consecutive years in Thailand from 2000 to 2021. The baseline model is trained on the last 60
 * months and its samples are shifted afterwards, as in the selection bias examples (selectionBias.data.ts). Made with
 * a scratch script (shift_pool.py) on 2026-11-26. `worse`: the share of evaluations whose pick is worse than the
 * baseline model the next year.
 */
export const SHIFT_POOL = saved;

/** A small gain over the baseline model with its sign and one decimal: +0.6%, −0.4%, 0%. */
export const signed1 = (share: number) => {
    const rounded = Math.round(share * 1000) / 10;
    return rounded === 0 ? '0%' : `${rounded > 0 ? '+' : '−'}${Math.abs(rounded).toFixed(1)}%`;
};
