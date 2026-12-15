// Curves for the diagrams: textbook distributions, not data.

/** Density of a normal distribution. */
export const normalDensity = (x: number, mean: number, sd: number) => Math.exp(-0.5 * ((x - mean) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));

/** Density of cases when log(1 + cases) is normal: what turning the samples back from the log scale does. */
export const casesDensity = (cases: number, mean: number, sd: number) => normalDensity(Math.log1p(cases), mean, sd) / (1 + cases);

/** Probabilities of the counts 0..max under a Poisson distribution. */
export const poisson = (mean: number, max: number) => {
    const out = [Math.exp(-mean)];
    for (let count = 1; count <= max; count++) out.push((out[count - 1] * mean) / count);
    return out;
};

/** Probabilities of the counts 0..max under a negative binomial with this mean; a smaller `size` is wider. */
export const negativeBinomial = (mean: number, size: number, max: number) => {
    const p = size / (size + mean);
    const out = [p ** size];
    for (let count = 1; count <= max; count++) out.push((out[count - 1] * (count - 1 + size) * (1 - p)) / count);
    return out;
};
