import { describe, expect, it } from 'vitest';
import {
    adjustedRSquared, correlation, crossValidated, linearFit, mae, regressionFit, rmse, rSquared, scores, solve, subsets, withSquaresAndProducts,
} from '../regression';

describe('the fits', () => {
    it('linear regression with one covariate finds an exact line', () => {
        const fit = linearFit([1, 2, 3, 4], [5, 7, 9, 11]);
        expect(fit.slope).toBeCloseTo(2);
        expect(fit.intercept).toBeCloseTo(3);
    });

    it('solves linear equations, also when the first row starts with zero', () => {
        const answer = solve([[0, 2, 1], [1, 1, 1], [2, 0, 3]], [7, 6, 11]);
        [1, 2, 3].forEach((value, index) => expect(answer[index]).toBeCloseTo(value));
    });

    it('linear regression with several covariates finds an exact plane and predicts new rows from it', () => {
        const rows = [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [1, 3]];
        const model = regressionFit(rows, rows.map(([a, b]) => 4 + 2 * a - 3 * b));
        expect(model([[10, 10]])[0]).toBeCloseTo(-6);
    });

    it('ridge regression pulls the predictions towards the mean', () => {
        const [x, y] = [[[1], [2], [3], [4]], [2, 4, 6, 8]];
        const [plain, shrunk] = [regressionFit(x, y)([[4]])[0], regressionFit(x, y, 10)([[4]])[0]];
        expect(plain).toBeCloseTo(8);
        expect(shrunk).toBeGreaterThan(5);
        expect(shrunk).toBeLessThan(plain);
    });
});

describe('the measures', () => {
    const [y, predicted] = [[1, 2, 3, 4], [1, 2, 3, 8]];

    it('RMSE counts a large error more than MAE does', () => {
        expect(mae(y, predicted)).toBeCloseTo(1);
        expect(rmse(y, predicted)).toBeCloseTo(2);
    });

    it('R squared is 1 for a perfect model, 0 for the mean and below 0 for worse than the mean', () => {
        expect(rSquared(y, y)).toBeCloseTo(1);
        expect(rSquared(y, [2.5, 2.5, 2.5, 2.5])).toBeCloseTo(0);
        expect(rSquared(y, [4, 3, 2, 1])).toBeLessThan(0);
        expect(rSquared(y, y.map(() => 2.5), 0)).toBeGreaterThan(0);
        expect(adjustedRSquared(0.5, 11, 5)).toBeCloseTo(0);
        expect(correlation([1, 2, 3], [2, 4, 6])).toBeCloseTo(1);
    });

    it('cross-validation predicts each group from the others', () => {
        // Two groups with different levels and no covariates: each is predicted by the other's mean.
        const predicted = crossValidated([[], [], [], []], [1, 1, 5, 5], [1, 1, 2, 2]);
        expect(predicted.map(value => Math.round(value))).toEqual([5, 5, 1, 1]);
        const result = scores([[1], [2], [3], [4], [5], [6]], [2, 4, 6, 8, 10, 12], [1, 1, 2, 2, 3, 3]);
        expect(result.r2).toBeCloseTo(1);
        expect(result.cv).toBeCloseTo(1);
    });

    it('builds squares and products, and every way to pick covariates', () => {
        expect(withSquaresAndProducts([[2, 3]])).toEqual([[2, 3, 4, 6, 9]]);
        expect(withSquaresAndProducts([[1, 2, 3, 4, 5, 6, 7, 8]])[0]).toHaveLength(44);
        expect(subsets(3)).toHaveLength(7);
        expect(subsets(2)).toEqual([[0], [1], [0, 1]]);
    });
});
