import { describe, expect, it } from 'vitest';
import { difference, skillRatio, targetDistance } from './compareMetrics.compute';

describe('comparing a metric with a baseline, as chap-core does', () => {
    it('gives the share by which an error score is lower', () => {
        expect(skillRatio(8, 10)).toBeCloseTo(0.2);
        expect(skillRatio(15, 10)).toBeCloseTo(-0.5);
        expect(skillRatio(1, 0)).toBeNaN();
    });

    it('gives how much closer to the target a coverage is, with at or above the target as on it', () => {
        expect(targetDistance(0.7, 0.6, 0.8)).toBeCloseTo(0.1);
        expect(targetDistance(0.9, 0.6, 0.8)).toBeCloseTo(0.2);
        expect(targetDistance(0.6, 0.85, 0.8)).toBeCloseTo(-0.2);
    });

    it('gives the plain difference where higher is better', () => {
        expect(difference(0.7, 0.6)).toBeCloseTo(0.1);
    });
});
