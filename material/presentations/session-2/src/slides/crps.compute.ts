// CRPS from a model's possible values, as Chap computes it (chap_core/assessment/metrics/crps.py):
// CRPS = E|X − y| − ½ E|X − X′|, the average distance from the values to what was reported, minus half the average
// distance between the values themselves (over all pairs, a value with itself included).

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const oneDecimal = (value: number) => Math.round(value * 10) / 10;

/** The two parts of CRPS for one week, and the score. */
export const crpsParts = (samples: number[], reported: number) => {
    const distance = mean(samples.map(value => Math.abs(value - reported)));
    const spread = 0.5 * mean(samples.flatMap(a => samples.map(b => Math.abs(a - b))));
    return { distance, spread, crps: distance - spread };
};

/** The same, rounded as the slide shows it, so the subtraction adds up as written. */
export const crpsShown = (samples: number[], reported: number) => {
    const parts = crpsParts(samples, reported);
    const distance = oneDecimal(parts.distance);
    const spread = oneDecimal(parts.spread);
    return { distance, spread, crps: oneDecimal(distance - spread) };
};

/** CRPS of a whole forecast: the plain mean over its weeks, as Chap averages it. */
export const meanCrps = (weeks: { samples: number[]; reported: number }[]) => mean(weeks.map(week => crpsParts(week.samples, week.reported).crps));
