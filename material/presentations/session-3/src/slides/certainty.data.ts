import type { ExampleForecast } from './crpsExamples.data';
import { N_ } from '@learning-material/deck/i18n';

// Invented forecasts for the two quiz plots on too certain and too uncertain, against the same reported cases as the
// CRPS examples (crpsExamples.data.ts). Cleared as invented data by Ivar on 2026-11-24 (`custom-data` in
// presentation.yaml). Both bands are symmetric around the median (`below: 1`).

/**
 * The median has the right shape and height, but rises and falls a little early, so it misses above before the peak
 * and below after it. The band is too narrow to hold those misses: what was reported is inside in 4 of 12 weeks.
 */
export const QUIZ_TOO_CERTAIN: ExampleForecast = {
    name: N_('Forecast 1'),
    median: [22, 26, 36, 50, 68, 84, 84, 66, 50, 39, 31, 29],
    width: 0.04,
    below: 1,
};

/** The same median with a band three times as wide: 10 of 12 weeks inside, and a lower CRPS. Shown as a step after the answer. */
export const QUIZ_TOO_CERTAIN_WIDER: ExampleForecast = { ...QUIZ_TOO_CERTAIN, width: 0.12 };

/** A band that looks narrow around a median that is close: what was reported is inside in 10 of 12 weeks. */
export const QUIZ_ABOUT_RIGHT: ExampleForecast = {
    name: N_('Forecast 2'),
    median: [23, 24, 33, 36, 55, 60, 92, 74, 70, 45, 38, 29],
    width: 0.06,
    below: 1,
};
