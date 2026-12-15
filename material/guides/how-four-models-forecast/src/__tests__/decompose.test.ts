import { describe, expect, it } from 'vitest';
import { seasonLength, splitSeason } from '../decompose';

describe('seasonal split', () => {
    it('finds a pattern that repeats exactly and leaves a flat rest', () => {
        const year = [0, 3, 9, 3];
        const split = splitSeason([...year, ...year, ...year], 4);
        expect(split).toBeDefined();
        const { logged, seasonal, rest } = split!;
        expect(seasonal.slice(0, 4)).toEqual(seasonal.slice(4, 8));
        expect(seasonal.slice(0, 4).reduce((sum, value) => sum + value, 0)).toBeCloseTo(0);
        rest.forEach(value => expect(value).toBeCloseTo(rest[0]));
        logged.forEach((value, index) => expect(seasonal[index] + rest[index]).toBeCloseTo(value));
    });

    it('keeps a change of level in the rest', () => {
        const split = splitSeason([1, 5, 1, 5, 10, 50, 10, 50], 2)!;
        expect(split.rest[4]).toBeGreaterThan(split.rest[0]);
        expect(split.seasonal[1]).toBeGreaterThan(split.seasonal[0]);
    });

    it('needs two full seasons', () => {
        expect(splitSeason([1, 2, 3, 4, 5, 6, 7], 4)).toBeUndefined();
        expect(splitSeason([1, 2, 3, 4, 5, 6, 7, 8], 4)).toBeDefined();
    });

    it('knows the season of weekly and monthly data only', () => {
        expect(seasonLength('week')).toBe(52);
        expect(seasonLength('month')).toBe(12);
        expect(seasonLength('day')).toBeUndefined();
    });
});
