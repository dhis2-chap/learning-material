import { describe, expect, it } from 'vitest';
import { ALL, averages, best, BLOCK, drawBlocks, estimate, LONG_RUN, makeScores, MANY_TABLES, oneDraw, rng, SCORES, SPLITS } from './bbc';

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
});
