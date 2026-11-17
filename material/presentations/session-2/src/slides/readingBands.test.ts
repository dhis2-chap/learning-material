import { describe, expect, it } from 'vitest';
import { bandsView, normalAt, quantile, SAMPLES_PER_WEEK } from './readingBands.data';

describe('reading the bands', () => {
    it('reads a quantile the way numpy does', () => {
        expect(quantile([1, 2, 3, 4], 0.1)).toBeCloseTo(1.3);
        expect(quantile([1, 2, 3, 4], 0.5)).toBeCloseTo(2.5);
        expect(quantile([1, 2, 3, 4], 1)).toBe(4);
    });

    it('knows the normal distribution', () => {
        expect(normalAt(0.5)).toBeCloseTo(0);
        expect(normalAt(0.9)).toBeCloseTo(1.2816, 3);
        expect(normalAt(0.01)).toBeCloseTo(-2.3263, 3);
    });

    it('has 8 of every 10 possible values inside the 80% band and half inside the 50% band, every week', () => {
        const view = bandsView();
        for (const week of view.weeks) {
            expect(week.samples).toHaveLength(SAMPLES_PER_WEEK);
            expect(week.samples.filter(value => value >= week.low && value <= week.high)).toHaveLength(0.8 * SAMPLES_PER_WEEK);
            expect(week.samples.filter(value => value >= week.midLow && value <= week.midHigh)).toHaveLength(0.5 * SAMPLES_PER_WEEK);
        }
        expect(view.samplesInside / view.samples).toBeCloseTo(0.8);
        expect(view.samplesInsideMid / view.samples).toBeCloseTo(0.5);
    });

    it('shows the same points every time, with a peak and reported values both inside and outside the band', () => {
        const view = bandsView();
        expect(bandsView().weeks).toEqual(view.weeks);
        const medians = view.weeks.map(week => week.median);
        const peak = medians.indexOf(Math.max(...medians));
        expect(peak).toBeGreaterThan(2);
        expect(peak).toBeLessThan(view.weeks.length - 2);
        expect(view.reportedInside).toBeGreaterThan(view.weeks.length / 2);
        expect(view.reportedInside).toBeLessThan(view.weeks.length);
    });
});
