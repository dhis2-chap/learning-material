import saved from './data/malawi-seasons.json';
import { N_ } from '@learning-material/deck/i18n';
import {
    correlation, crossValidated, linearFit, linePrediction, mae, mean, regressionFit, rmse, rSquared, rSquaredUnseen, scores, spread, subsets, withSquaresAndProducts,
} from './regression';

// Every number the slides name, worked out once from the data saved with this presentation
// (data/malawi-seasons.json), made from the public repository dhis2/climate-health-data (folder mwi, at the commit
// in the file's `source`). The file's `credits` and `processing` say where each column comes from and how the rows
// were made. The file has one row for each district of Malawi and each malaria season; the slides use the whole
// country, one point for each season: the mean over the districts.

export const COUNTRY_NAME = saved.country;
export const ROWS = saved.rows;
export const DISTRICTS = [...new Set(ROWS.map(row => row.district))];
export const SEASONS = { first: Math.min(...ROWS.map(row => row.season)), last: Math.max(...ROWS.map(row => row.season)) };
export const EXAMPLE = saved.example;

/** The covariates: rainfall and temperature summed up over 1, 3, 6 and 12 months, all ending in January. Labels are English, marked with N_. */
export const COVARIATES = [
    { key: 'r1', label: N_('Rainfall in January'), short: N_('Rain 1') },
    { key: 'r3', label: N_('Rainfall, November to January'), short: N_('Rain 3') },
    { key: 'r6', label: N_('Rainfall, August to January'), short: N_('Rain 6') },
    { key: 'r12', label: N_('Rainfall, February to January'), short: N_('Rain 12') },
    { key: 't1', label: N_('Mean temperature in January'), short: N_('Temp. 1') },
    { key: 't3', label: N_('Mean temperature, November to January'), short: N_('Temp. 3') },
    { key: 't6', label: N_('Mean temperature, August to January'), short: N_('Temp. 6') },
    { key: 't12', label: N_('Mean temperature, February to January'), short: N_('Temp. 12') },
] as const;

// The whole country: one point for each season, the mean over the districts of the peak and of each covariate.
// The 2013 season is left out: its monthly curve is flat, with no seasonal peak, in the period the source adjusted
// for underreporting, so its peak is not comparable with the other seasons.
export const SEASON_LEFT_OUT = 2013;
const seasonList = [...new Set(ROWS.map(row => row.season))].filter(season => season !== SEASON_LEFT_OUT).sort((a, b) => a - b);
export const SEASON_MEANS = seasonList.map((season) => {
    const rows = ROWS.filter(row => row.season === season);
    const covariates = COVARIATES.map(covariate => mean(rows.map(row => row[covariate.key])));
    return { season, temperature: mean(rows.map(row => row.t1)), peak: mean(rows.map(row => row.peak)), covariates };
});
export const SEASON_COUNT = SEASON_MEANS.length;
const countryTemperature = SEASON_MEANS.map(row => row.temperature);
const countryPeaks = SEASON_MEANS.map(row => row.peak);
const CLIMATE = SEASON_MEANS.map(row => row.covariates);

// Training and predicting: one covariate, the mean temperature in January ------------------------------------------
export const COUNTRY_LINE = linearFit(countryTemperature, countryPeaks);
export const COUNTRY_FITTED = countryTemperature.map(value => linePrediction(COUNTRY_LINE, value));
export const COUNTRY_ERRORS = countryPeaks.map((value, index) => value - COUNTRY_FITTED[index]);
export const COUNTRY_RMSE = rmse(countryPeaks, COUNTRY_FITTED);
export const COUNTRY_MAE = mae(countryPeaks, COUNTRY_FITTED);
export const COUNTRY_R2 = rSquared(countryPeaks, COUNTRY_FITTED);
export const COUNTRY_SCORES = scores(countryTemperature.map(value => [value]), countryPeaks, seasonList);
export const COUNTRY_MEAN_PEAK = mean(countryPeaks);
/** The season with the largest error, and its share of the whole squared error. */
const largest = COUNTRY_ERRORS.reduce((best, value, index) => (Math.abs(value) > Math.abs(COUNTRY_ERRORS[best]) ? index : best), 0);
export const LARGEST_ERROR = { season: SEASON_MEANS[largest].season, error: COUNTRY_ERRORS[largest], share: COUNTRY_ERRORS[largest] ** 2 / COUNTRY_ERRORS.reduce((sum, value) => sum + value ** 2, 0) };

// Non-linearities on the same points: a polynomial in the January temperature, of higher and higher degree. The
// temperature is centred and scaled first, so that its powers stay well-behaved numbers.
const temperatureMiddle = mean(countryTemperature);
const temperatureScale = spread(countryTemperature);
const powers = (temperature: number, degree: number) => Array.from({ length: degree }, (_, index) => ((temperature - temperatureMiddle) / temperatureScale) ** (index + 1));
/** The degrees shown: a straight line, then curves with more and more bends. */
export const DEGREES = [1, 2, 4, 6];
export const CURVES = DEGREES.map((degree) => {
    const rows = countryTemperature.map(value => powers(value, degree));
    const model = regressionFit(rows, countryPeaks);
    return { degree, scores: scores(rows, countryPeaks, seasonList), at: (temperature: number) => model([powers(temperature, degree)])[0] };
});

/**
 * Cross-validation of the curve of the highest degree, one round for each season: the curve fitted to the other
 * seasons, what it predicts for the season left out, and what the straight line predicts in the same round.
 */
export const ROUND_DEGREE = DEGREES[DEGREES.length - 1];
export const CV_ROUNDS = SEASON_MEANS.map((left, index) => {
    const others = SEASON_MEANS.filter((_, at) => at !== index);
    const peaks = others.map(row => row.peak);
    const model = regressionFit(others.map(row => powers(row.temperature, ROUND_DEGREE)), peaks);
    const at = (temperature: number) => model([powers(temperature, ROUND_DEGREE)])[0];
    const line = linePrediction(linearFit(others.map(row => row.temperature), peaks), left.temperature);
    return { ...left, at, predicted: at(left.temperature), line, guess: mean(peaks) };
});

// Validating compares models: each of the eight covariates on its own ------------------------------------------------
export const SINGLE = COVARIATES.map((covariate, at) => ({ ...covariate, scores: scores(CLIMATE.map(row => [row[at]]), countryPeaks, seasonList) }));

/** The eight candidates, each fitted to all the seasons: a straight line on one covariate. */
export const SINGLE_FITS = SINGLE.map((model, at) => {
    const values = CLIMATE.map(row => row[at]);
    return { ...model, unit: model.key.startsWith('r') ? 'mm' : '°C', values, line: linearFit(values, countryPeaks) };
});
/** Chosen on all the seasons by the R squared on the training data: fair, since every candidate is equally flexible. */
export const SINGLE_BEST = SINGLE_FITS.reduce((best, model) => (model.scores.r2 > best.scores.r2 ? model : best), SINGLE_FITS[0]);

// Testing: many models are tried, every way to use some of the eight covariates, and the best one is chosen by its
// cross-validated score. That score helped choose the model, so it is too good.
const SUBSETS = subsets(COVARIATES.length);
const pick = (rows: number[][], picked: number[]) => rows.map(row => picked.map(at => row[at]));
const bestOf = <T extends { cv: number }>(candidates: T[]) => candidates.reduce((best, item) => (item.cv > best.cv ? item : best), candidates[0]);
const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
/** Every candidate with its cross-validated R squared on the given seasons. */
const candidatesOn = (indexes: number[], models = SUBSETS) => {
    const [peaks, seasons] = [indexes.map(index => countryPeaks[index]), indexes.map(index => seasonList[index])];
    const rows = indexes.map(index => CLIMATE[index]);
    return models.map((picked) => {
        const chosen = pick(rows, picked);
        return { picked, cv: rSquaredUnseen(peaks, crossValidated(chosen, peaks, seasons), seasons) };
    });
};
const everySeason = SEASON_MEANS.map((_, index) => index);
const CANDIDATES = candidatesOn(everySeason);
/** Chosen on all the seasons at once: the score that also picked the model. */
export const CHOSEN_ON_ALL = bestOf(CANDIDATES);
export const CLIMATE_SELECTION = {
    count: CANDIDATES.length,
    best: CHOSEN_ON_ALL,
    medianCv: median(CANDIDATES.map(item => item.cv)),
    aboveZero: CANDIDATES.filter(item => item.cv > 0).length,
    all: CANDIDATES.map(item => item.cv),
};

// Nested cross-validation: every season is test data once. In each outer round one season is left out, all the
// candidate models are cross-validated on the other seasons, the best one is chosen there, trained on those seasons
// and asked to predict the season left out. The choice is made again in every round, so no round's test season has
// a part in it.
const nestedRounds = (models: number[][]) => SEASON_MEANS.map((left, index) => {
    const others = everySeason.filter(at => at !== index);
    const chosen = bestOf(candidatesOn(others, models));
    const peaks = others.map(at => countryPeaks[at]);
    const predicted = regressionFit(pick(others.map(at => CLIMATE[at]), chosen.picked), peaks)(pick([CLIMATE[index]], chosen.picked))[0];
    return { season: left.season, peak: left.peak, picked: chosen.picked, inner: chosen.cv, predicted, guess: mean(peaks) };
});
const squaredSum = (values: number[]) => values.reduce((sum, value) => sum + value ** 2, 0);
const nestedR2 = (rounds: { peak: number; predicted: number; guess: number }[]) =>
    1 - squaredSum(rounds.map(round => round.peak - round.predicted)) / squaredSum(rounds.map(round => round.peak - round.guess));
export const NESTED_ROUNDS = nestedRounds(SUBSETS);
export const NESTED_R2 = nestedR2(NESTED_ROUNDS);
/** How many different models were chosen over the rounds, and how often the one chosen on all the seasons. */
export const NESTED_CHOICES = {
    different: new Set(NESTED_ROUNDS.map(round => round.picked.join(','))).size,
    sameAsAll: NESTED_ROUNDS.filter(round => round.picked.join(',') === CHOSEN_ON_ALL.picked.join(',')).length,
};

// Checking the selection among the eight simple models with one cross-validation loop. In each round a season is
// left out, the eight lines are fitted to the other seasons, the one with the highest R squared on those seasons is
// chosen, and it predicts the season left out. No inner cross-validation is needed: the candidates are equally
// flexible, so the R squared on the training data ranks them fairly.
export const SELECTION_ROUNDS = SEASON_MEANS.map((left, index) => {
    const others = everySeason.filter(at => at !== index);
    const peaks = others.map(at => countryPeaks[at]);
    const candidates = SINGLE_FITS.map((model) => {
        const line = linearFit(others.map(at => model.values[at]), peaks);
        return { line, r2: rSquared(peaks, others.map(at => linePrediction(line, model.values[at]))) };
    });
    const chosen = candidates.reduce((best, item, at) => (item.r2 > candidates[best].r2 ? at : best), 0);
    const x = SINGLE_FITS[chosen].values[index];
    return { season: left.season, peak: left.peak, chosen, candidates, x, predicted: linePrediction(candidates[chosen].line, x), guess: mean(peaks) };
});
export const SELECTION_R2 = nestedR2(SELECTION_ROUNDS);

// The same with fewer models to choose from: only the eight that use one covariate each.
const ONE_AT_A_TIME = COVARIATES.map((_, at) => [at]);
export const SINGLE_NESTED_ROUNDS = nestedRounds(ONE_AT_A_TIME);
export const SINGLE_NESTED_R2 = nestedR2(SINGLE_NESTED_ROUNDS);
/** The best of the eight when chosen on all the seasons, and how often each covariate was chosen over the rounds. */
export const SINGLE_CHOSEN_ON_ALL = bestOf(candidatesOn(everySeason, ONE_AT_A_TIME));
export const SINGLE_NESTED_PICKS = COVARIATES.map((covariate, at) => ({ ...covariate, rounds: SINGLE_NESTED_ROUNDS.filter(round => round.picked[0] === at).map(round => round.season) }))
    .filter(item => item.rounds.length > 0);

// Uncertainty: the ranges linear regression gives around the line, and how many seasons fall inside each ------------
const errorSpread = spread(COUNTRY_ERRORS);
/** A range said to hold `share` of the outcomes: the line plus and minus `width`, from the normal distribution. */
export const RANGES = [{ share: 0.8, factor: 1.2816 }, { share: 0.5, factor: 0.6745 }].map(({ share, factor }) => {
    const width = factor * errorSpread;
    return { share, width, inside: COUNTRY_ERRORS.filter(value => Math.abs(value) <= width).length };
});

// Flexible models: all eight covariates, and their squares and products, with and without ridge ---------------------
export const ONE = COUNTRY_SCORES;
export const EIGHT = scores(CLIMATE, countryPeaks, seasonList);
/** Ridge regression holds the coefficients back, with one fixed strength. */
export const RIDGE_STRENGTH = 10;
export const EIGHT_RIDGE = scores(CLIMATE, countryPeaks, seasonList, RIDGE_STRENGTH);
/** With squares and products there are more covariates than seasons, so only the ridge version can be fitted. */
export const FLEXIBLE_RIDGE = scores(withSquaresAndProducts(CLIMATE), countryPeaks, seasonList, RIDGE_STRENGTH);

// Count data: the cases of the whole country month by month, grouped by month of the year ---------------------------
/** The months without a seasonal pattern, in the period the source adjusted for underreporting, are left out. */
export const FLAT_PERIOD = { from: '2012-07', to: '2013-12' };
/** English, marked with N_: show them with `i18n.t(name)`. */
export const MONTH_NAMES = [N_('January'), N_('February'), N_('March'), N_('April'), N_('May'), N_('June'), N_('July'), N_('August'), N_('September'), N_('October'), N_('November'), N_('December')];
export const monthName = (month: number) => MONTH_NAMES[month - 1] ?? '';
const usable = saved.national.filter(row => row.period < FLAT_PERIOD.from || row.period > FLAT_PERIOD.to);
export const MONTH_CASES = MONTH_NAMES.map((name, index) => {
    const cases = usable.filter(row => Number(row.period.slice(5)) === index + 1).map(row => row.cases);
    return { month: index + 1, name, years: cases.length, mean: mean(cases), spread: spread(cases) };
}).sort((a, b) => a.mean - b.mean);
export const CASES_MEAN_SPREAD_CORRELATION = correlation(MONTH_CASES.map(row => row.mean), MONTH_CASES.map(row => row.spread));

export const PEAK_MONTHS = [2, 3, 4, 5, 6].map(month => ({ month, count: ROWS.filter(row => row.peakMonth === month).length }));

export const one = (value: number) => value.toFixed(1);
export const two = (value: number) => value.toFixed(2);
/** A number the way it is said: 14,400. */
export const count = (value: number) => Math.round(value).toLocaleString('en');
/** A case number to the nearest thousand, for text beside a plot. */
export const thousands = (value: number) => (Math.round(value / 1000) * 1000).toLocaleString('en');
/** A share as a whole percentage. */
export const percent = (value: number) => `${Math.round(value * 100)}%`;
/** An R squared with a real minus sign, so −0.06 does not break over two lines. */
export const signed = (value: number) => (value < 0 && value.toFixed(2) !== '-0.00' ? `−${Math.abs(value).toFixed(2)}` : Math.abs(value).toFixed(2));
