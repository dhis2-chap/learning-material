// Chap's comparison operators (chap_core/assessment/metrics/comparison.py): how a model's score and a reference
// model's score on one metric become one number. All three are turned so that above 0 means better than the
// reference and 0 means the same. Each metric names its operator: skill_ratio for the error scores (MAE, RMSE, MAPE,
// CRPS, Winkler score), target_distance for coverage, difference for org unit ranking.

/** For a score where lower is better: the share by which the model's score is lower. 0.2 is 20% better. */
export const skillRatio = (score: number, reference: number) => (reference === 0 ? Number.NaN : 1 - score / reference);

/** How far below the target a score is; at or above the target counts as on it (Chap's coverage metrics). */
export const shortOfTarget = (score: number, target: number) => Math.max(target - score, 0);

/** For a metric with a target to reach: how much closer to it the model is than the reference. */
export const targetDistance = (score: number, reference: number, target: number) => shortOfTarget(reference, target) - shortOfTarget(score, target);

/** For a score where higher is better: the model's score minus the reference's, in the metric's own units. */
export const difference = (score: number, reference: number) => score - reference;
