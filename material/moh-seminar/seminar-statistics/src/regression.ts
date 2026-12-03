// The statistics behind the slides: linear regression with one or many covariates, the measures of how close its
// predictions are, and cross-validation. All of it is plain arithmetic on the saved data, so the numbers a slide
// names are the numbers of the data it shows.

export const mean = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : NaN);

export const variance = (values: number[]) => {
    const middle = mean(values);
    return mean(values.map(value => (value - middle) ** 2));
};

export const spread = (values: number[]) => Math.sqrt(variance(values));

export const correlation = (a: number[], b: number[]) => {
    const [meanA, meanB] = [mean(a), mean(b)];
    const cross = a.reduce((sum, value, index) => sum + (value - meanA) * (b[index] - meanB), 0);
    return cross / Math.sqrt(a.reduce((sum, value) => sum + (value - meanA) ** 2, 0) * b.reduce((sum, value) => sum + (value - meanB) ** 2, 0));
};

export type Line = { intercept: number; slope: number };

/** Ordinary least squares with one covariate: the straight line with the smallest squared errors. */
export const linearFit = (x: number[], y: number[]): Line => {
    const [meanX, meanY] = [mean(x), mean(y)];
    const slope = x.reduce((sum, value, index) => sum + (value - meanX) * (y[index] - meanY), 0) / x.reduce((sum, value) => sum + (value - meanX) ** 2, 0);
    return { intercept: meanY - slope * meanX, slope };
};

export const linePrediction = (line: Line, x: number) => line.intercept + line.slope * x;

/** Solves the linear equations `matrix · answer = right` by Gaussian elimination with partial pivoting. */
export const solve = (matrix: number[][], right: number[]): number[] => {
    const size = right.length;
    const rows = matrix.map((row, index) => [...row, right[index]]);
    for (let column = 0; column < size; column += 1) {
        let pivot = column;
        for (let row = column + 1; row < size; row += 1) if (Math.abs(rows[row][column]) > Math.abs(rows[pivot][column])) pivot = row;
        [rows[column], rows[pivot]] = [rows[pivot], rows[column]];
        for (let row = column + 1; row < size; row += 1) {
            const factor = rows[row][column] / rows[column][column];
            if (factor === 0) continue;
            for (let at = column; at <= size; at += 1) rows[row][at] -= factor * rows[column][at];
        }
    }
    const answer = new Array<number>(size).fill(0);
    for (let row = size - 1; row >= 0; row -= 1) {
        let rest = rows[row][size];
        for (let at = row + 1; at < size; at += 1) rest -= rows[row][at] * answer[at];
        answer[row] = rest / rows[row][row];
    }
    return answer;
};

/** A fitted regression: give it rows of covariates, get predictions. */
export type Model = (rows: number[][]) => number[];

/**
 * Linear regression with any number of covariates (`rows[i]` holds the covariates of observation i). The covariates
 * are put on a common scale first. `ridge` above zero shrinks the coefficients towards zero (ridge regression); the
 * intercept is never shrunk.
 */
export const regressionFit = (rows: number[][], y: number[], ridge = 0): Model => {
    const width = rows[0]?.length ?? 0;
    const columns = Array.from({ length: width }, (_, column) => rows.map(row => row[column]));
    const middle = columns.map(mean);
    const scale = columns.map(column => spread(column) || 1);
    const design = (row: number[]) => [1, ...row.map((value, column) => (value - middle[column]) / scale[column])];
    const gram = Array.from({ length: width + 1 }, () => new Array<number>(width + 1).fill(0));
    const cross = new Array<number>(width + 1).fill(0);
    rows.forEach((row, index) => {
        const values = design(row);
        for (let a = 0; a <= width; a += 1) {
            cross[a] += values[a] * y[index];
            for (let b = a; b <= width; b += 1) gram[a][b] += values[a] * values[b];
        }
    });
    for (let a = 0; a <= width; a += 1) {
        for (let b = 0; b < a; b += 1) gram[a][b] = gram[b][a];
        if (a > 0) gram[a][a] += ridge;
    }
    const weights = solve(gram, cross);
    return fresh => fresh.map(row => design(row).reduce((sum, value, index) => sum + value * weights[index], 0));
};

/** The root of the mean squared error: large errors count more than small ones. */
export const rmse = (y: number[], predicted: number[]) => Math.sqrt(mean(y.map((value, index) => (value - predicted[index]) ** 2)));

/** The mean absolute error: every error counts by its size. */
export const mae = (y: number[], predicted: number[]) => mean(y.map((value, index) => Math.abs(value - predicted[index])));

/**
 * R squared: the share of the squared differences from a reference guess that the predictions take away. The
 * reference is the mean of `y` unless another one is given. 1 is perfect, 0 is no better than the reference, and
 * below 0 is worse than it.
 */
export const rSquared = (y: number[], predicted: number[], reference = mean(y)) =>
    1 - y.reduce((sum, value, index) => sum + (value - predicted[index]) ** 2, 0) / y.reduce((sum, value) => sum + (value - reference) ** 2, 0);

/** Adjusted R squared: R squared with a correction for the number of covariates the model was given. */
export const adjustedRSquared = (r2: number, observations: number, covariates: number) => 1 - ((1 - r2) * (observations - 1)) / (observations - covariates - 1);

/**
 * Cross-validation by group: each group in turn is left out, the model is trained on the rest, and it predicts the
 * group it has not seen. Gives one prediction for every observation.
 */
export const crossValidated = (rows: number[][], y: number[], groups: number[], ridge = 0): number[] => {
    const predicted = new Array<number>(y.length).fill(0);
    for (const group of new Set(groups)) {
        const train = groups.flatMap((value, index) => (value === group ? [] : [index]));
        const test = groups.flatMap((value, index) => (value === group ? [index] : []));
        const model = regressionFit(train.map(index => rows[index]), train.map(index => y[index]), ridge);
        model(test.map(index => rows[index])).forEach((value, at) => { predicted[test[at]] = value; });
    }
    return predicted;
};

/**
 * R squared for cross-validated predictions. The reference guess is made the same way as the predictions: for each
 * group left out, the mean of the other groups. So 0 means no better than guessing the mean of the training data.
 */
export const rSquaredUnseen = (y: number[], predicted: number[], groups: number[]) => {
    const guesses = crossValidated(y.map(() => []), y, groups);
    const squared = (values: number[]) => y.reduce((sum, value, index) => sum + (value - values[index]) ** 2, 0);
    return 1 - squared(predicted) / squared(guesses);
};

export type Scores = { covariates: number; r2: number; adjusted: number; cv: number; rmse: number; rmseCv: number };

/** The three R squared of one model: on the data it was trained on, adjusted, and cross-validated by group. */
export const scores = (rows: number[][], y: number[], groups: number[], ridge = 0): Scores => {
    const fitted = regressionFit(rows, y, ridge)(rows);
    const unseen = crossValidated(rows, y, groups, ridge);
    const r2 = rSquared(y, fitted);
    const covariates = rows[0]?.length ?? 0;
    return { covariates, r2, adjusted: adjustedRSquared(r2, y.length, covariates), cv: rSquaredUnseen(y, unseen, groups), rmse: rmse(y, fitted), rmseCv: rmse(y, unseen) };
};

/** The covariates with their squares and all products of two of them added: curves and interactions for a linear model. */
export const withSquaresAndProducts = (rows: number[][]): number[][] =>
    rows.map(row => [...row, ...row.flatMap((a, first) => row.slice(first).map(b => a * b))]);

/** Every way to pick at least one of `count` things, as lists of positions. */
export const subsets = (count: number): number[][] =>
    Array.from({ length: 2 ** count - 1 }, (_, index) => Array.from({ length: count }, (__, at) => at).filter(at => ((index + 1) >> at) & 1));
