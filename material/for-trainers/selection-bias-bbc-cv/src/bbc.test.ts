import { describe, expect, it } from 'vitest';
import { ALL, averages, best, BLOCK, drawBlocks, estimate, leftOut, LONG_RUN, makeScores, MANY_TABLES, oneDraw, rng, SCORES, SHARED_TABLES, SPLITS } from './bbc';

describe('BBC-CV on made-up scores', () => {
    it('draws as many split points as the table has, in blocks', () => {
        const counts = drawBlocks(rng(5));
        expect(counts.reduce((a, b) => a + b, 0)).toBe(SPLITS);
        expect(SPLITS % BLOCK).toBe(0);
    });

    it('scores the pick only on split points that were not drawn', () => {
        const draw = oneDraw(SCORES, rng(3));
        const left = draw.counts.map((count, i) => (count ? undefined : SCORES[i][draw.pick])).filter((value): value is number => value !== undefined);
        expect(left.length).toBe(draw.leftOutCount);
        expect(draw.leftOut).toBeCloseTo(left.reduce((a, b) => a + b, 0) / left.length, 9);
        expect(draw.pick).toBe(best(draw.drawn));
    });

    it('has a winner on the slide table that looks better than it is, and an estimate between the two', () => {
        const full = averages(SCORES, ALL);
        const winner = best(full);
        const result = estimate(SCORES, 1000, rng(11));
        expect(full[winner]).toBeGreaterThan(LONG_RUN[winner] + 2);
        expect(result.mean).toBeLessThan(full[winner] - 1);
        expect(result.mean).toBeGreaterThan(LONG_RUN[winner]);
    });

    it('finds about the right selection bias on average over many made-up tables', () => {
        const r = rng(999);
        let actual = 0;
        let estimated = 0;
        for (let seed = 1; seed <= MANY_TABLES.tables; seed++) {
            const scores = makeScores(seed);
            const full = averages(scores, ALL);
            const winner = best(full);
            actual += full[winner] - LONG_RUN[winner];
            estimated += full[winner] - estimate(scores, 400, r).mean;
        }
        expect(actual / MANY_TABLES.tables).toBeCloseTo(MANY_TABLES.actual, 1);
        expect(estimated / MANY_TABLES.tables).toBeCloseTo(MANY_TABLES.estimated, 1);
    });

    it('reads a draw only on months further than the gap from every drawn month', () => {
        expect(leftOut([1, 0, 0, 0, 0, 0, 2, 0])).toEqual([0, 1, 1, 1, 1, 1, 0, 1]);
        expect(leftOut([1, 0, 0, 0, 0, 0, 2, 0], 2)).toEqual([0, 0, 0, 1, 0, 0, 0, 0]);
    });

    it('finds too little when neighbouring months share luck, and about the right bias with a gap', () => {
        const { tables, shared, gap } = SHARED_TABLES;
        const r = rng(999);
        let actual = 0;
        let estimated = 0;
        let estimatedWithGap = 0;
        for (let seed = 1; seed <= tables; seed++) {
            const scores = makeScores(seed, shared);
            const full = averages(scores, ALL);
            const winner = best(full);
            actual += full[winner] - LONG_RUN[winner];
            estimated += full[winner] - estimate(scores, 400, r).mean;
            estimatedWithGap += full[winner] - estimate(scores, 400, r, gap).mean;
        }
        let scored = 0;
        const draws = 20000;
        for (let draw = 0; draw < draws; draw++) scored += leftOut(drawBlocks(r), gap).includes(1) ? 1 : 0;
        expect(actual / tables).toBeCloseTo(SHARED_TABLES.actual, 1);
        expect(estimated / tables).toBeCloseTo(SHARED_TABLES.estimated, 1);
        expect(estimatedWithGap / tables).toBeCloseTo(SHARED_TABLES.estimatedWithGap, 1);
        expect(scored / draws).toBeCloseTo(SHARED_TABLES.scored, 2);
    });
});
