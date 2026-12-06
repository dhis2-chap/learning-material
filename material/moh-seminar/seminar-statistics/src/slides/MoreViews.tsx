import type { ReactNode } from 'react';
import { i18n, N_, rich } from '@learning-material/deck';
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
                <Plot x={COUNTRY_X} y={COUNTRY_Y} xLabel={i18n.t(TEMPERATURE_AXIS)} yLabel={i18n.t(PEAK_AXIS)} label={i18n.t('The seasons with the line and the curve of degree {{degree}}, and what each predicts at {{temperature}} degrees', { degree: curve.degree, temperature: at })}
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
                    <span><span className="key key-week" /> {i18n.t('one season')}</span>
                    <span><span className="key key-line" /> {i18n.t('the line')}</span>
                    <span><span className="key key-curve" /> {i18n.t('the curve of degree {{degree}}', { degree: curve.degree })}</span>
                    <span><span className="key key-marker" /> {i18n.t('a new season at {{temperature}} °C', { temperature: at })}</span>
                </>
            )}
        >
            <Metric value={one(curve.at(at))} label={i18n.t('cases per 1,000: the prediction of the curve at {{temperature}} °C', { temperature: at })} />
            <Metric value={one(lineAt(at))} label={i18n.t('what the line predicts for the same season')}>
                <p>{i18n.t('Predicting works as before: put the new temperature in, read the value off. Only the shape has changed.')}</p>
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
                <Plot x={[-reach, reach]} y={[0, top]} xLabel={i18n.t('Error of the line, cases per 1,000')} yLabel={i18n.t('How common')} yTick={() => ''} label={i18n.t('The errors of the line for the 17 seasons, and the normal distribution with the same spread')}
                    marks={[
                        { kind: 'curve', className: 'stat-curve', data: curveOf(value => normalDensity(value, ALL_FIT.sd), [-reach, reach], 160) },
                        { kind: 'points', className: 'stat-validation', radius: 7, data: ALL_FIT.residuals.map(value => ({ x: value, y: top * 0.04 })) },
                    ]} />
            )}
            legend={(
                <>
                    <span><span className="key key-validation" /> {i18n.t('the error of one season: the real peak minus the line')}</span>
                    <span><span className="key key-curve" /> {i18n.t('the normal distribution with the same spread')}</span>
                </>
            )}
        >
            <Metric value={`±${one(ALL_FIT.sd)}`} label={i18n.t('cases per 1,000: the spread of the errors. Way 1 keeps this one number and assumes a normal distribution')} />
            <Metric value={SEASON_COUNT} label={i18n.t('errors, kept as they are. Way 2 assumes no shape and draws from these')}>
                <p>{i18n.t('Both train the same line first. What is added is a description of how far off the line usually is.')}</p>
            </Metric>
        </View>
    );
};

/** Predicting with uncertainty: samples for a new season from both ways, with the range for 80% of them. */
export const SamplePredict = () => {
    const [left, right] = [SAMPLE_AT - 0.06, SAMPLE_AT + 0.06];
    const span = (range: [number, number]) => i18n.t('{{from}} to {{to}}', { from: one(range[0]), to: one(range[1]) });
    return (
        <View
            plot={(
                <Plot x={COUNTRY_X} y={COUNTRY_Y} xLabel={i18n.t(TEMPERATURE_AXIS)} yLabel={i18n.t(PEAK_AXIS)} label={i18n.t('The line, and samples of the peak for a new season at {{temperature}} degrees from both ways to sample', { temperature: SAMPLE_AT })}
                    marks={[
                        { kind: 'curve', className: 'stat-line', data: curveOf(lineAt, COUNTRY_X, 2) },
                        { kind: 'points', className: 'stat-week', radius: 6, data: seasonPoints },
                        { kind: 'points', className: 'stat-sample-normal', radius: 4.5, data: SAMPLES.normal.map(value => ({ x: left, y: value })) },
                        { kind: 'points', className: 'stat-sample-drawn', radius: 4.5, data: SAMPLES.residuals.map(value => ({ x: right, y: value })) },
                    ]} />
            )}
            legend={(
                <>
                    <span><span className="key key-line" /> {i18n.t('the line')}</span>
                    <span><span className="key key-sample-normal" /> {i18n.t('{{samples}} samples with normal errors', { samples: SAMPLES.normal.length })}</span>
                    <span><span className="key key-sample-drawn" /> {i18n.t('{{samples}} samples with errors drawn from the training seasons', { samples: SAMPLES.residuals.length })}</span>
                </>
            )}
        >
            <Metric value={one(SAMPLES.middle)} label={i18n.t('cases per 1,000: the value on the line for a new season at {{temperature}} °C. Each sample is this value plus one error', { temperature: SAMPLE_AT })} />
            <Metric value={span(SAMPLES.normalRange)} label={i18n.t('the range for {{share}} of the outcomes, with normal errors', { share: SHARE })}>
                <p>{i18n.t('With errors drawn from the training seasons: {{range}}.', { range: span(SAMPLES.residualRange) })}</p>
            </Metric>
        </View>
    );
};

const METHOD_SHORT: Record<string, string> = { normal: N_('Normal errors'), residuals: N_('Errors from training'), history: N_('No covariate') };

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
                <Plot x={[first - 0.7, last + 0.7]} y={range} height={360} xTicks={shown.rounds.filter(round => round.season % 2 === 0).map(round => round.season)} xLabel={i18n.t('Season')} yLabel={i18n.t(PEAK_AXIS)}
                    label={i18n.t('For each season, the ranges for {{share}} and {{inner}} of the outcomes from the line fitted without that season, and the real peak', { share: SHARE, inner: INNER })}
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
                    <span><span className="key key-range-bar" /> {rich(i18n.t('the {{share}} range and <inner/> the {{inner}} range for a season, from the line fitted without it (normal errors)', { share: SHARE, inner: INNER }), { inner: <span className="key key-range-bar-inner" /> })}</span>
                    <span><span className="key key-validation" /> {i18n.t('the real peak, in the {{inner}} range', { inner: INNER })}</span>
                    <span><span className="key key-week" /> {i18n.t('only in the {{share}} range', { share: SHARE })}</span>
                    <span><span className="key key-test" /> {i18n.t('outside both')}</span>
                </>
            )}
        >
            <table className="stat-table stat-rounds stat-scores-small">
                <thead><tr><th>{i18n.t('Forecast')}</th><th>{'CRPS'}</th><th>{i18n.t('Winkler')}</th><th>{i18n.t('In {{share}}', { share: INNER })}</th><th>{i18n.t('In {{share}}', { share: SHARE })}</th></tr></thead>
                <tbody>
                    {UNCERTAINTY.map(method => (
                        <tr key={method.key}><td>{i18n.t(METHOD_SHORT[method.key])}</td><td>{two(method.crps)}</td><td>{one(method.winkler)}</td><td>{i18n.t('{{inside}} of {{seasons}}', { inside: method.insideInner, seasons: SEASON_COUNT })}</td><td>{i18n.t('{{inside}} of {{seasons}}', { inside: method.inside, seasons: SEASON_COUNT })}</td></tr>
                    ))}
                </tbody>
            </table>
            <Metric label={i18n.t('Lower is better for both scores. {{inner}} of {{seasons}} seasons is {{innerSeasons}}, and {{share}} is {{shareSeasons}}.', { inner: INNER, seasons: SEASON_COUNT, innerSeasons: one(INNER_SHARE * SEASON_COUNT), share: SHARE, shareSeasons: one(RANGE_SHARE * SEASON_COUNT) })}>
                <p>{i18n.t('The two ways to sample score almost the same. Both beat a forecast that ignores the temperature. The mean absolute error of the line alone is {{mae}}: CRPS is that measure for a whole distribution.', { mae: two(shown.mae) })}</p>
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
                <Plot x={COUNTRY_X} y={[Math.floor(Math.min(...values) / 100) * 100, Math.ceil(Math.max(...values) / 100) * 100]} xLabel={i18n.t(TEMPERATURE_AXIS)} yLabel={i18n.t('Cases in the peak month, thousands')}
                    label={i18n.t('The cases of the country in the peak month of each season against the January temperature, with Poisson regression and linear regression')}
                    marks={[
                        { kind: 'curve', className: 'stat-line', data: curveOf(rate, COUNTRY_X, 2) },
                        { kind: 'curve', className: 'stat-curve', data: curveOf(exact, COUNTRY_X, 80) },
                        { kind: 'points', className: 'stat-week-strong', radius: 7, data: COUNTS.map((row, at) => ({ x: row.temperature, y: values[at] })) },
                    ]} />
            )}
            legend={(
                <>
                    <span><span className="key key-week" /> {i18n.t('one season: the cases of the country in its peak month, at the mean population')}</span>
                    <span><span className="key key-curve" /> {i18n.t('Poisson regression')}</span>
                    <span><span className="key key-line" /> {i18n.t('linear regression on the rate')}</span>
                </>
            )}
        >
            <Metric value={`+${percent(POISSON_SPREAD.perDegree)}`} label={i18n.t('more cases for each degree: Poisson regression works in steps of percent, so the cases can never go below zero')} />
            <Metric value={`±${count(POISSON_SPREAD.poissonSd)}`} label={i18n.t('cases: the spread the Poisson distribution gives around its prediction')}>
                <p>{i18n.t('The seasons lie ±{{spread}} from the curve. Training and predicting work as before; the stated uncertainty is the weak point.', { spread: count(Math.round(POISSON_SPREAD.realSd / 1000) * 1000) })}</p>
            </Metric>
        </View>
    );
};

/** Validating the two count models on unseen seasons, on the scale of the cases and on the scale of their logarithm. */
export const PoissonScores = () => (
    <div className="stat-view">
        <table className="stat-table">
            <thead><tr><th>{i18n.t('Model')}</th><th>{i18n.t('R squared on unseen seasons')}</th><th>{i18n.t('Typical miss, cases')}</th><th>{i18n.t('Typical miss on the logarithm')}</th></tr></thead>
            <tbody>
                {COUNT_MODELS.map(model => (
                    <tr key={model.name}><td><strong>{i18n.t(model.name)}</strong></td><td>{signed(model.r2)}</td><td>{count(Math.round(model.rmse / 1000) * 1000)}</td><td>{i18n.t('{{error}}, a factor of {{factor}}', { error: two(model.logError), factor: two(1 + model.percent) })}</td></tr>
                ))}
            </tbody>
        </table>
        <div className="stat-pair">
            <Metric value={i18n.t('{{inside}} of {{seasons}}', { inside: POISSON_SPREAD.inside, seasons: SEASON_COUNT })} label={i18n.t('seasons fall inside the {{share}} range of the Poisson distribution', { share: SHARE })}>
                <p>{i18n.t('The errors vary about {{times}} times more than Poisson allows. The negative binomial has a parameter for that extra spread.', { times: count(Math.round(POISSON_SPREAD.dispersion / 1000) * 1000) })}</p>
            </Metric>
            <Metric label={i18n.t('Cases or logarithm?')}>
                <p>{i18n.t('Here the two scales rank the models the same way, because the peaks of one country differ by a factor of two at most. The logarithm matters when small and large numbers are judged together: many districts, or low and high season.')}</p>
            </Metric>
        </div>
    </div>
);

const unitOf = (covariate: number) => (COVARIATES[covariate].key.startsWith('r') ? 'mm' : '°C');
const TreeNode = ({ tree }: { tree: Tree }): ReactNode => (tree.split ? (
    <div className="stat-tree-node">
        <div className="stat-tree-question">{i18n.t('{{covariate}} below {{value}} {{unit}}?', { covariate: i18n.t(COVARIATES[tree.split.covariate].label), value: one(tree.split.at), unit: unitOf(tree.split.covariate) })}</div>
        <div className="stat-tree-branches">
            <div><span className="stat-tree-answer">{i18n.t('yes')}</span><TreeNode tree={tree.split.below} /></div>
            <div><span className="stat-tree-answer">{i18n.t('no')}</span><TreeNode tree={tree.split.above} /></div>
        </div>
    </div>
) : (
    <div className="stat-tree-leaf"><strong>{one(tree.value)}</strong><span>{i18n.t('{{seasons}} seasons', { seasons: tree.size })}</span></div>
));

/** The regression tree fitted to all the seasons, as questions and answers. */
export const TreeDiagram = () => {
    const tree = MACHINE_MODELS[1];
    return (
        <div className="split split-wide stat-view">
            <div className="split-main">
                <div className="stat-tree"><TreeNode tree={TREE_ALL} /></div>
                <p className="legend-line"><span>{i18n.t('Each box at the bottom is a prediction: the mean peak, in cases per 1,000, of the seasons that end there.')}</span></p>
            </div>
            <div className="metric-column">
                <Metric value={signed(tree.r2)} label={i18n.t('R squared on the training data. The tree chose its covariates and where to split by itself')} />
                <Metric value={signed(tree.cv)} label={i18n.t('R squared on unseen seasons')}>
                    <p>{i18n.t('A tree with a few leaves on {{seasons}} seasons changes a lot when one season is left out. The line on January temperature scores {{score}}.', { seasons: SEASON_COUNT, score: signed(MACHINE_MODELS[0].cv) })}</p>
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
                <Plot x={[-0.6, FOREST_IMPORTANCE.length - 0.4]} y={[0, top]} height={340} xTicks={FOREST_IMPORTANCE.map((_, index) => index)} xTick={index => (FOREST_IMPORTANCE[index] ? i18n.t(FOREST_IMPORTANCE[index].short) : '')} yTick={value => percent(value)}
                    xLabel={i18n.t('The covariate, and how many months up to January it sums up')} yLabel={i18n.t('Share of the improvement')} label={i18n.t('How much each covariate is used by the trees of the random forest')}
                    marks={[
                        { kind: 'bars', className: 'stat-bar', data: FOREST_IMPORTANCE.map((item, index) => ({ x: index, y: item.share, width: 0.7 })) },
                        { kind: 'labels', className: 'stat-bar-label', data: FOREST_IMPORTANCE.map((item, index) => ({ x: index, y: item.share + top * 0.03, text: percent(item.share) })) },
                    ]} />
            )}
            legend={<span><span className="key key-bar" /> {i18n.t('the share of the forest\'s improvement in squared error that comes from splits on that covariate ({{trees}} trees)', { trees: FOREST_TREES })}</span>}
        >
            <table className="stat-table stat-rounds stat-scores-small">
                <thead><tr><th>{i18n.t('Model')}</th><th>{i18n.t('Training')}</th><th>{i18n.t('Unseen')}</th></tr></thead>
                <tbody>{MACHINE_MODELS.map(model => <tr key={model.name}><td>{i18n.t(model.name)}</td><td>{signed(model.r2)}</td><td>{signed(model.cv)}</td></tr>)}</tbody>
            </table>
            <Metric label={i18n.t('R squared. The forest leans most on {{covariate}}, and spreads the rest over all eight.', { covariate: lowerFirst(i18n.t(most.label)) })}>
                <p>{i18n.t('Averaging many trees is steadier than one tree. With {{seasons}} seasons it still does not reach the line.', { seasons: SEASON_COUNT })}</p>
            </Metric>
        </View>
    );
};

// The text is English, marked with N_; the values in it ({{models}}, {{covariates}}) are given where it is shown.
const KINDS = [
    { kind: N_('Which covariate'), candidates: N_('A line on each of the 8 covariates'), result: NESTED_KINDS.covariate, crps: false },
    { kind: N_('Which covariates together'), candidates: N_('All {{models}} ways to use some of the 8'), result: { chosen: N_('One with {{covariates}} covariates'), onAll: CLIMATE_SELECTION.best.cv, nested: NESTED_R2, different: NESTED_CHOICES.different, mostRounds: 0, most: '' }, crps: false },
    { kind: N_('How much the curve may bend'), candidates: N_('January temperature as a line or a curve of degree 2, 4 or 6'), result: NESTED_KINDS.curve, crps: false },
    { kind: N_('Regression or machine learning'), candidates: N_('The line, the regression tree, the random forest'), result: NESTED_KINDS.machine, crps: false },
    { kind: N_('How to give the uncertainty'), candidates: N_('Normal errors, errors from training, no covariate'), result: NESTED_KINDS.uncertainty, crps: true },
];
const KIND_VALUES = { models: CLIMATE_SELECTION.count, covariates: CLIMATE_SELECTION.best.picked.length };
export const KIND_STEPS = KINDS.length - 1;

/** Nested cross-validation for each kind of choice made in the session: the score that made the choice, and the score of the choice tested. */
export const NestedKinds = ({ step }: { step: number }) => (
    <div className="stat-view">
        <table className="stat-table stat-kinds">
            <thead><tr><th>{i18n.t('The choice')}</th><th>{i18n.t('Candidates')}</th><th>{i18n.t('Chosen on all the seasons')}</th><th>{i18n.t('Its score there')}</th><th>{i18n.t('Nested score')}</th><th>{i18n.t('Different choices over the {{rounds}} rounds', { rounds: SEASON_COUNT })}</th></tr></thead>
            <tbody>
                {KINDS.map((row, index) => (
                    <tr key={row.kind} className={index <= step ? undefined : 'reveal-hidden'} aria-hidden={index > step || undefined}>
                        <td><strong>{i18n.t(row.kind)}</strong></td>
                        <td>{i18n.t(row.candidates, KIND_VALUES)}</td>
                        <td>{i18n.t(row.result.chosen, KIND_VALUES)}</td>
                        <td>{row.crps ? `CRPS ${two(row.result.onAll)}` : signed(row.result.onAll)}</td>
                        <td><strong>{row.crps ? `CRPS ${two(row.result.nested)}` : signed(row.result.nested)}</strong></td>
                        <td>{row.result.different}</td>
                    </tr>
                ))}
            </tbody>
        </table>
        <p className="muted">{i18n.t('Scores are R squared on unseen seasons (higher is better), and CRPS for the uncertainty (lower is better). In every case the choice inside each round is made by cross-validation on the other {{seasons}} seasons.', { seasons: SEASON_COUNT - 1 })}</p>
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
                <Plot x={[first - 0.7, last + 0.7]} y={[0, Math.ceil((Math.max(...values) * 1.05) / step) * step]} xTicks={SEASON_MEANS.filter(row => row.season % 2 === 0).map(row => row.season)} xLabel={i18n.t('Season')}
                    yLabel={squared ? i18n.t('Squared error') : i18n.t('Absolute error, cases per 1,000')} label={squared ? i18n.t('The squared error of the line for each season, and their mean') : i18n.t('The absolute error of the line for each season, and their mean')}
                    marks={[
                        { kind: 'bars', className: 'stat-bar-second', data: SEASON_MEANS.map((row, index) => ({ x: row.season, y: values[index], width: 0.7 })) },
                        { kind: 'curve', className: 'stat-line', data: [{ x: first - 0.7, y: middle }, { x: last + 0.7, y: middle }] },
                    ]} />
            )}
            legend={(
                <>
                    <span><span className="key key-bar-second" /> {squared ? i18n.t('the error of the line for one season, squared') : i18n.t('the error of the line for one season, without its sign')}</span>
                    <span><span className="key key-line" /> {squared ? i18n.t('the mean: {{mean}}, and its root is {{root}}', { mean: one(middle), root: one(COUNTRY_RMSE) }) : i18n.t('the mean: {{mean}}', { mean: one(middle) })}</span>
                </>
            )}
        >
            <Metric value={one(squared ? COUNTRY_RMSE : COUNTRY_MAE)} label={squared ? i18n.t('cases per 1,000: the RMSE, the root of the mean squared error') : i18n.t('cases per 1,000: the MAE, the mean absolute error')} />
            <Metric value={percent(share)} label={squared ? i18n.t('of the squared error comes from one season, {{season}}', { season: SEASON_MEANS[largest].season }) : i18n.t('of the absolute error comes from one season, {{season}}', { season: SEASON_MEANS[largest].season })}>
                <p>{squared ? i18n.t('An error twice as large counts four times as much, so the RMSE is led by the worst seasons. It is the measure the line was trained on.') : i18n.t('An error twice as large counts twice as much. The MAE says how far off a typical season is, and is lower than the RMSE.')}</p>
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
        { name: i18n.t('Share of the squared error (RMSE)'), shares: shares(COUNTRY_ERRORS.map(value => value ** 2)) },
        { name: i18n.t('Share of the absolute error (MAE)'), shares: shares(COUNTRY_ERRORS.map(Math.abs)) },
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
                            <Plot x={COUNTRY_X} y={COUNTRY_Y} height={470} xLabel={i18n.t(TEMPERATURE_AXIS)} yLabel={i18n.t(PEAK_AXIS)} label={i18n.t('The seasons around the line, coloured by their {{share}}', { share: lowerFirst(side.name) })}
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
                <span>{i18n.t('A season\'s share of the whole error:')}</span>
                {Array.from({ length: SHARE_LEVELS }, (_, at) => <span key={at}><span className={`key key-share stat-share-${at}`} /> {at === SHARE_LEVELS - 1 ? i18n.t('{{value}} or more', { value: percent((top * at) / SHARE_LEVELS) }) : i18n.t('{{from}} to {{to}}', { from: percent((top * at) / SHARE_LEVELS), to: percent((top * (at + 1)) / SHARE_LEVELS) })}</span>)}
                <span><span className="key key-line" /> {i18n.t('the line')}</span>
            </p>
            <p className="muted">{i18n.t('The three seasons with the largest share are named in each plot. Malawi, the mean over the districts, {{seasons}} seasons. Cases: Elling et al. (2025). Temperature: ERA5-Land.', { seasons: SEASON_COUNT })}</p>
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
        { name: i18n.t('Guessing the mean for every season'), at: () => COUNTRY_MEAN_PEAK, rmse: flat },
        { name: i18n.t('The fitted line'), at: lineAt, rmse: COUNTRY_RMSE },
    ];
    return (
        <div className="stat-view">
            <div className="stat-side-by-side">
                {sides.map(side => (
                    <figure key={side.name}>
                        <figcaption>{i18n.t('{{model}}: RMSE {{rmse}}', { model: side.name, rmse: one(side.rmse) })}</figcaption>
                        <Plot x={COUNTRY_X} y={COUNTRY_Y} height={400} xLabel={i18n.t(TEMPERATURE_AXIS)} yLabel={i18n.t(PEAK_AXIS)} label={i18n.t('The seasons with {{model}} and the error of each season', { model: lowerFirst(side.name) })}
                            marks={[
                                { kind: 'segments', className: 'stat-error-strong', data: SEASON_MEANS.map(row => ({ x: row.temperature, from: side.at(row.temperature), to: row.peak })) },
                                { kind: 'curve', className: 'stat-line', data: curveOf(side.at, COUNTRY_X, 2) },
                                { kind: 'points', className: 'stat-week-strong', radius: 8, data: seasonPoints },
                            ]} />
                    </figure>
                ))}
            </div>
            <p className="stat-formula">
                {rich(i18n.t('R squared = 1 − (<strong>{{rmse}}</strong> / <strong>{{flat}}</strong>)² = 1 − {{ratio}} = <strong>{{r2}}</strong>', { rmse: one(COUNTRY_RMSE), flat: one(flat), ratio: two((COUNTRY_RMSE / flat) ** 2), r2: two(COUNTRY_R2) }))}
            </p>
            <p className="legend-line">
                <span><span className="key key-week" /> {i18n.t('one season')}</span>
                <span><span className="key key-error" /> {i18n.t('its error')}</span>
                <span>{i18n.t('The line\'s typical error is {{typical}} of the mean\'s. Squared, {{left}} of the squared error is left, so the line takes away {{r2}}: 1 is perfect, 0 is no better than the mean, below 0 is worse.', { typical: percent(COUNTRY_RMSE / flat), left: percent((COUNTRY_RMSE / flat) ** 2), r2: percent(COUNTRY_R2) })}</span>
            </p>
        </div>
    );
};
