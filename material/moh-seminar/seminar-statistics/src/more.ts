import saved from './data/malawi-seasons.json';
import { COVARIATES, ROWS, SEASON_MEANS } from './data';
import { linearFit, linePrediction, mean, regressionFit, rSquared, type Line } from './regression';
import { N_ } from '@learning-material/deck/i18n';

// The parts of the session that go beyond a line and its R squared, on the same 17 country-wide seasons: predictions
// with uncertainty and the scores that judge them, Poisson regression on the case counts, a regression tree and a
// random forest, and nested cross-validation for each kind of choice. Everything that uses random numbers uses a
// seeded generator, so the slides show the same numbers every time.

const seasons = SEASON_MEANS.map(row => row.season);
const peaks = SEASON_MEANS.map(row => row.peak);
const temperature = SEASON_MEANS.map(row => row.temperature);
const climate = SEASON_MEANS.map(row => row.covariates);
const everySeason = seasons.map((_, index) => index);
const without = (index: number) => everySeason.filter(at => at !== index);
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** A small seeded random number generator (mulberry32). */
export const seeded = (seed: number) => {
    let state = seed;
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};
const normalDraw = (random: () => number) => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

// Uncertainty ---------------------------------------------------------------------------------------------------------
const normalPdf = (z: number) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
/** The normal distribution function (Abramowitz and Stegun 7.1.26, good to seven decimals). */
const normalCdf = (z: number) => {
    const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
    const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2);
    return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
};
/** CRPS of a normal predictive distribution: lower is better, in the unit of the outcome. */
export const crpsNormal = (middle: number, sd: number, outcome: number) => {
    const z = (outcome - middle) / sd;
    return sd * (z * (2 * normalCdf(z) - 1) + 2 * normalPdf(z) - 1 / Math.sqrt(Math.PI));
};
/** CRPS of a set of equally likely values (samples): the mean distance to the outcome, less half the mean distance between the values. */
export const crpsSamples = (values: number[], outcome: number) =>
    mean(values.map(value => Math.abs(value - outcome))) - 0.5 * mean(values.flatMap(a => values.map(b => Math.abs(a - b))));
/** The value below which `share` of the sorted values lie, with straight lines between them. */
export const quantile = (values: number[], share: number) => {
    const sorted = [...values].sort((a, b) => a - b);
    const at = share * (sorted.length - 1);
    const low = Math.floor(at);
    return sorted[low] + (sorted[Math.min(low + 1, sorted.length - 1)] - sorted[low]) * (at - low);
};
/** The Winkler score (interval score) of a range said to hold `share` of the outcomes: its width, plus a penalty when the outcome falls outside. */
export const winkler = (low: number, high: number, outcome: number, share: number) =>
    high - low + (2 / (1 - share)) * (Math.max(0, low - outcome) + Math.max(0, outcome - high));

export const RANGE_SHARE = 0.8;
/** The narrower range drawn inside it, as Chap does for a forecast. */
export const INNER_SHARE = 0.5;
const Z80 = 1.2816;
const Z50 = 0.6745;
type Predictive = { middle: number; low: number; high: number; innerLow: number; innerHigh: number; crps: number };
type Method = { key: string; name: string; predict: (train: number[], index: number) => (outcome: number) => Predictive };
const lineOn = (train: number[]) => {
    const line = linearFit(train.map(at => temperature[at]), train.map(at => peaks[at]));
    const residuals = train.map(at => peaks[at] - linePrediction(line, temperature[at]));
    return { line, residuals, sd: Math.sqrt(sum(residuals.map(value => value ** 2)) / (train.length - 2)) };
};
const normalRange = (middle: number, sd: number) => (outcome: number): Predictive => ({ middle, low: middle - Z80 * sd, high: middle + Z80 * sd, innerLow: middle - Z50 * sd, innerHigh: middle + Z50 * sd, crps: crpsNormal(middle, sd, outcome) });
/** Three predictive distributions: the two ways to sample around the line, and one that uses no covariate at all. */
export const METHODS: Method[] = [
    { key: 'normal', name: N_('Line, normal errors'), predict: (train, index) => { const fit = lineOn(train); return normalRange(linePrediction(fit.line, temperature[index]), fit.sd); } },
    {
        key: 'residuals', name: N_('Line, errors drawn from the training seasons'),
        predict: (train, index) => {
            const fit = lineOn(train);
            const middle = linePrediction(fit.line, temperature[index]);
            const values = fit.residuals.map(value => middle + value);
            const edge = (share: number, side: -1 | 1) => quantile(values, 0.5 + (side * share) / 2);
            return outcome => ({ middle, low: edge(RANGE_SHARE, -1), high: edge(RANGE_SHARE, 1), innerLow: edge(INNER_SHARE, -1), innerHigh: edge(INNER_SHARE, 1), crps: crpsSamples(values, outcome) });
        },
    },
    { key: 'history', name: N_('No covariate: the mean and spread of the other seasons'), predict: (train) => { const values = train.map(at => peaks[at]); const middle = mean(values); return normalRange(middle, Math.sqrt(sum(values.map(value => (value - middle) ** 2)) / (values.length - 1))); } },
];
const judged = (method: Method, train: number[], index: number) => {
    const made = method.predict(train, index)(peaks[index]);
    return { ...made, season: seasons[index], peak: peaks[index], winkler: winkler(made.low, made.high, peaks[index], RANGE_SHARE), inside: peaks[index] >= made.low && peaks[index] <= made.high, insideInner: peaks[index] >= made.innerLow && peaks[index] <= made.innerHigh };
};
/** Each method cross-validated: for every season left out, its range and its scores. */
export const UNCERTAINTY = METHODS.map((method) => {
    const rounds = everySeason.map(index => judged(method, without(index), index));
    return { ...method, rounds, crps: mean(rounds.map(round => round.crps)), winkler: mean(rounds.map(round => round.winkler)), inside: rounds.filter(round => round.inside).length, insideInner: rounds.filter(round => round.insideInner).length, mae: mean(rounds.map(round => Math.abs(round.middle - round.peak))) };
});
/** The line fitted to all the seasons, the spread of its errors, and samples at one temperature from both ways to sample. */
export const ALL_FIT = lineOn(everySeason);
export const SAMPLE_AT = 23;
const random = seeded(7);
export const SAMPLES = {
    middle: linePrediction(ALL_FIT.line, SAMPLE_AT),
    normal: Array.from({ length: 40 }, () => linePrediction(ALL_FIT.line, SAMPLE_AT) + ALL_FIT.sd * normalDraw(random)),
    residuals: Array.from({ length: 40 }, () => linePrediction(ALL_FIT.line, SAMPLE_AT) + ALL_FIT.residuals[Math.floor(random() * ALL_FIT.residuals.length)]),
    normalRange: [linePrediction(ALL_FIT.line, SAMPLE_AT) - Z80 * ALL_FIT.sd, linePrediction(ALL_FIT.line, SAMPLE_AT) + Z80 * ALL_FIT.sd] as [number, number],
    residualRange: [quantile(ALL_FIT.residuals, 0.1), quantile(ALL_FIT.residuals, 0.9)].map(value => value + linePrediction(ALL_FIT.line, SAMPLE_AT)) as [number, number],
};
export const normalDensity = (value: number, sd: number) => normalPdf(value / sd) / sd;

// Poisson regression -----------------------------------------------------------------------------------------------------
// The outcome as a count: the cases of the whole country in its peak month (the highest month from February to June),
// with the population as the exposure. The population of a district is worked back from its cases and incidence.
export const COUNTS = SEASON_MEANS.map((row) => {
    const months = saved.national.filter(item => item.period >= `${row.season}-02` && item.period <= `${row.season}-06`);
    const cases = Math.max(...months.map(item => item.cases));
    const population = sum(ROWS.filter(item => item.season === row.season).map(item => (item.cases / item.peak) * 1000));
    return { season: row.season, temperature: row.temperature, cases, population };
});
const centre = mean(temperature);
/** Poisson regression with a log link and the population as offset, fitted by Newton's method: cases = population × exp(a + b × temperature). */
const poissonFit = (train: number[]) => {
    let [a, b] = [Math.log(sum(train.map(at => COUNTS[at].cases)) / sum(train.map(at => COUNTS[at].population))), 0];
    for (let step = 0; step < 50; step += 1) {
        let [ga, gb, haa, hab, hbb] = [0, 0, 0, 0, 0];
        for (const at of train) {
            const x = COUNTS[at].temperature - centre;
            const expected = COUNTS[at].population * Math.exp(a + b * x);
            ga += COUNTS[at].cases - expected; gb += (COUNTS[at].cases - expected) * x;
            haa += expected; hab += expected * x; hbb += expected * x * x;
        }
        const det = haa * hbb - hab * hab;
        const [da, db] = [(hbb * ga - hab * gb) / det, (haa * gb - hab * ga) / det];
        a += da; b += db;
        if (Math.abs(da) + Math.abs(db) < 1e-12) break;
    }
    return { a, b, predict: (index: number) => COUNTS[index].population * Math.exp(a + b * (COUNTS[index].temperature - centre)) };
};
/** Linear regression on the rate (cases per person), turned back into cases with the population. */
const rateFit = (train: number[]) => {
    const line = linearFit(train.map(at => COUNTS[at].temperature), train.map(at => COUNTS[at].cases / COUNTS[at].population));
    return { line, predict: (index: number) => COUNTS[index].population * linePrediction(line, COUNTS[index].temperature) };
};
const countScores = (fit: (train: number[]) => { predict: (index: number) => number }) => {
    const cases = COUNTS.map(row => row.cases);
    const unseen = everySeason.map(index => fit(without(index)).predict(index));
    const guesses = everySeason.map(index => mean(without(index).map(at => COUNTS[at].cases / COUNTS[at].population)) * COUNTS[index].population);
    const squared = (values: number[]) => sum(values.map((value, index) => (cases[index] - value) ** 2));
    const logError = Math.sqrt(mean(unseen.map((value, index) => Math.log(value / cases[index]) ** 2)));
    return { unseen, r2: 1 - squared(unseen) / squared(guesses), rmse: Math.sqrt(squared(unseen) / cases.length), logError, percent: Math.exp(logError) - 1 };
};
export const POISSON_ALL = poissonFit(everySeason);
export const RATE_ALL = rateFit(everySeason);
const poissonUnseen = countScores(poissonFit);
export const COUNT_MODELS = [
    { name: N_('Linear regression on the rate'), ...countScores(rateFit) },
    { name: N_('Poisson regression'), ...poissonUnseen },
];
/** What the Poisson distribution says about the spread, against what the seasons show. */
export const POISSON_SPREAD = {
    /** The Poisson range for 80% of the outcomes, in cross-validation, and how many seasons fell inside. */
    inside: poissonUnseen.unseen.filter((value, index) => Math.abs(COUNTS[index].cases - value) <= Z80 * Math.sqrt(value)).length,
    poissonSd: Math.sqrt(mean(everySeason.map(index => POISSON_ALL.predict(index)))),
    realSd: Math.sqrt(sum(everySeason.map(index => (COUNTS[index].cases - POISSON_ALL.predict(index)) ** 2)) / (COUNTS.length - 2)),
    /** The variance of the errors divided by what Poisson expects (1 if the Poisson distribution held). */
    dispersion: sum(everySeason.map(index => (COUNTS[index].cases - POISSON_ALL.predict(index)) ** 2 / POISSON_ALL.predict(index))) / (COUNTS.length - 2),
    perDegree: Math.exp(POISSON_ALL.b) - 1,
};

// Machine learning: a regression tree and a random forest ----------------------------------------------------------------
export type Tree = { value: number; size: number; split?: { covariate: number; at: number; gain: number; below: Tree; above: Tree } };
type TreeOptions = { depth: number; leaf: number; tryCovariates?: number; random?: () => number };
const sse = (values: number[]) => { const middle = mean(values); return sum(values.map(value => (value - middle) ** 2)); };
/** A regression tree: at each step the split of one covariate that brings the squared error down the most. */
export const growTree = (rows: number[][], y: number[], options: TreeOptions, depth = 0): Tree => {
    const node: Tree = { value: mean(y), size: y.length };
    if (depth >= options.depth || y.length < 2 * options.leaf) return node;
    const width = rows[0].length;
    let allowed = Array.from({ length: width }, (_, at) => at);
    if (options.tryCovariates && options.random) {
        const random = options.random;
        allowed = allowed.map(at => ({ at, key: random() })).sort((a, b) => a.key - b.key).slice(0, options.tryCovariates).map(item => item.at);
    }
    const whole = sse(y);
    let best: { covariate: number; at: number; gain: number } | undefined;
    for (const covariate of allowed) {
        const order = rows.map((row, index) => ({ x: row[covariate], y: y[index] })).sort((a, b) => a.x - b.x);
        for (let cut = options.leaf; cut <= order.length - options.leaf; cut += 1) {
            if (order[cut].x === order[cut - 1].x) continue;
            const gain = whole - sse(order.slice(0, cut).map(item => item.y)) - sse(order.slice(cut).map(item => item.y));
            if (!best || gain > best.gain) best = { covariate, at: (order[cut].x + order[cut - 1].x) / 2, gain };
        }
    }
    if (!best || best.gain <= 0) return node;
    const { covariate, at } = best;
    const below = rows.map((row, index) => index).filter(index => rows[index][covariate] < at);
    const above = rows.map((row, index) => index).filter(index => rows[index][covariate] >= at);
    node.split = { ...best, below: growTree(below.map(index => rows[index]), below.map(index => y[index]), options, depth + 1), above: growTree(above.map(index => rows[index]), above.map(index => y[index]), options, depth + 1) };
    return node;
};
export const treePrediction = (tree: Tree, row: number[]): number => (tree.split ? treePrediction(row[tree.split.covariate] < tree.split.at ? tree.split.below : tree.split.above, row) : tree.value);
const TREE = { depth: 2, leaf: 3 };
export const FOREST_TREES = 100;
/** A random forest: many trees, each on a random draw of the seasons and trying a random few covariates at each split; the prediction is their mean. */
const growForest = (rows: number[][], y: number[], seed: number) => {
    const random = seeded(seed);
    return Array.from({ length: FOREST_TREES }, () => {
        const draw = y.map(() => Math.floor(random() * y.length));
        return growTree(draw.map(index => rows[index]), draw.map(index => y[index]), { depth: 3, leaf: 2, tryCovariates: 3, random });
    });
};
const forestPrediction = (forest: Tree[], row: number[]) => mean(forest.map(tree => treePrediction(tree, row)));

/** A way to make a model: given the seasons to train on, a function that predicts any season. */
type Maker = (train: number[]) => (index: number) => number;
const rowsOf = (train: number[]) => [train.map(at => climate[at]), train.map(at => peaks[at])] as const;
const treeMaker: Maker = (train) => { const tree = growTree(...rowsOf(train), TREE); return index => treePrediction(tree, climate[index]); };
const forestMaker: Maker = (train) => { const forest = growForest(...rowsOf(train), 11); return index => forestPrediction(forest, climate[index]); };
const lineMaker: Maker = (train) => { const line = linearFit(train.map(at => temperature[at]), train.map(at => peaks[at])); return index => linePrediction(line, temperature[index]); };
const middle = mean(temperature);
const scale = Math.sqrt(mean(temperature.map(value => (value - middle) ** 2)));
const powers = (value: number, degree: number) => Array.from({ length: degree }, (_, index) => ((value - middle) / scale) ** (index + 1));
const curveMaker = (degree: number): Maker => (train) => { const model = regressionFit(train.map(at => powers(temperature[at], degree)), train.map(at => peaks[at])); return index => model([powers(temperature[index], degree)])[0]; };
const singleMaker = (covariate: number): Maker => (train) => { const line = linearFit(train.map(at => climate[at][covariate]), train.map(at => peaks[at])); return index => linePrediction(line, climate[index][covariate]); };

/** R squared on unseen seasons, among the seasons in `among`: each is left out once, and zero means as good as the mean of the others. */
const unseenScore = (maker: Maker, among: number[]) => {
    let [model, guess] = [0, 0];
    for (const index of among) {
        const train = among.filter(at => at !== index);
        model += (peaks[index] - maker(train)(index)) ** 2;
        guess += (peaks[index] - mean(train.map(at => peaks[at]))) ** 2;
    }
    return 1 - model / guess;
};
const trainingScore = (maker: Maker) => { const model = maker(everySeason); return rSquared(peaks, everySeason.map(index => model(index))); };

export const TREE_ALL = growTree(climate, peaks, TREE);
const forestAll = growForest(climate, peaks, 11);
const gains = (tree: Tree, into: number[]) => { if (tree.split) { into[tree.split.covariate] += tree.split.gain; gains(tree.split.below, into); gains(tree.split.above, into); } return into; };
const importance = forestAll.reduce((total, tree) => gains(tree, total), COVARIATES.map(() => 0));
/** How much each covariate brought the squared error down over all the trees of the forest, as shares of the whole. */
export const FOREST_IMPORTANCE = COVARIATES.map((covariate, at) => ({ ...covariate, share: importance[at] / sum(importance) }));
export const MACHINE_MODELS = [
    { name: N_('Line, 1 covariate'), r2: trainingScore(lineMaker), cv: unseenScore(lineMaker, everySeason) },
    { name: N_('Regression tree'), r2: trainingScore(treeMaker), cv: unseenScore(treeMaker, everySeason) },
    { name: N_('Random forest'), r2: trainingScore(forestMaker), cv: unseenScore(forestMaker, everySeason) },
];

// Nested cross-validation for each kind of choice -------------------------------------------------------------------------
type Candidate = { name: string; maker: Maker };
/** The choice made on all the seasons, and the choice tested: in each outer round it is made again without the season left out. */
const nestedChoice = (candidates: Candidate[]) => {
    const onAll = candidates.map(candidate => unseenScore(candidate.maker, everySeason));
    const best = onAll.indexOf(Math.max(...onAll));
    let [model, guess] = [0, 0];
    const picks = candidates.map(() => 0);
    for (const index of everySeason) {
        const train = without(index);
        const inner = candidates.map(candidate => unseenScore(candidate.maker, train));
        const chosen = inner.indexOf(Math.max(...inner));
        picks[chosen] += 1;
        model += (peaks[index] - candidates[chosen].maker(train)(index)) ** 2;
        guess += (peaks[index] - mean(train.map(at => peaks[at]))) ** 2;
    }
    const most = picks.indexOf(Math.max(...picks));
    return { chosen: candidates[best].name, onAll: onAll[best], nested: 1 - model / guess, most: candidates[most].name, mostRounds: picks[most], different: picks.filter(value => value > 0).length };
};
/** The same for the way to give the uncertainty, chosen and judged by CRPS (lower is better). */
const nestedUncertainty = () => {
    const inner = (method: Method, among: number[]) => mean(among.map(index => judged(method, among.filter(at => at !== index), index).crps));
    const onAll = METHODS.map(method => inner(method, everySeason));
    const best = onAll.indexOf(Math.min(...onAll));
    const picks = METHODS.map(() => 0);
    const outer = everySeason.map((index) => {
        const train = without(index);
        const scores = METHODS.map(method => inner(method, train));
        const chosen = scores.indexOf(Math.min(...scores));
        picks[chosen] += 1;
        return judged(METHODS[chosen], train, index).crps;
    });
    const most = picks.indexOf(Math.max(...picks));
    return { chosen: METHODS[best].name, onAll: onAll[best], nested: mean(outer), most: METHODS[most].name, mostRounds: picks[most], different: picks.filter(value => value > 0).length };
};
export const CURVE_DEGREES = [1, 2, 4, 6];
/** The names of the curves, English, marked with N_: one for each degree in CURVE_DEGREES. */
const CURVE_NAMES: Record<number, string> = { 1: N_('A straight line'), 2: N_('A curve of degree 2'), 4: N_('A curve of degree 4'), 6: N_('A curve of degree 6') };
export const NESTED_KINDS = {
    covariate: nestedChoice(COVARIATES.map((covariate, at) => ({ name: covariate.label, maker: singleMaker(at) }))),
    curve: nestedChoice(CURVE_DEGREES.map(degree => ({ name: CURVE_NAMES[degree] ?? `A curve of degree ${degree}`, maker: curveMaker(degree) }))),
    machine: nestedChoice([{ name: N_('The line'), maker: lineMaker }, { name: N_('The regression tree'), maker: treeMaker }, { name: N_('The random forest'), maker: forestMaker }]),
    uncertainty: nestedUncertainty(),
};
export type { Line };
