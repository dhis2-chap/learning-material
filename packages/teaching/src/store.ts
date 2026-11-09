import { createSharedState } from '@learning-material/deck';
import type { BaselineId } from './baselines';

/** Choices that carry over between slides, so the presenter does not have to pick the same baseline twice. */
export const useChoices = createSharedState<{ baseline: BaselineId; testYear: string }>({
    baseline: 'seasonal_shift_persistence',
    testYear: '2025',
});
