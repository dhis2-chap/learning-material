import saved from './selectionBiasThailand.json';
import savedShifts from './selectionBiasThailandShifts.json';
import savedShiftsOnly from './selectionBiasThailandShiftsOnly.json';

/**
 * The selection bias example: chap-core's own estimator (chap-core#931, the gap to the final pick) run on per-split
 * scores from the team's validation-evaluation research: seven models on monthly dengue cases per province in Thailand, 24
 * split points from January 2017 to December 2018, one month ahead, skill against seasonal shift persistence on CRPS
 * of log values. `nextYearValue` is the pick's skill over the 12 months after, 2019.
 */
export const EXAMPLE = saved;

/**
 * The same window, method and baseline model with other candidates: Timestral (malaria) and the 20 shifted
 * configurations of seasonal shift persistence (every forecast a fixed share higher or lower, as in Session 2's
 * experiment), all on the last 60 months. The baseline model's samples were saved once and shifted afterwards
 * (results/ssp_L60 in validation-evaluation), on the same months and provinces as EXAMPLE.
 */
export const SHIFTS_EXAMPLE = savedShifts;

/**
 * Only the 20 shifted configurations of seasonal shift persistence (spread 1, every forecast a fixed share higher or
 * lower), against the unshifted one, which is the baseline model, on 2016-2017 (a shift wins) with 2018 as the next
 * year. Same provinces and saved samples as the others.
 */
export const SHIFTS_ONLY_EXAMPLE = savedShiftsOnly;

/** A small skill as a percentage with one decimal. */
export const percent1 = (skill: number) => `${(skill * 100).toFixed(1)}%`;

/** A skill as a whole percentage, the way the slides say it. */
export const percent = (skill: number) => `${Math.round(skill * 100)}%`;
/** A difference in skill, in whole percentage points. */
export const points = (skill: number) => {
    const value = Math.round(skill * 100);
    return `${value} percentage ${Math.abs(value) === 1 ? 'point' : 'points'}`;
};

/** The shortest window size from which the gap stays within `tolerance` of zero. */
export const settlesFrom = (points: { x: number; value: number }[], tolerance: number) =>
    Math.min(...points.filter(point => points.every(other => other.x < point.x || Math.abs(other.value) <= tolerance)).map(point => point.x));
