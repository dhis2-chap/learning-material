import { describe, expect, it } from 'vitest';
import { crpsParts, crpsShown, meanCrps } from './crps.compute';
import { bandsView } from './readingBands.data';

describe('CRPS from possible values', () => {
    it('is the plain error when all values sit on one spot', () => {
        expect(crpsParts([10, 10, 10], 14)).toEqual({ distance: 4, spread: 0, crps: 4 });
    });

    it('follows E|X − y| − ½ E|X − X′|', () => {
        // values 0 and 2, reported 1: distance 1; pairs |0−0|,|0−2|,|2−0|,|2−2| average 1, half of it 0.5
        expect(crpsParts([0, 2], 1)).toEqual({ distance: 1, spread: 0.5, crps: 0.5 });
    });

    it('is never negative, and what the slide shows adds up', () => {
        const { weeks } = bandsView();
        for (const week of weeks) {
            expect(crpsParts(week.samples, week.reported).crps).toBeGreaterThanOrEqual(0);
            const shown = crpsShown(week.samples, week.reported);
            expect(shown.crps).toBeCloseTo(shown.distance - shown.spread, 5);
            expect(Math.abs(shown.crps - crpsParts(week.samples, week.reported).crps)).toBeLessThanOrEqual(0.1);
        }
        expect(meanCrps(weeks)).toBeGreaterThan(0);
    });
});
