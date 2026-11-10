import { describe, expect, it } from 'vitest';
import { SYNTHETIC_REGION } from '@learning-material/data';
import { baselineById } from '../baselines';
import { meanCorrelation, rankForecasts, ranks, spearman } from '../ranking';

describe('spearman, as pandas computes it', () => {
    it('ranks ties by their average rank', () => {
        expect(ranks([10, 30, 20, 30])).toEqual([1, 3.5, 2, 3.5]);
    });

    it('is 1 for the same order, -1 for the reversed order, whatever the sizes', () => {
        expect(spearman([1, 2, 3], [10, 200, 3000])).toBeCloseTo(1);
        expect(spearman([1, 2, 3], [30, 20, 10])).toBeCloseTo(-1);
    });

    it('is undefined with one org unit, as chap-core needs two', () => {
        expect(spearman([1], [2])).toBeNaN();
    });
});

describe('ranking the synthetic region from March 2024, on incidence', () => {
    const months = (id: Parameters<typeof baselineById>[0]) => rankForecasts(SYNTHETIC_REGION, baselineById(id).forecast, '202403', 6);
    const score = (id: Parameters<typeof baselineById>[0]) => meanCorrelation(months(id));

    it('has six districts and six months ahead', () => {
        expect(months('seasonal_median').map(month => month.period)).toEqual(['202404', '202405', '202406', '202407', '202408', '202409']);
        expect(months('seasonal_median').every(month => month.districts.length === 6)).toBe(true);
    });

    it('orders by cases per person, not by cases: Hill Top first and River Bend low in May', () => {
        const may = [...months('seasonal_median')[1].districts].sort((a, b) => b.observedIncidence - a.observedIncidence).map(district => district.id);
        expect(may[0]).toBe('hill-top');
        const byCases = [...months('seasonal_median')[1].districts].sort((a, b) => b.observed - a.observed).map(district => district.id);
        expect(byCases.slice(0, 2)).toEqual(['green-valley', 'river-bend']);
        expect(may.indexOf('river-bend')).toBeGreaterThan(2);
    });

    it('matches what the slide shows', () => {
        expect(months('seasonal_median')[1].correlation).toBeCloseTo(0.77, 2);
        expect(score('seasonal_median')).toBeCloseTo(0.91, 2);
        expect(score('seasonal_shift_persistence')).toBeCloseTo(0.93, 2);
        expect(score('persistence')).toBeLessThan(0.5);
    });

    it('leaves out districts without a population, as chap-core does', () => {
        const withMissing = SYNTHETIC_REGION.map((district, index) => (index === 0 ? { ...district, population: 0 } : district));
        expect(rankForecasts(withMissing, baselineById('seasonal_median').forecast, '202403', 1)[0].districts).toHaveLength(5);
    });
});
