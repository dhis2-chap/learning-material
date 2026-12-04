import type { ReactNode } from 'react';
import { CLIMATE_SELECTION, COUNTRY_ERRORS, COUNTRY_MAE, COUNTRY_MEAN_PEAK, COUNTRY_R2, COUNTRY_RMSE, COVARIATES, count, NESTED_CHOICES, NESTED_R2, one, percent, SEASON_COUNT, SEASON_MEANS, signed, two, CURVES, COUNTRY_LINE } from '../data';
import {
    ALL_FIT, COUNT_MODELS, COUNTS, FOREST_IMPORTANCE, FOREST_TREES, MACHINE_MODELS, NESTED_KINDS, normalDensity, POISSON_ALL, POISSON_SPREAD, RANGE_SHARE, INNER_SHARE, RATE_ALL, SAMPLE_AT, SAMPLES, TREE_ALL,
    UNCERTAINTY, type Tree,
} from '../more';
import { linePrediction } from '../regression';
import { curveOf, Plot, type Mark } from './Plot';
import { COUNTRY_X, COUNTRY_Y, lowerFirst, Metric, PEAK_AXIS, TEMPERATURE_AXIS, View } from './StatViews';

// The views of the parts added to the session: prediction with a curve, predictions with uncertainty and their
// scores, Poisson regression on the case counts, a regression tree and a random forest, and the table of nested
// cross-validation for each kind of choice. All on the 17 country-wide seasons.

const seasonPoints = SEASON_MEANS.map(row => ({ x: row.temperature, y: row.peak }));
const lineAt = (value: number) => linePrediction(COUNTRY_LINE, value);
const SHARE = percent(RANGE_SHARE);
const INNER = percent(INNER_SHARE);

/** Predicting with a curve: the value on the curve of degree 4 for a new temperature, beside the value on the line. */
export const CurvePredict = () => {
    const at = 23.5;
    const curve = CURVES[2];
    return (
        <View
            plot={(
                <Plot x={COUNTRY_X} y={COUNTRY_Y} xLabel={TEMPERATURE_AXIS} yLabel={PEAK_AXIS} label={`The seasons with the line and the curve of degree ${curve.degree}, and what each predicts at ${at} degrees`}
                    marks={[
                        { kind: 'marker', x: at, className: 'stat-marker' },
                        { kind: 'curve', className: 'stat-line', data: curveOf(lineAt, COUNTRY_X, 2) },
                        { kind: 'curve', className: 'stat-curve', data: curveOf(curve.at, COUNTRY_X, 120) },
                        { kind: 'points', className: 'stat-week-strong', radius: 7, data: seasonPoints },
                        { kind: 'points', className: 'stat-chosen', radius: 10, data: [{ x: at, y: curve.at(at) }] },
                    ]} />
            )}
            legend={(
                <>
                    <span><span className="key key-week" /> one season</span>
                    <span><span className="key key-line" /> the line</span>
                    <span><span className="key key-curve" /> the curve of degree {curve.degree}</span>
                    <span><span className="key key-marker" /> a new season at {at} °C</span>
                </>
            )}
        >
            <Metric value={one(curve.at(at))} label={`cases per 1,000: the prediction of the curve at ${at} °C`} />
            <Metric value={one(lineAt(at))} label="what the line predicts for the same season">
                <p>Predicting works as before: put the new temperature in, read the value off. Only the shape has changed.</p>
            </Metric>
        </View>
    );
};

/** Training with uncertainty: the errors of the line, kept as they are, and the normal distribution with their spread. */
export const ErrorSpread = () => {
    const reach = Math.ceil((Math.max(...ALL_FIT.residuals.map(Math.abs)) + 4) / 5) * 5;
    const top = normalDensity(0, ALL_FIT.sd) * 1.25;
    return (
        <View
            plot={(
                <Plot x={[-reach, reach]} y={[0, top]} xLabel="Error of the line, cases per 1,000" yLabel="How common" yTick={() => ''} label="The errors of the line for the 17 seasons, and the normal distribution with the same spread"
                    marks={[
                        { kind: 'curve', className: 'stat-curve', data: curveOf(value => normalDensity(value, ALL_FIT.sd), [-reach, reach], 160) },
                        { kind: 'points', className: 'stat-validation', radius: 7, data: ALL_FIT.residuals.map(value => ({ x: value, y: top * 0.04 })) },
                    ]} />
            )}
            legend={(
                <>
                    <span><span className="key key-validation" /> the error of one season: the real peak minus the line</span>
                    <span><span className="key key-curve" /> the normal distribution with the same spread</span>
                </>
            )}
        >
            <Metric value={`±${one(ALL_FIT.sd)}`} label="cases per 1,000: the spread of the errors. Way 1 keeps this one number and assumes a normal distribution" />
            <Metric value={SEASON_COUNT} label="errors, kept as they are. Way 2 assumes no shape and draws from these">
                <p>Both train the same line first. What is added is a description of how far off the line usually is.</p>
            </Metric>
        </View>
    );
};

/** Predicting with uncertainty: samples for a new season from both ways, with the range for 80% of them. */
export const SamplePredict = () => {
    const [left, right] = [SAMPLE_AT - 0.06, SAMPLE_AT + 0.06];
    const span = (range: [number, number]) => `${one(range[0])} to ${one(range[1])}`;
    return (
        <View
            plot={(
                <Plot x={COUNTRY_X} y={COUNTRY_Y} xLabel={TEMPERATURE_AXIS} yLabel={PEAK_AXIS} label={`The line, and samples of the peak for a new season at ${SAMPLE_AT} degrees from both ways to sample`}
                    marks={[
                        { kind: 'curve', className: 'stat-line', data: curveOf(lineAt, COUNTRY_X, 2) },
                        { kind: 'points', className: 'stat-week', radius: 6, data: seasonPoints },
                        { kind: 'points', className: 'stat-sample-normal', radius: 4.5, data: SAMPLES.normal.map(value => ({ x: left, y: value })) },
                        { kind: 'points', className: 'stat-sample-drawn', radius: 4.5, data: SAMPLES.residuals.map(value => ({ x: right, y: value })) },
                    ]} />
            )}
            legend={(
                <>
                    <span><span className="key key-line" /> the line</span>
                    <span><span className="key key-sample-normal" /> {SAMPLES.normal.length} samples with normal errors</span>
                    <span><span className="key key-sample-drawn" /> {SAMPLES.residuals.length} samples with errors drawn from the training seasons</span>
                </>
            )}
        >
            <Metric value={one(SAMPLES.middle)} label={`cases per 1,000: the value on the line for a new season at ${SAMPLE_AT} °C. Each sample is this value plus one error`} />
            <Metric value={span(SAMPLES.normalRange)} label={`the range for ${SHARE} of the outcomes, with normal errors`}>
                <p>With errors drawn from the training seasons: {span(SAMPLES.residualRange)}.</p>
            </Metric>
        </View>
    );
};

const METHOD_SHORT: Record<string, string> = { normal: 'Normal errors', residuals: 'Errors from training', history: 'No covariate' };

/** Validating the uncertainty: each season's range from the round that left it out, and the scores of the three forecasts. */
export const UncertaintyScores = () => {
    const shown = UNCERTAINTY[0];
    const all = UNCERTAINTY.flatMap(method => method.rounds.flatMap(round => [round.low, round.high, round.peak]));
    const range: [number, number] = [Math.floor(Math.min(...all) / 10) * 10, Math.ceil(Math.max(...all) / 10) * 10];
    const first = shown.rounds[0].season;
    const last = shown.rounds[shown.rounds.length - 1].season;
    return (
        <View
            plot={(
                <Plot x={[first - 0.7, last + 0.7]} y={range} height={360} xTicks={shown.rounds.filter(round => round.season % 2 === 0).map(round => round.season)} xLabel="Season" yLabel={PEAK_AXIS}
                    label={`For each season, the ranges for ${SHARE} and ${INNER} of the outcomes from the line fitted without that season, and the real peak`}
                    marks={[
                        { kind: 'segments', className: 'stat-range-bar', data: shown.rounds.map(round => ({ x: round.season, from: round.low, to: round.high })) },
                        { kind: 'segments', className: 'stat-range-bar-inner', data: shown.rounds.map(round => ({ x: round.season, from: round.innerLow, to: round.innerHigh })) },
                        { kind: 'points', className: 'stat-validation', radius: 7, data: shown.rounds.filter(round => round.insideInner).map(round => ({ x: round.season, y: round.peak })) },
                        { kind: 'points', className: 'stat-week-strong', radius: 7, data: shown.rounds.filter(round => round.inside && !round.insideInner).map(round => ({ x: round.season, y: round.peak })) },
                        { kind: 'points', className: 'stat-test', radius: 7, data: shown.rounds.filter(round => !round.inside).map(round => ({ x: round.season, y: round.peak })) },
                    ]} />
            )}
            legend={(
                <>
                    <span><span className="key key-range-bar" /> the {SHARE} range and <span className="key key-range-bar-inner" /> the {INNER} range for a season, from the line fitted without it (normal errors)</span>
                    <span><span className="key key-validation" /> the real peak, in the {INNER} range</span>
                    <span><span className="key key-week" /> only in the {SHARE} range</span>
                    <span><span className="key key-test" /> outside both</span>
                </>
            )}
        >
            <table className="stat-table stat-rounds stat-scores-small">
                <thead><tr><th>Forecast</th><th>CRPS</th><th>Winkler</th><th>In {INNER}</th><th>In {SHARE}</th></tr></thead>
                <tbody>
                    {UNCERTAINTY.map(method => (
                        <tr key={method.key}><td>{METHOD_SHORT[method.key]}</td><td>{two(method.crps)}</td><td>{one(method.winkler)}</td><td>{method.insideInner} of {SEASON_COUNT}</td><td>{method.inside} of {SEASON_COUNT}</td></tr>
                    ))}
                </tbody>
            </table>
            <Metric label={`Lower is better for both scores. ${INNER} of ${SEASON_COUNT} seasons is ${one(INNER_SHARE * SEASON_COUNT)}, and ${SHARE} is ${one(RANGE_SHARE * SEASON_COUNT)}.`}>
                <p>The two ways to sample score almost the same. Both beat a forecast that ignores the temperature. The mean absolute error of the line alone is {two(shown.mae)}: CRPS is that measure for a whole distribution.</p>
            </Metric>
        </View>
    );
};

/** Poisson regression on the cases of the peak month, beside linear regression on the rate. */
export const PoissonFit = () => {
    const population = COUNTS.reduce((total, row) => total + row.population, 0) / COUNTS.length;
    const centre = COUNTS.reduce((total, row) => total + row.temperature, 0) / COUNTS.length;
    const exact = (temperature: number) => (population * Math.exp(POISSON_ALL.a + POISSON_ALL.b * (temperature - centre))) / 1000;
    const rate = (temperature: number) => (population * linePrediction(RATE_ALL.line, temperature)) / 1000;
    const values = COUNTS.map(row => (row.cases / row.population) * population / 1000);
    return (
        <View
            plot={(
                <Plot x={COUNTRY_X} y={[Math.floor(Math.min(...values) / 100) * 100, Math.ceil(Math.max(...values) / 100) * 100]} xLabel={TEMPERATURE_AXIS} yLabel="Cases in the peak month, thousands"
                    label="The cases of the country in the peak month of each season against the January temperature, with Poisson regression and linear regression"
                    marks={[
                        { kind: 'curve', className: 'stat-line', data: curveOf(rate, COUNTRY_X, 2) },
                        { kind: 'curve', className: 'stat-curve', data: curveOf(exact, COUNTRY_X, 80) },
                        { kind: 'points', className: 'stat-week-strong', radius: 7, data: COUNTS.map((row, at) => ({ x: row.temperature, y: values[at] })) },
                    ]} />
            )}
            legend={(
                <>
                    <span><span className="key key-week" /> one season: the cases of the country in its peak month, at the mean population</span>
                    <span><span className="key key-curve" /> Poisson regression</span>
                    <span><span className="key key-line" /> linear regression on the rate</span>
                </>
            )}
        >
            <Metric value={`+${percent(POISSON_SPREAD.perDegree)}`} label="more cases for each degree: Poisson regression works in steps of percent, so the cases can never go below zero" />
            <Metric value={`±${count(POISSON_SPREAD.poissonSd)}`} label="cases: the spread the Poisson distribution gives around its prediction">
                <p>The seasons lie ±{count(Math.round(POISSON_SPREAD.realSd / 1000) * 1000)} from the curve. Training and predicting work as before; the stated uncertainty is the weak point.</p>
            </Metric>
        </View>
    );
};

/** Validating the two count models on unseen seasons, on the scale of the cases and on the scale of their logarithm. */
export const PoissonScores = () => (
    <div className="stat-view">
        <table className="stat-table">
            <thead><tr><th>Model</th><th>R squared on unseen seasons</th><th>Typical miss, cases</th><th>Typical miss on the logarithm</th></tr></thead>
            <tbody>
                {COUNT_MODELS.map(model => (
                    <tr key={model.name}><td><strong>{model.name}</strong></td><td>{signed(model.r2)}</td><td>{count(Math.round(model.rmse / 1000) * 1000)}</td><td>{two(model.logError)}, a factor of {two(1 + model.percent)}</td></tr>
                ))}
            </tbody>
        </table>
        <div className="stat-pair">
            <Metric value={`${POISSON_SPREAD.inside} of ${SEASON_COUNT}`} label={`seasons fall inside the ${SHARE} range of the Poisson distribution`}>
                <p>The errors vary about {count(Math.round(POISSON_SPREAD.dispersion / 1000) * 1000)} times more than Poisson allows. The negative binomial has a parameter for that extra spread.</p>
            </Metric>
            <Metric label="Cases or logarithm?">
                <p>Here the two scales rank the models the same way, because the peaks of one country differ by a factor of two at most. The logarithm matters when small and large numbers are judged together: many districts, or low and high season.</p>
            </Metric>
        </div>
    </div>
);

const unitOf = (covariate: number) => (COVARIATES[covariate].key.startsWith('r') ? 'mm' : '°C');
const TreeNode = ({ tree }: { tree: Tree }): ReactNode => (tree.split ? (
    <div className="stat-tree-node">
        <div className="stat-tree-question">{COVARIATES[tree.split.covariate].label} below {one(tree.split.at)} {unitOf(tree.split.covariate)}?</div>
        <div className="stat-tree-branches">
            <div><span className="stat-tree-answer">yes</span><TreeNode tree={tree.split.below} /></div>
            <div><span className="stat-tree-answer">no</span><TreeNode tree={tree.split.above} /></div>
        </div>
    </div>
) : (
    <div className="stat-tree-leaf"><strong>{one(tree.value)}</strong><span>{tree.size} seasons</span></div>
));

/** The regression tree fitted to all the seasons, as questions and answers. */
export const TreeDiagram = () => {
    const tree = MACHINE_MODELS[1];
    return (
        <div className="split split-wide stat-view">
            <div className="split-main">
                <div className="stat-tree"><TreeNode tree={TREE_ALL} /></div>
                <p className="legend-line"><span>Each box at the bottom is a prediction: the mean peak, in cases per 1,000, of the seasons that end there.</span></p>
            </div>
            <div className="metric-column">
                <Metric value={signed(tree.r2)} label="R squared on the training data. The tree chose its covariates and where to split by itself" />
                <Metric value={signed(tree.cv)} label="R squared on unseen seasons">
                    <p>A tree with a few leaves on {SEASON_COUNT} seasons changes a lot when one season is left out. The line on January temperature scores {signed(MACHINE_MODELS[0].cv)}.</p>
                </Metric>
            </div>
        </div>
    );
};

/** The random forest: which covariates its trees use, and how it scores beside the tree and the line. */
export const ForestView = () => {
    const top = Math.ceil((Math.max(...FOREST_IMPORTANCE.map(item => item.share)) + 0.04) * 10) / 10;
    const most = FOREST_IMPORTANCE.reduce((best, item) => (item.share > best.share ? item : best), FOREST_IMPORTANCE[0]);
    return (
        <View
            plot={(
                <Plot x={[-0.6, FOREST_IMPORTANCE.length - 0.4]} y={[0, top]} height={340} xTicks={FOREST_IMPORTANCE.map((_, index) => index)} xTick={index => FOREST_IMPORTANCE[index]?.short ?? ''} yTick={value => percent(value)}
                    xLabel="The covariate, and how many months up to January it sums up" yLabel="Share of the improvement" label="How much each covariate is used by the trees of the random forest"
                    marks={[
                        { kind: 'bars', className: 'stat-bar', data: FOREST_IMPORTANCE.map((item, index) => ({ x: index, y: item.share, width: 0.7 })) },
                        { kind: 'labels', className: 'stat-bar-label', data: FOREST_IMPORTANCE.map((item, index) => ({ x: index, y: item.share + top * 0.03, text: percent(item.share) })) },
                    ]} />
            )}
            legend={<span><span className="key key-bar" /> the share of the forest's improvement in squared error that comes from splits on that covariate ({FOREST_TREES} trees)</span>}
        >
            <table className="stat-table stat-rounds stat-scores-small">
                <thead><tr><th>Model</th><th>Training</th><th>Unseen</th></tr></thead>
                <tbody>{MACHINE_MODELS.map(model => <tr key={model.name}><td>{model.name}</td><td>{signed(model.r2)}</td><td>{signed(model.cv)}</td></tr>)}</tbody>
            </table>
            <Metric label={`R squared. The forest leans most on ${lowerFirst(most.label)}, and spreads the rest over all eight.`}>
                <p>Averaging many trees is steadier than one tree. With {SEASON_COUNT} seasons it still does not reach the line.</p>
            </Metric>
        </View>
    );
};

const KINDS = [
    { kind: 'Which covariate', candidates: 'A line on each of the 8 covariates', result: NESTED_KINDS.covariate, crps: false },
    { kind: 'Which covariates together', candidates: `All ${CLIMATE_SELECTION.count} ways to use some of the 8`, result: { chosen: `One with ${CLIMATE_SELECTION.best.picked.length} covariates`, onAll: CLIMATE_SELECTION.best.cv, nested: NESTED_R2, different: NESTED_CHOICES.different, mostRounds: 0, most: '' }, crps: false },
    { kind: 'How much the curve may bend', candidates: 'January temperature as a line or a curve of degree 2, 4 or 6', result: NESTED_KINDS.curve, crps: false },
    { kind: 'Regression or machine learning', candidates: 'The line, the regression tree, the random forest', result: NESTED_KINDS.machine, crps: false },
    { kind: 'How to give the uncertainty', candidates: 'Normal errors, errors from training, no covariate', result: NESTED_KINDS.uncertainty, crps: true },
];
export const KIND_STEPS = KINDS.length - 1;

/** Nested cross-validation for each kind of choice made in the session: the score that made the choice, and the score of the choice tested. */
export const NestedKinds = ({ step }: { step: number }) => (
    <div className="stat-view">
        <table className="stat-table stat-kinds">
            <thead><tr><th>The choice</th><th>Candidates</th><th>Chosen on all the seasons</th><th>Its score there</th><th>Nested score</th><th>Different choices over the {SEASON_COUNT} rounds</th></tr></thead>
            <tbody>
                {KINDS.map((row, index) => (
                    <tr key={row.kind} className={index <= step ? undefined : 'reveal-hidden'} aria-hidden={index > step || undefined}>
                        <td><strong>{row.kind}</strong></td>
                        <td>{row.candidates}</td>
                        <td>{row.result.chosen}</td>
                        <td>{row.crps ? `CRPS ${two(row.result.onAll)}` : signed(row.result.onAll)}</td>
                        <td><strong>{row.crps ? `CRPS ${two(row.result.nested)}` : signed(row.result.nested)}</strong></td>
                        <td>{row.result.different}</td>
                    </tr>
                ))}
            </tbody>
        </table>
        <p className="muted">Scores are R squared on unseen seasons (higher is better), and CRPS for the uncertainty (lower is better). In every case the choice inside each round is made by cross-validation on the other {SEASON_COUNT - 1} seasons.</p>
    </div>
);

/**
 * The errors of the line season by season, as the measure counts them: squared for the RMSE, by their size for the
 * MAE. The line across is their mean.
 */
export const ErrorBars = ({ measure }: { measure: 'rmse' | 'mae' }) => {
    const squared = measure === 'rmse';
    const values = COUNTRY_ERRORS.map(value => (squared ? value ** 2 : Math.abs(value)));
    const middle = values.reduce((total, value) => total + value, 0) / values.length;
    const largest = values.indexOf(Math.max(...values));
    const share = values[largest] / values.reduce((total, value) => total + value, 0);
    const first = SEASON_MEANS[0].season;
    const last = SEASON_MEANS[SEASON_MEANS.length - 1].season;
    const step = squared ? 50 : 5;
    return (
        <View
            plot={(
                <Plot x={[first - 0.7, last + 0.7]} y={[0, Math.ceil((Math.max(...values) * 1.05) / step) * step]} xTicks={SEASON_MEANS.filter(row => row.season % 2 === 0).map(row => row.season)} xLabel="Season"
                    yLabel={squared ? 'Squared error' : 'Absolute error, cases per 1,000'} label={`The ${squared ? 'squared' : 'absolute'} error of the line for each season, and their mean`}
                    marks={[
                        { kind: 'bars', className: 'stat-bar-second', data: SEASON_MEANS.map((row, index) => ({ x: row.season, y: values[index], width: 0.7 })) },
                        { kind: 'curve', className: 'stat-line', data: [{ x: first - 0.7, y: middle }, { x: last + 0.7, y: middle }] },
                    ]} />
            )}
            legend={(
                <>
                    <span><span className="key key-bar-second" /> the error of the line for one season, {squared ? 'squared' : 'without its sign'}</span>
                    <span><span className="key key-line" /> the mean: {one(middle)}{squared ? `, and its root is ${one(COUNTRY_RMSE)}` : ''}</span>
                </>
            )}
        >
            <Metric value={one(squared ? COUNTRY_RMSE : COUNTRY_MAE)} label={squared ? 'cases per 1,000: the RMSE, the root of the mean squared error' : 'cases per 1,000: the MAE, the mean absolute error'} />
            <Metric value={percent(share)} label={`of the ${squared ? 'squared' : 'absolute'} error comes from one season, ${SEASON_MEANS[largest].season}`}>
                <p>{squared ? 'An error twice as large counts four times as much, so the RMSE is led by the worst seasons. It is the measure the line was trained on.' : 'An error twice as large counts twice as much. The MAE says how far off a typical season is, and is lower than the RMSE.'}</p>
            </Metric>
        </View>
    );
};

const SHARE_LEVELS = 6;
/**
 * The seasons around the line twice, side by side, coloured by the share each season has of the whole error: of the
 * squared error on the left (what the RMSE counts), of the absolute error on the right (what the MAE counts). Both
 * use the same colour scale.
 */
export const ErrorShares = () => {
    const shares = (values: number[]) => { const total = values.reduce((sum, value) => sum + value, 0); return values.map(value => value / total); };
    const sides = [
        { name: 'Share of the squared error (RMSE)', shares: shares(COUNTRY_ERRORS.map(value => value ** 2)) },
        { name: 'Share of the absolute error (MAE)', shares: shares(COUNTRY_ERRORS.map(Math.abs)) },
    ];
    const top = Math.ceil(Math.max(...sides.flatMap(side => side.shares)) * 20) / 20;
    const level = (share: number) => Math.min(SHARE_LEVELS - 1, Math.floor((share / top) * SHARE_LEVELS));
    const gap = (COUNTRY_Y[1] - COUNTRY_Y[0]) * 0.045;
    return (
        <div className="stat-view">
            <div className="stat-side-by-side">
                {sides.map((side) => {
                    const largest = [...side.shares.keys()].sort((a, b) => side.shares[b] - side.shares[a]).slice(0, 3);
                    return (
                        <figure key={side.name}>
                            <figcaption>{side.name}</figcaption>
                            <Plot x={COUNTRY_X} y={COUNTRY_Y} height={470} xLabel={TEMPERATURE_AXIS} yLabel={PEAK_AXIS} label={`The seasons around the line, coloured by their ${lowerFirst(side.name)}`}
                                marks={[
                                    { kind: 'curve', className: 'stat-line', data: curveOf(lineAt, COUNTRY_X, 2) },
                                    { kind: 'segments', className: 'stat-error', data: SEASON_MEANS.map(row => ({ x: row.temperature, from: lineAt(row.temperature), to: row.peak })) },
                                    ...Array.from({ length: SHARE_LEVELS }, (_, at): Mark => ({ kind: 'points', className: `stat-share stat-share-${at}`, radius: 10, data: seasonPoints.filter((_point, index) => level(side.shares[index]) === at) })),
                                    { kind: 'labels', className: 'stat-point-label-strong', data: largest.map(index => ({ x: seasonPoints[index].x, y: seasonPoints[index].y + (COUNTRY_ERRORS[index] > 0 ? gap : -gap * 1.7), text: `${SEASON_MEANS[index].season}: ${percent(side.shares[index])}` })) },
                                ]} />
                        </figure>
                    );
                })}
            </div>
            <p className="legend-line">
                <span>A season's share of the whole error:</span>
                {Array.from({ length: SHARE_LEVELS }, (_, at) => <span key={at}><span className={`key key-share stat-share-${at}`} /> {at === SHARE_LEVELS - 1 ? `${percent((top * at) / SHARE_LEVELS)} or more` : `${percent((top * at) / SHARE_LEVELS)} to ${percent((top * (at + 1)) / SHARE_LEVELS)}`}</span>)}
                <span><span className="key key-line" /> the line</span>
            </p>
            <p className="muted">The three seasons with the largest share are named in each plot. Malawi, the mean over the districts, {SEASON_COUNT} seasons. Cases: Elling et al. (2025). Temperature: ERA5-Land.</p>
        </div>
    );
};

/**
 * R squared as a comparison of two models on the same seasons: the flat line at the mean peak on the left, the
 * fitted line on the right, each with its errors and its RMSE, and the formula that turns the two into R squared.
 */
export const RSquaredPlots = () => {
    const flat = Math.sqrt(SEASON_MEANS.reduce((sum, row) => sum + (row.peak - COUNTRY_MEAN_PEAK) ** 2, 0) / SEASON_MEANS.length);
    const sides = [
        { name: 'Guessing the mean for every season', at: () => COUNTRY_MEAN_PEAK, rmse: flat },
        { name: 'The fitted line', at: lineAt, rmse: COUNTRY_RMSE },
    ];
    return (
        <div className="stat-view">
            <div className="stat-side-by-side">
                {sides.map(side => (
                    <figure key={side.name}>
                        <figcaption>{side.name}: RMSE {one(side.rmse)}</figcaption>
                        <Plot x={COUNTRY_X} y={COUNTRY_Y} height={400} xLabel={TEMPERATURE_AXIS} yLabel={PEAK_AXIS} label={`The seasons with ${lowerFirst(side.name)} and the error of each season`}
                            marks={[
                                { kind: 'segments', className: 'stat-error-strong', data: SEASON_MEANS.map(row => ({ x: row.temperature, from: side.at(row.temperature), to: row.peak })) },
                                { kind: 'curve', className: 'stat-line', data: curveOf(side.at, COUNTRY_X, 2) },
                                { kind: 'points', className: 'stat-week-strong', radius: 8, data: seasonPoints },
                            ]} />
                    </figure>
                ))}
            </div>
            <p className="stat-formula">
                R squared = 1 − (<strong>{one(COUNTRY_RMSE)}</strong> / <strong>{one(flat)}</strong>)² = 1 − {two((COUNTRY_RMSE / flat) ** 2)} = <strong>{two(COUNTRY_R2)}</strong>
            </p>
            <p className="legend-line">
                <span><span className="key key-week" /> one season</span>
                <span><span className="key key-error" /> its error</span>
                <span>The line's typical error is {percent(COUNTRY_RMSE / flat)} of the mean's. Squared, {percent((COUNTRY_RMSE / flat) ** 2)} of the squared error is left, so the line takes away {percent(COUNTRY_R2)}: 1 is perfect, 0 is no better than the mean, below 0 is worse.</span>
            </p>
        </div>
    );
};
