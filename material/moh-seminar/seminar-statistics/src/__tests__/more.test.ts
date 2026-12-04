import { ZONE_FIT, ZONE_GAPS, ZONE_INSIDE, ZONE_POINTS, ZONE_POISSON, ZONE_SUMMARY } from '../zones';
import { describe, expect, it } from 'vitest';
import {
    COUNT_MODELS, COUNTS, crpsNormal, crpsSamples, FOREST_IMPORTANCE, growTree, MACHINE_MODELS, NESTED_KINDS, POISSON_ALL, POISSON_SPREAD, quantile, seeded, treePrediction, UNCERTAINTY, winkler,
} from '../more';
import { SEASON_COUNT, SINGLE_NESTED_R2 } from '../data';

describe('seminar-statistics: scores for a prediction with uncertainty', () => {
    it('CRPS of a single value is the absolute error, and CRPS of many normal samples is the normal formula', () => {
        expect(crpsSamples([3], 5)).toBeCloseTo(2, 10);
        const random = seeded(3);
        const draws = Array.from({ length: 4000 }, () => 10 + 2 * Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random()));
        expect(crpsSamples(draws, 11)).toBeCloseTo(crpsNormal(10, 2, 11), 1);
        expect(crpsNormal(0, 1, 0)).toBeCloseTo(0.2337, 3);
    });

    it('the Winkler score is the width inside the range and grows with the distance outside it', () => {
        expect(winkler(10, 20, 15, 0.8)).toBe(10);
        expect(winkler(10, 20, 22, 0.8)).toBeCloseTo(10 + 10 * 2, 10);
        expect(quantile([1, 2, 3, 4, 5], 0.5)).toBe(3);
    });

    it('both ways to sample beat the forecast without a covariate on unseen seasons', () => {
        const [normal, drawn, history] = UNCERTAINTY;
        expect(normal.crps).toBeLessThan(history.crps);
        expect(drawn.crps).toBeLessThan(history.crps);
        expect(normal.winkler).toBeLessThan(history.winkler);
        expect(normal.crps).toBeLessThan(normal.mae);
        expect(normal.rounds).toHaveLength(SEASON_COUNT);
    });

    it('the 50% range lies inside the 80% range, so a peak in it is in both', () => {
        for (const method of UNCERTAINTY) {
            expect(method.rounds.every(round => round.low <= round.innerLow && round.innerHigh <= round.high)).toBe(true);
            expect(method.insideInner).toBeLessThanOrEqual(method.inside);
            expect(method.rounds.filter(round => round.insideInner).length).toBe(method.insideInner);
        }
    });
});

describe('seminar-statistics: Poisson regression on the cases', () => {
    it('fits the totals, and gives far less spread than the seasons show', () => {
        const fitted = COUNTS.map((_, index) => POISSON_ALL.predict(index));
        expect(fitted.reduce((sum, value) => sum + value, 0)).toBeCloseTo(COUNTS.reduce((sum, row) => sum + row.cases, 0), 0);
        expect(POISSON_SPREAD.perDegree).toBeGreaterThan(0.1);
        expect(POISSON_SPREAD.dispersion).toBeGreaterThan(1000);
        expect(POISSON_SPREAD.inside).toBeLessThan(3);
        expect(Math.abs(COUNT_MODELS[0].logError - COUNT_MODELS[1].logError)).toBeLessThan(0.02);
    });
});

describe('seminar-statistics: tree, forest and nested choices', () => {
    it('a tree splits where the squared error falls the most', () => {
        const tree = growTree([[1], [2], [3], [10], [11], [12]], [0, 0, 0, 5, 5, 5], { depth: 1, leaf: 2 });
        expect(tree.split?.at).toBeCloseTo(6.5, 10);
        expect(treePrediction(tree, [2])).toBe(0);
        expect(treePrediction(tree, [20])).toBe(5);
    });

    it('the tree and the forest fit the training seasons better than the line and predict unseen seasons worse', () => {
        const [line, tree, forest] = MACHINE_MODELS;
        expect(tree.r2).toBeGreaterThan(line.r2);
        expect(forest.r2).toBeGreaterThan(line.r2);
        expect(tree.cv).toBeLessThan(forest.cv);
        expect(forest.cv).toBeLessThan(line.cv);
        expect(FOREST_IMPORTANCE.reduce((sum, item) => sum + item.share, 0)).toBeCloseTo(1, 10);
    });

    it('nested cross-validation of the choice of covariate agrees with the stepped slide, and the line wins the other choices', () => {
        expect(NESTED_KINDS.covariate.nested).toBeCloseTo(SINGLE_NESTED_R2, 8);
        expect(NESTED_KINDS.curve.chosen).toBe('A straight line');
        expect(NESTED_KINDS.machine.chosen).toBe('The line');
        expect(NESTED_KINDS.uncertainty.nested).toBeGreaterThanOrEqual(NESTED_KINDS.uncertainty.onAll - 1e-9);
    });

    it('the zones cover every district once, and Poisson regression gives each zone its own cases back in total', () => {
        expect(ZONE_GAPS).toEqual([]);
        expect(ZONE_POINTS).toHaveLength(ZONE_SUMMARY.length * 17);
        for (const zone of ZONE_SUMMARY) expect(zone.expected).toBeCloseTo(zone.cases, 3);
        expect(ZONE_POISSON.perDegree).toBeGreaterThan(0);
        expect(ZONE_FIT.every(point => point.expected > 0)).toBe(true);
    });

    it('the errors of the zones grow with their cases, and the Poisson range holds almost no season', () => {
        const spreads = ZONE_SUMMARY.map(zone => zone.errorSpread);
        expect([...spreads].sort((a, b) => a - b)).toEqual(spreads);
        expect(ZONE_INSIDE.poisson).toBeLessThan(5);
        const largest = ZONE_SUMMARY[ZONE_SUMMARY.length - 1];
        expect(largest.inside.oneSpread).toBeLessThan(largest.inside.growing);
    });
});
