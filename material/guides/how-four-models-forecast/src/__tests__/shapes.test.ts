import { describe, expect, it } from 'vitest';
import { carryForward, splitSeason } from '../decompose';
import { casesDensity, negativeBinomial, normalDensity, poisson } from '../shapes';

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const mean = (probabilities: number[]) => sum(probabilities.map((probability, count) => probability * count));
const variance = (probabilities: number[]) => sum(probabilities.map((probability, count) => probability * count ** 2)) - mean(probabilities) ** 2;

describe('diagram curves', () => {
    it('gives count distributions with the same mean, the negative binomial wider', () => {
        const [narrow, wide] = [poisson(10, 200), negativeBinomial(10, 3, 200)];
        expect(sum(narrow)).toBeCloseTo(1);
        expect(sum(wide)).toBeCloseTo(1);
        expect(mean(narrow)).toBeCloseTo(10);
        expect(mean(wide)).toBeCloseTo(10);
        expect(variance(narrow)).toBeCloseTo(10);
        expect(variance(wide)).toBeCloseTo(10 + 100 / 3);
    });

    it('turns a normal on the log scale into a density over cases that adds up to 1', () => {
        const step = 0.01;
        const area = sum(Array.from({ length: 100000 }, (_, index) => casesDensity(index * step, 3, 0.5) * step));
        expect(area).toBeCloseTo(1, 2);
        expect(normalDensity(3, 3, 0.5)).toBeGreaterThan(normalDensity(4, 3, 0.5));
    });
});

describe('carrying a split forward', () => {
    it('repeats the last seasonal cycle and holds the rest', () => {
        const year = [0, 3, 9, 3];
        const split = splitSeason([...year, ...year, ...year], 4)!;
        const forecast = carryForward(split, 4, 6);
        expect(forecast.seasonal).toEqual([...split.seasonal.slice(0, 4), ...split.seasonal.slice(0, 2)]);
        forecast.rest.forEach(value => expect(value).toBeCloseTo(split.rest[0]));
        // A series that repeats exactly is forecast exactly.
        forecast.sum.forEach((value, ahead) => expect(value).toBeCloseTo(Math.log1p(year[ahead % 4])));
    });
});
