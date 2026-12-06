import { useState, type ReactNode } from 'react';
import { i18n, N_, rich } from '@learning-material/deck';
import {
    CASES_MEAN_SPREAD_CORRELATION, CLIMATE_SELECTION, count, COUNTRY_FITTED, COUNTRY_LINE, COUNTRY_MAE, COUNTRY_R2, COUNTRY_RMSE, CURVES, CV_ROUNDS, DISTRICTS, EXAMPLE,
    SELECTION_R2, SELECTION_ROUNDS, SINGLE_BEST, SINGLE_CHOSEN_ON_ALL, SINGLE_FITS, SINGLE_NESTED_R2, SINGLE_NESTED_ROUNDS,
    LARGEST_ERROR, MONTH_CASES, monthName, one, PEAK_MONTHS, percent, RANGES, ROUND_DEGREE, ROWS, SEASON_COUNT, SEASON_LEFT_OUT, SEASON_MEANS, SEASONS, signed,
    NESTED_CHOICES, NESTED_R2, NESTED_ROUNDS, SINGLE, thousands, two,
} from '../data';
import { linePrediction, type Scores } from '../regression';
import { curveOf, Plot, type Mark } from './Plot';

// The pictures of this deck, all on the data saved with it: the whole country, one point for each malaria season,
// with the mean peak incidence of the districts and the weather before it. Each view is a plot with the numbers it
// shows beside it.

const COVARIATE_LABELS = SINGLE.map(item => item.label);
export const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
/** Axis labels, English, marked with N_: show them with `i18n.t(value)`. */
export const TEMPERATURE_AXIS = N_('Mean temperature in January, °C');
export const PEAK_AXIS = N_('Peak incidence, cases per 1,000');

/** Where the data of the plots comes from. */
const sourceNote = () => i18n.t('Malawi, the mean over {{districts}} districts, seasons {{first}} to {{last}} without {{leftOut}}. Cases: Elling et al. (2025). Rainfall: CHIRPS v3. Temperature: ERA5-Land.', { districts: DISTRICTS.length, first: SEASONS.first, last: SEASONS.last, leftOut: SEASON_LEFT_OUT });

export const View = ({ plot, legend, children }: { plot: ReactNode; legend: ReactNode; children: ReactNode }) => (
    <div className="split split-wide stat-view">
        <div className="split-main">
            {plot}
            <p className="legend-line">{legend}</p>
        </div>
        <div className="metric-column">
            {children}
            <p className="muted">{sourceNote()}</p>
        </div>
    </div>
);

const Metric = ({ value, label, children }: { value?: ReactNode; label: ReactNode; children?: ReactNode }) => (
    <div className="metric">
        {value !== undefined && <span className="metric-value">{value}</span>}
        <span className="metric-label">{label}</span>
        {children}
    </div>
);

const lineKey = () => <span><span className="key key-line" /> {i18n.t('linear regression')}</span>;

/** Monthly incidence in one district over five seasons, with the peak of each season marked. */
export const SeasonPeaks = () => {
    const months = EXAMPLE.months.map((row, index) => ({ index, year: Number(row.period.slice(0, 4)), month: Number(row.period.slice(5)), incidence: row.incidence }));
    const years = [...new Set(months.map(row => row.year))];
    const peaks = years.flatMap((year) => {
        const window = months.filter(row => row.year === year && row.month >= 2 && row.month <= 6);
        return window.length === 5 ? [window.reduce((best, row) => (row.incidence > best.incidence ? row : best), window[0])] : [];
    });
    const most = PEAK_MONTHS.reduce((best, row) => (row.count > best.count ? row : best), PEAK_MONTHS[0]);
    const januaries = months.filter(row => row.month === 1);
    return (
        <View
            plot={(
                <Plot x={[0, months.length - 1]} y={[0, Math.ceil((Math.max(...months.map(row => row.incidence)) + 1) / 20) * 20]} xTicks={januaries.map(row => row.index)}
                    height={340} xTick={index => String(months[index]?.year ?? '')} xLabel={i18n.t('Year (the mark is January)')} yLabel={i18n.t('Cases per 1,000')}
                    label={i18n.t('Monthly malaria incidence in {{district}} district, with the peak of each season marked', { district: EXAMPLE.district })}
                    marks={[
                        { kind: 'curve', className: 'stat-cases-line', data: months.map(row => ({ x: row.index, y: row.incidence })) },
                        { kind: 'points', className: 'stat-chosen', radius: 9, data: peaks.map(row => ({ x: row.index, y: row.incidence })) },
                    ]} />
            )}
            legend={<><span><span className="key key-week" /> {i18n.t('monthly incidence in {{district}} district', { district: EXAMPLE.district })}</span><span><span className="key key-bar" /> {i18n.t('the peak of the season')}</span></>}
        >
            <Metric value={SEASON_COUNT} label={i18n.t('seasons, each with one number: the mean of the peaks of the {{districts}} districts', { districts: DISTRICTS.length })} />
            <Metric label={i18n.t('The peak is the highest monthly incidence from February to June')}>
                <p>{i18n.t('Most often it falls in {{month}}: {{peaks}} of {{all}} times. Incidence is the cases of the month for each 1,000 people.', { month: i18n.t(monthName(most.month)), peaks: most.count, all: ROWS.length })}</p>
            </Metric>
        </View>
    );
};

export const COUNTRY_X: [number, number] = [Math.floor(Math.min(...SEASON_MEANS.map(row => row.temperature)) * 2) / 2, Math.ceil(Math.max(...SEASON_MEANS.map(row => row.temperature)) * 2) / 2];
export const COUNTRY_Y: [number, number] = [Math.floor(Math.min(...SEASON_MEANS.map(row => row.peak)) / 10) * 10, Math.ceil((Math.max(...SEASON_MEANS.map(row => row.peak)) + 2) / 10) * 10];
/** The classes of the shaded ranges, widest first, in the blues Chap uses for the 80% and 50% ranges of a forecast. */
const RANGE_STYLES = ['stat-range', 'stat-range-inner'];
const countryAt = (temperature: number) => linePrediction(COUNTRY_LINE, temperature);
const seasonKey = () => <span><span className="key key-week" /> {i18n.t('one season, the mean over the districts')}</span>;

/**
 * The whole country, one point for each season: the mean peak incidence against the mean January temperature.
 * `show` picks what the slide is about: the fitted line, its errors, or a prediction read off it.
 */
export const CountryLine = ({ show }: { show: 'points' | 'line' | 'errors' | 'predict' | 'range' }) => {
    const [temperature, setTemperature] = useState(23);
    const marks: Mark[] = [
        ...(show === 'errors' ? [{ kind: 'segments', className: 'stat-error-strong', data: SEASON_MEANS.map((row, index) => ({ x: row.temperature, from: COUNTRY_FITTED[index], to: row.peak })) } as Mark] : []),
        ...(show === 'range'
            ? RANGES.map((range, index) => ({ kind: 'band', className: RANGE_STYLES[index], data: COUNTRY_X.map(value => ({ x: value, low: countryAt(value) - range.width, high: countryAt(value) + range.width })) } as Mark))
            : []),
        ...(show === 'points' ? [] : [{ kind: 'curve', data: curveOf(countryAt, COUNTRY_X, 2), className: 'stat-line' } as Mark]),
        { kind: 'points', data: SEASON_MEANS.map(row => ({ x: row.temperature, y: row.peak })), className: 'stat-week-strong', radius: 7 },
        { kind: 'labels', className: 'stat-point-label', data: SEASON_MEANS.map(row => ({ x: row.temperature, y: row.peak + (COUNTRY_Y[1] - COUNTRY_Y[0]) * 0.035, text: String(row.season) })) },
        ...(show === 'predict'
            ? [{ kind: 'marker', x: temperature, className: 'stat-marker' } as Mark, { kind: 'points', className: 'stat-chosen', radius: 10, data: [{ x: temperature, y: countryAt(temperature) }] } as Mark]
            : []),
    ];
    return (
        <View
            plot={<Plot x={COUNTRY_X} y={COUNTRY_Y} marks={marks} xLabel={i18n.t(TEMPERATURE_AXIS)} yLabel={i18n.t(PEAK_AXIS)} label={i18n.t('The mean peak incidence of each season against the mean temperature in January, for the whole country')} />}
            legend={(
                <>
                    {seasonKey()}{show !== 'points' && lineKey()}
                    {show === 'range' && RANGES.map((range, index) => <span key={range.share}><span className={`key key-${RANGE_STYLES[index].slice(5)}`} /> {i18n.t('the range said to hold {{share}} of the seasons', { share: percent(range.share) })}</span>)}
                    {show === 'errors' && <span><span className="key key-error" /> {i18n.t('the error for one season')}</span>}
                    {show === 'predict' && <span><span className="key key-bar" /> {i18n.t('the prediction')}</span>}
                </>
            )}
        >
            {show === 'points' && (
                <>
                    <Metric value={i18n.t('{{from}} to {{to}}', { from: Math.round(Math.min(...SEASON_MEANS.map(row => row.peak))), to: Math.round(Math.max(...SEASON_MEANS.map(row => row.peak))) })} label={i18n.t('cases per 1,000 people in the peak month, over the seasons')} />
                    <Metric label={i18n.t('Eight covariates for each season')}>
                        <p>{i18n.t('Rainfall and mean temperature over the 1, 3, 6 and 12 months that end in January, just before the peak. The plot shows one of them.')}</p>
                    </Metric>
                </>
            )}
            {show === 'range' && (
                <>
                    {RANGES.map(range => (
                        <Metric key={range.share} value={`±${one(range.width)}`} label={i18n.t('cases per 1,000: the range said to hold {{share}} of the seasons, the same width everywhere', { share: percent(range.share) })}>
                            <p>{i18n.t('{{inside}} of {{seasons}} seasons fall inside it: {{share}}.', { inside: range.inside, seasons: SEASON_COUNT, share: percent(range.inside / SEASON_COUNT) })}</p>
                        </Metric>
                    ))}
                </>
            )}
            {show === 'line' && (
                <>
                    <Metric value={`+${one(COUNTRY_LINE.slope)}`} label={i18n.t('cases per 1,000 for each degree warmer: the slope of the line in this teaching example')} />
                    <Metric label={i18n.t('Training means finding this line')}>
                        <p>{i18n.t('Of all straight lines, it is the one that lies closest to the {{points}} points.', { points: SEASON_MEANS.length })}</p>
                    </Metric>
                </>
            )}
            {show === 'errors' && (
                <>
                    <Metric value={one(COUNTRY_RMSE)} label={i18n.t('cases per 1,000: the RMSE, the root of the mean squared error')} />
                    <Metric value={percent(LARGEST_ERROR.share)} label={i18n.t('of the squared error comes from one season, {{season}}', { season: LARGEST_ERROR.season })}>
                        <p>{i18n.t('An error twice as large counts four times as much.')}</p>
                    </Metric>
                </>
            )}
            {show === 'predict' && (
                <>
                    <label className="stat-pick">
                        {i18n.t('January temperature')}
                        <input type="range" min={COUNTRY_X[0]} max={COUNTRY_X[1]} step={0.1} value={temperature} onChange={event => setTemperature(Number(event.target.value))} />
                        <output>{one(temperature)}{' °C'}</output>
                    </label>
                    <Metric value={one(countryAt(temperature))} label={i18n.t('cases per 1,000: the predicted mean peak')}>
                        <p>{i18n.t('The model answers with the height of the line at that temperature.')}</p>
                    </Metric>
                </>
            )}
        </View>
    );
};

/** An R squared for the table: two decimals, or a whole number when it is far below zero. */
const score = (value: number) => (value < -10 ? `−${Math.round(-value).toLocaleString('en')}` : signed(value));

/**
 * The same seasons with curves of higher and higher degree fitted to them. `step` picks the curve that is drawn;
 * the table beside it keeps the three R squared of every curve shown so far.
 */
export const CurveFits = ({ step }: { step: number }) => {
    const shown = CURVES.slice(0, Math.min(step, CURVES.length - 1) + 1);
    const current = shown[shown.length - 1];
    return (
        <View
            plot={(
                <Plot x={COUNTRY_X} y={COUNTRY_Y} xLabel={i18n.t(TEMPERATURE_AXIS)} yLabel={i18n.t(PEAK_AXIS)} label={i18n.t('The mean peak incidence of each season against January temperature, with a curve of degree {{degree}}', { degree: current.degree })}
                    marks={[
                        { kind: 'curve', data: curveOf(current.at, COUNTRY_X, 200), className: current.degree === 1 ? 'stat-line' : 'stat-curve' },
                        { kind: 'points', data: SEASON_MEANS.map(row => ({ x: row.temperature, y: row.peak })), className: 'stat-week-strong', radius: 7 },
                    ]} />
            )}
            legend={<>{seasonKey()}<span><span className={`key ${current.degree === 1 ? 'key-line' : 'key-curve'}`} /> {current.degree === 1 ? i18n.t('linear regression') : i18n.t('a curve of degree {{degree}}: {{degree}} covariates made from the temperature', { degree: current.degree })}</span></>}
        >
            <table className="stat-table stat-scores">
                <thead>
                    <tr><th>{i18n.t('R squared')}</th><th>{i18n.t('Training data')}</th><th>{i18n.t('Adjusted')}</th><th>{i18n.t('Unseen seasons')}</th></tr>
                </thead>
                <tbody>
                    {shown.map(curve => (
                        <tr key={curve.degree} className={curve === current ? 'stat-current' : undefined}>
                            <td>{curve.degree === 1 ? i18n.t('Straight line') : i18n.t('Degree {{degree}}', { degree: curve.degree })}</td>
                            <td>{score(curve.scores.r2)}</td><td>{score(curve.scores.adjusted)}</td><td>{score(curve.scores.cv)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <Metric label={i18n.t('Unseen seasons: each season is predicted by a curve fitted to the other {{others}}', { others: SEASON_MEANS.length - 1 })}>
                <p>{i18n.t('Zero is as good as guessing the mean of the other seasons. Below zero is worse than that.')}</p>
            </Metric>
        </View>
    );
};

/** The seasons whose rounds are shown, in this order: two in the middle, then the coldest and the warmest. */
export const ROUND_SEASONS = [2012, 2018, 2015, 2010];

/**
 * One round of cross-validation for the curve of degree 6 at each step: the curve fitted to the other seasons, the
 * season left out, what the curve predicts for it, and the error between the two.
 */
export const CvRounds = ({ step }: { step: number }) => {
    const round = CV_ROUNDS.find(item => item.season === ROUND_SEASONS[Math.min(step, ROUND_SEASONS.length - 1)]) ?? CV_ROUNDS[0];
    const range: [number, number] = [COUNTRY_Y[0], 100];
    const inPlot = round.predicted >= range[0] && round.predicted <= range[1];
    const clipped = Math.max(range[0], Math.min(range[1], round.predicted));
    return (
        <View
            plot={(
                <Plot x={COUNTRY_X} y={range} xLabel={i18n.t(TEMPERATURE_AXIS)} yLabel={i18n.t(PEAK_AXIS)} label={i18n.t('Cross-validation round with season {{season}} left out: the curve fitted to the other seasons and its prediction', { season: round.season })}
                    marks={[
                        { kind: 'curve', data: curveOf(round.at, COUNTRY_X, 200), className: 'stat-curve' },
                        { kind: 'segments', className: 'stat-error-strong', data: [{ x: round.temperature, from: clipped, to: round.peak }] },
                        { kind: 'points', data: CV_ROUNDS.filter(item => item !== round).map(item => ({ x: item.temperature, y: item.peak })), className: 'stat-week-strong', radius: 7 },
                        { kind: 'points', data: [{ x: round.temperature, y: round.peak }], className: 'stat-left-out', radius: 10 },
                        ...(inPlot ? [{ kind: 'points', data: [{ x: round.temperature, y: round.predicted }], className: 'stat-chosen', radius: 10 } as Mark] : []),
                        { kind: 'labels', className: 'stat-point-label-strong', data: [{ x: round.temperature - 0.12, y: round.peak + 3, text: String(round.season) }] },
                    ]} />
            )}
            legend={(
                <>
                    <span><span className="key key-week" /> {i18n.t('the {{seasons}} seasons trained on', { seasons: CV_ROUNDS.length - 1 })}</span>
                    <span><span className="key key-left-out" /> {i18n.t('the season left out')}</span>
                    <span><span className="key key-curve" /> {i18n.t('the curve of degree {{degree}} fitted without it', { degree: ROUND_DEGREE })}</span>
                    <span><span className="key key-bar" /> {i18n.t('its prediction')}</span>
                    <span><span className="key key-error" /> {i18n.t('the error')}</span>
                </>
            )}
        >
            <Metric value={round.season} label={i18n.t('is left out in this round. Its real mean peak was {{peak}} cases per 1,000', { peak: one(round.peak) })} />
            <Metric value={(Math.abs(round.predicted) >= 1000 ? count(round.predicted) : one(round.predicted)).replace('-', '−')} label={i18n.t('is what the curve predicts: {{error}} off', { error: Math.abs(round.predicted - round.peak) >= 1000 ? count(Math.abs(round.predicted - round.peak)) : one(Math.abs(round.predicted - round.peak)) })}>
                <p>{inPlot
                    ? i18n.t('The straight line fitted to the same {{seasons}} seasons predicts {{value}}.', { seasons: CV_ROUNDS.length - 1, value: one(round.line) })
                    : i18n.t('The prediction is far outside the plot. The straight line fitted to the same {{seasons}} seasons predicts {{value}}.', { seasons: CV_ROUNDS.length - 1, value: one(round.line) })}</p>
            </Metric>
        </View>
    );
};

export type ScoredModel = { name: string; scores: Scores; adjusted?: false };

/** R squared three ways for each model, side by side: on the training data, adjusted, and cross-validated. */
export const ScoreBars = ({ models, measures = 3, children }: { models: ScoredModel[]; measures?: 1 | 2 | 3; children: ReactNode }) => {
    const kinds = [
        { key: 'r2', className: 'stat-bar-muted' },
        { key: 'adjusted', className: 'stat-bar' },
        { key: 'cv', className: 'stat-bar-second' },
    ].slice(0, measures) as { key: 'r2' | 'adjusted' | 'cv'; className: string }[];
    const values = models.flatMap(model => kinds.map(kind => model.scores[kind.key]));
    const top = Math.max(0.1, Math.ceil((Math.max(...values) + 0.04) * 10) / 10);
    const bottom = Math.min(-0.1, Math.floor((Math.min(...values) - 0.04) * 10) / 10);
    const width = 0.26;
    const at = (model: number, kind: number) => model + (kind - (kinds.length - 1) / 2) * width;
    const labelGap = (top - bottom) * 0.03;
    const shown = (model: ScoredModel, key: string) => key !== 'adjusted' || model.adjusted !== false;
    return (
        <View
            plot={(
                <Plot x={[-0.6, models.length - 0.4]} y={[bottom, top]} xTicks={models.map((_, index) => index)} xTick={index => (models[index] ? i18n.t(models[index].name) : '')} xLabel="" yLabel={i18n.t('R squared')}
                    label={i18n.t('R squared on the training data, adjusted and cross-validated, for each model')}
                    marks={[
                        ...kinds.map((kind, kindIndex) => ({
                            kind: 'bars',
                            className: kind.className,
                            data: models.flatMap((model, index) => (shown(model, kind.key) ? [{ x: at(index, kindIndex), y: model.scores[kind.key], width: width * 0.9 }] : [])),
                        }) as Mark),
                        {
                            kind: 'labels',
                            className: 'stat-bar-label',
                            data: models.flatMap((model, index) => kinds.flatMap((kind, kindIndex) => {
                                const value = model.scores[kind.key];
                                return shown(model, kind.key) ? [{ x: at(index, kindIndex), y: value >= 0 ? value + labelGap : value - labelGap * 2.4, text: signed(value) }] : [];
                            })),
                        },
                    ]} />
            )}
            legend={(
                <>
                    <span><span className="key key-bar-muted" /> {i18n.t('R squared on the training data')}</span>
                    {measures >= 2 && <span><span className="key key-bar" /> {i18n.t('adjusted R squared')}</span>}
                    {measures >= 3 && <span><span className="key key-bar-second" /> {i18n.t('R squared on seasons not used in training')}</span>}
                </>
            )}
        >
            {children}
        </View>
    );
};

export { Metric };

/** R squared on unseen seasons for each of the eight covariates on its own: which aggregation of the weather says most. */
export const CovariateScores = () => {
    const best = SINGLE.reduce((top, item) => (item.scores.cv > top.scores.cv ? item : top), SINGLE[0]);
    const worst = SINGLE.reduce((low, item) => (item.scores.cv < low.scores.cv ? item : low), SINGLE[0]);
    const values = SINGLE.map(item => item.scores.cv);
    const [bottom, top] = [Math.min(-0.1, Math.floor((Math.min(...values) - 0.05) * 10) / 10), Math.ceil((Math.max(...values) + 0.08) * 10) / 10];
    const gap = (top - bottom) * 0.03;
    return (
        <View
            plot={(
                <Plot x={[-0.6, SINGLE.length - 0.4]} y={[bottom, top]} xTicks={SINGLE.map((_, index) => index)} xTick={index => (SINGLE[index] ? i18n.t(SINGLE[index].short) : '')} xLabel={i18n.t('The covariate, and how many months up to January it sums up')}
                    yLabel={i18n.t('R squared on unseen seasons')} label={i18n.t('R squared on unseen seasons for a linear regression on each covariate alone')}
                    marks={[
                        { kind: 'bars', className: 'stat-bar-second', data: SINGLE.map((item, index) => ({ x: index, y: item.scores.cv, width: 0.7 })) },
                        { kind: 'labels', className: 'stat-bar-label', data: SINGLE.map((item, index) => ({ x: index, y: item.scores.cv >= 0 ? item.scores.cv + gap : item.scores.cv - gap * 2.4, text: signed(item.scores.cv) })) },
                    ]} />
            )}
            legend={<span><span className="key key-bar-second" /> {i18n.t('R squared on seasons not used in training, for a line on that covariate alone')}</span>}
        >
            <Metric value={signed(best.scores.cv)} label={i18n.t('for the best one: {{covariate}}', { covariate: i18n.t(best.label) })} />
            <Metric value={signed(worst.scores.cv)} label={i18n.t('for the worst one: {{covariate}}', { covariate: i18n.t(worst.label) })}>
                <p>{i18n.t('The same weather, summed up over different months, gives very different models. Measured the same way, they can be compared.')}</p>
            </Metric>
        </View>
    );
};

/** The cross-validated R squared of all 255 models that use some of the eight covariates, with the best one marked. */
export const ManyModels = () => {
    const width = 0.1;
    const low = -1;
    const groups = new Map<number, number>();
    for (const value of CLIMATE_SELECTION.all) {
        const from = Math.floor(Math.max(value, low) / width + 1e-9);
        groups.set(from, (groups.get(from) ?? 0) + 1);
    }
    const bars = [...groups.entries()].map(([from, size]) => ({ x: (from + 0.5) * width, y: size, width: width * 0.9 }));
    const best = CLIMATE_SELECTION.best;
    return (
        <View
            plot={(
                <Plot x={[low, 0.7]} y={[0, Math.ceil((Math.max(...bars.map(bar => bar.y)) + 1) / 10) * 10]} xTicks={[-1, -0.5, 0, 0.5]} xTick={tick => (tick === low ? i18n.t('{{value}} or lower', { value: signed(low) }) : signed(tick))}
                    xLabel={i18n.t('R squared on seasons not used in training')} yLabel={i18n.t('Number of models')} label={i18n.t('How many of the 255 models have each cross-validated R squared')}
                    marks={[
                        { kind: 'bars', className: 'stat-bar-muted', data: bars },
                        { kind: 'marker', x: best.cv, className: 'stat-marker' },
                    ]} />
            )}
            legend={<><span><span className="key key-bar-muted" /> {i18n.t('the {{models}} models', { models: CLIMATE_SELECTION.count })}</span><span><span className="key key-marker" /> {i18n.t('the best one')}</span></>}
        >
            <Metric value={signed(best.cv)} label={i18n.t('R squared on unseen seasons for the best of the {{models}} models', { models: CLIMATE_SELECTION.count })}>
                <p>{i18n.t('It uses {{picked}} of the 8 covariates. The model in the middle has {{median}}.', { picked: best.picked.length, median: signed(CLIMATE_SELECTION.medianCv) })}</p>
            </Metric>
            <Metric label={i18n.t('Can we report this score?')}>
                <p>{i18n.t('Every model was scored on seasons it had not seen. But this score is also the reason the model was chosen.')}</p>
            </Metric>
        </View>
    );
};


/** The months shortened for the plot, English, marked with N_: one for each month, January first. */
const MONTH_SHORT = [N_('Jan'), N_('Feb'), N_('Mar'), N_('Apr'), N_('May'), N_('Jun'), N_('Jul'), N_('Aug'), N_('Sep'), N_('Oct'), N_('Nov'), N_('Dec')];

/** For each month of the year: the mean of the country's cases over the years against how much they vary, next to a Poisson. */
export const MonthlySpread = () => {
    const largest = MONTH_CASES[MONTH_CASES.length - 1];
    const smallest = MONTH_CASES[0];
    const top = (value: number) => Math.ceil((value * 1.08) / 100000) * 100000;
    const range: [number, number] = [0, top(largest.mean)];
    const short = (value: number) => (value === 0 ? '0' : `${value / 1000}k`);
    const spreadTop = Math.ceil((Math.max(...MONTH_CASES.map(row => row.spread)) * 1.1) / 50000) * 50000;
    return (
        <View
            plot={(
                <Plot x={range} y={[0, spreadTop]} xTicks={Array.from({ length: range[1] / 100000 + 1 }, (_, index) => index * 100000)} xTick={short} yTick={short} xLabel={i18n.t('Mean cases in that month of the year')} yLabel={i18n.t('Spread of those cases over the years')}
                    label={i18n.t('The spread of the monthly cases against their mean, one point for each month of the year')}
                    marks={[
                        { kind: 'points', data: MONTH_CASES.map(row => ({ x: row.mean, y: row.spread })), className: 'stat-week-strong', radius: 8 },
                        { kind: 'labels', className: 'stat-point-label', data: MONTH_CASES.map(row => ({ x: row.mean, y: row.spread + spreadTop * 0.035, text: i18n.t(MONTH_SHORT[row.month - 1] ?? row.name.slice(0, 3)) })) },
                        { kind: 'curve', data: curveOf(value => Math.sqrt(value), range), className: 'stat-curve' },
                    ]} />
            )}
            legend={<><span><span className="key key-week" /> {i18n.t('one month of the year')}</span><span><span className="key key-curve" /> {i18n.t('the spread of a Poisson with the same mean every year')}</span></>}
        >
            <Metric value={`${thousands(smallest.mean)} ± ${thousands(smallest.spread)}`} label={i18n.t('cases in {{month}}, the month with the fewest', { month: i18n.t(smallest.name) })} />
            <Metric value={`${thousands(largest.mean)} ± ${thousands(largest.spread)}`} label={i18n.t('in {{month}}, the month with the most', { month: i18n.t(largest.name) })}>
                <p>{i18n.t('The spread is the standard deviation over {{years}} years. Its correlation with the mean is {{correlation}}. A Poisson with the same expected number every year would give ±{{spread}}.', { years: largest.years, correlation: two(CASES_MEAN_SPREAD_CORRELATION), spread: count(Math.sqrt(largest.mean)) })}</p>
            </Metric>
        </View>
    );
};

/** The numbers of the one-covariate line, for the slide on measures of closeness. */
export const LINE_MEASURES = { rmse: one(COUNTRY_RMSE), mae: one(COUNTRY_MAE), r2: two(COUNTRY_R2) };

type NestedRound = { season: number; peak: number; picked: number[]; inner: number; predicted: number };
const STAGES = [N_('Leave one season out as test data'), N_('Choose the model on the other seasons, by cross-validation'), N_('Test the chosen model on the season left out'), N_('Repeat for every season')];
/** How many inner rounds of the first outer round, and how many outer rounds, are shown before skipping to the end. */
const SHOWN = 4;
type NestedState = { outer: number; kind: 'out' | 'inner' | 'chosen' | 'tested' | 'all'; inner: number };
const NESTED_STATES: NestedState[] = [
    { outer: 0, kind: 'out', inner: 0 },
    ...Array.from({ length: SHOWN }, (_, inner): NestedState => ({ outer: 0, kind: 'inner', inner })),
    { outer: 0, kind: 'chosen', inner: 0 },
    { outer: 0, kind: 'tested', inner: 0 },
    ...Array.from({ length: SHOWN - 1 }, (_, at): NestedState[] => [{ outer: at + 1, kind: 'out', inner: 0 }, { outer: at + 1, kind: 'tested', inner: 0 }]).flat(),
    { outer: 0, kind: 'all', inner: 0 },
];
/** The steps after the first view: the first outer round with four inner rounds, three more outer rounds, then all. */
export const NESTED_STEPS = NESTED_STATES.length - 1;

/**
 * Nested cross-validation, one outer round shown piece by piece and the next one started. On top the four stages
 * of the process and the seasons in the role they have right now; below the same seasons as points, in the same
 * colours.
 */
const NestedProcess = ({ rounds, models, step, children }: { rounds: NestedRound[]; models: number; step: number; children: ReactNode }) => {
    const { outer, kind, inner } = NESTED_STATES[Math.min(step, NESTED_STEPS)];
    const all = kind === 'all';
    const test = rounds[outer];
    const others = rounds.filter(round => round !== test);
    const validation = kind === 'inner' ? others[inner] : undefined;
    const stage = all ? 3 : kind === 'out' ? 0 : kind === 'tested' ? 2 : 1;
    const role = (round: NestedRound) => (all ? 'done' : round === test ? 'test' : round === validation ? 'validation' : 'training');
    const predicted = all ? rounds : rounds.slice(0, outer + (kind === 'tested' ? 1 : 0));
    const values = rounds.flatMap(round => [round.peak, round.predicted]);
    const range: [number, number] = [Math.floor(Math.min(...values) / 10) * 10, Math.ceil((Math.max(...values) + 2) / 10) * 10];
    const points = (wanted: string, className: string, radius: number): Mark => ({ kind: 'points', className, radius, data: rounds.filter(round => role(round) === wanted).map(round => ({ x: round.season, y: round.peak })) });
    const chosen = test.picked.length === 1 ? lowerFirst(i18n.t(COVARIATE_LABELS[test.picked[0]])) : i18n.t('one with {{covariates}} covariates', { covariates: test.picked.length });
    const caption = all ? i18n.t('Every season has been the test season once. The errors together give the score.')
        : kind === 'out' && outer === 0 ? i18n.t('{{season}} is left out as test data. It has no part in anything until a model is chosen.', { season: test.season })
        : kind === 'out' ? i18n.t('Outer round {{round}} of {{rounds}}: {{season}} is left out. The choice starts again without it, and {{previous}} is training data again.', { round: outer + 1, rounds: rounds.length, season: test.season, previous: rounds[outer - 1].season })
        : validation ? i18n.t('Inner round {{round}} of {{rounds}}: each of the {{models}} models is trained on the {{training}} training seasons and predicts {{validation}}. {{test}} stays out.', { round: inner + 1, rounds: others.length, models, training: others.length - 1, validation: validation.season, test: test.season })
        : kind === 'chosen' ? i18n.t('After all {{rounds}} inner rounds the best of the {{models}} models, {{chosen}}, scores {{score}}. It is chosen without {{season}}.', { rounds: others.length, models, chosen, score: signed(test.inner), season: test.season })
        : outer === 0 ? i18n.t('The chosen model, trained on the {{seasons}} seasons, predicts {{predicted}} for {{season}}. The real peak was {{peak}}.', { seasons: others.length, predicted: one(test.predicted), season: test.season, peak: one(test.peak) })
        : i18n.t('After its {{rounds}} inner rounds the best model is {{chosen}}. It predicts {{predicted}} for {{season}}. The real peak was {{peak}}.', { rounds: others.length, chosen, predicted: one(test.predicted), season: test.season, peak: one(test.peak) });
    return (
        <div className="stat-nested">
            <ol className="stat-stages">
                {STAGES.map((text, index) => <li key={text} className={index === stage ? 'stat-stage-current' : undefined}><span>{index + 1}</span>{i18n.t(text)}</li>)}
            </ol>
            <div className="stat-strip" role="img" aria-label={i18n.t('The seasons, each in the role it has in this round')}>
                {rounds.map(round => <span key={round.season} className={`stat-role-${role(round)}`}>{round.season}</span>)}
            </div>
            <div className="split split-wide stat-view">
                <div className="split-main">
                    <Plot x={[rounds[0].season - 0.7, rounds[rounds.length - 1].season + 0.7]} y={range} height={300} xTicks={rounds.filter(round => round.season % 2 === 0).map(round => round.season)} xLabel={i18n.t('Season')} yLabel={i18n.t('Peak, cases per 1,000')}
                        label={i18n.t('The real peak of each season, coloured by its role in this round, and the predictions of the chosen models')}
                        marks={[
                            { kind: 'segments', className: 'stat-error-strong', data: predicted.map(round => ({ x: round.season, from: round.predicted, to: round.peak })) },
                            points('training', 'stat-week-strong', 7), points('done', 'stat-week-strong', 7), points('validation', 'stat-validation', 10), points('test', 'stat-test', 10),
                            { kind: 'points', className: 'stat-chosen', radius: 7, data: predicted.map(round => ({ x: round.season, y: round.predicted })) },
                        ]} />
                    <p className="legend-line">
                        {!all && <span><span className="key key-test" /> {i18n.t('test: left out of everything')}</span>}
                        {!all && <span><span className="key key-validation" /> {i18n.t('validation: left out of this inner round')}</span>}
                        <span><span className="key key-week" /> {all ? i18n.t('the real peak of the season') : i18n.t('training')}</span>
                        <span><span className="key key-predicted" /> {i18n.t('prediction for a test season')}</span>
                        {all && <span><span className="key key-error" /> {i18n.t('the error')}</span>}
                    </p>
                    <p className="stat-now">{caption}</p>
                    <p className="muted">{sourceNote()} {i18n.t('R and T: rainfall and temperature over that many months up to January.')}</p>
                </div>
                <table className="stat-table stat-rounds">
                    <thead><tr><th>{i18n.t('Season left out')}</th><th>{i18n.t('Model chosen')}</th><th>{i18n.t('Error on that season')}</th></tr></thead>
                    <tbody>
                        {rounds.map((round, index) => {
                            const choiceKnown = all || index < outer || (index === outer && (kind === 'chosen' || kind === 'tested'));
                            const tested = all || index < outer || (index === outer && kind === 'tested');
                            const error = round.predicted - round.peak;
                            return (
                                <tr key={round.season} className={!all && round === test ? 'stat-current' : undefined}>
                                    <td>{round.season}</td>
                                    <td>{choiceKnown ? round.picked.map(at => SINGLE[at].short.replace('Rain ', 'R').replace('Temp. ', 'T')).join(' ') : ''}</td>
                                    <td>{tested ? `${error < 0 ? '−' : '+'}${one(Math.abs(error))}` : ''}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                    {all && <tfoot><tr><td colSpan={3}>{children}</td></tr></tfoot>}
                </table>
            </div>
        </div>
    );
};

/** Nested cross-validation with all the models that use some of the eight covariates. */
export const NestedRounds = ({ step }: { step: number }) => (
    <NestedProcess rounds={NESTED_ROUNDS} models={CLIMATE_SELECTION.count} step={step}>
        {rich(i18n.t('R squared: <strong>{{chosen}}</strong> when the model was chosen on all the seasons, <strong>{{nested}}</strong> from nested cross-validation. {{different}} different models were chosen.', { chosen: signed(CLIMATE_SELECTION.best.cv), nested: signed(NESTED_R2), different: NESTED_CHOICES.different }))}
    </NestedProcess>
);

/** Nested cross-validation when the choice is only among the eight models with one covariate each. */
export const NestedSingle = ({ step }: { step: number }) => (
    <NestedProcess rounds={SINGLE_NESTED_ROUNDS} models={SINGLE.length} step={step}>
        {rich(i18n.t('R squared: <strong>{{chosen}}</strong> when the model was chosen on all the seasons, <strong>{{nested}}</strong> from nested cross-validation. With {{models}} models it fell from {{before}} to {{after}}.', { chosen: signed(SINGLE_CHOSEN_ON_ALL.cv), nested: signed(SINGLE_NESTED_R2), models: CLIMATE_SELECTION.count, before: signed(CLIMATE_SELECTION.best.cv), after: signed(NESTED_R2) }))}
    </NestedProcess>
);

/** The eight candidate models side by side: the seasons against each covariate, with the line fitted to all of them. */
export const CandidateLines = () => {
    const [width, height, pad] = [240, 130, 12];
    const peaks = SEASON_MEANS.map(row => row.peak);
    const [low, high] = [Math.min(...peaks) - 4, Math.max(...peaks) + 4];
    return (
        <div className="stat-view">
            <div className="stat-candidates">
                {SINGLE_FITS.map((model) => {
                    const [from, to] = [Math.min(...model.values), Math.max(...model.values)];
                    const x = (value: number) => pad + ((value - from) / (to - from)) * (width - 2 * pad);
                    const y = (value: number) => pad + (1 - (value - low) / (high - low)) * (height - 2 * pad);
                    return (
                        <figure key={model.key} className={model === SINGLE_BEST ? 'stat-candidate-best' : undefined}>
                            <figcaption>{i18n.t(model.label)}</figcaption>
                            <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={i18n.t('Peak incidence against {{covariate}}, with the fitted line', { covariate: lowerFirst(i18n.t(model.label)) })}>
                                <rect className="stat-candidate-frame" x={0.5} y={0.5} width={width - 1} height={height - 1} />
                                <line className="stat-line" x1={x(from)} x2={x(to)} y1={y(linePrediction(model.line, from))} y2={y(linePrediction(model.line, to))} />
                                {model.values.map((value, index) => <circle key={SEASON_MEANS[index].season} className="stat-week-strong" cx={x(value)} cy={y(peaks[index])} r={4.5} />)}
                            </svg>
                            <span>{rich(i18n.t('<strong>R squared {{r2}}</strong> · {{from}} to {{to}} {{unit}}', { r2: two(model.scores.r2), from: one(from), to: one(to), unit: model.unit }))}</span>
                        </figure>
                    );
                })}
            </div>
            <p className="legend-line">
                <span><span className="key key-week" /> {i18n.t('one season: its mean peak incidence (up) against the covariate (across)')}</span>
                <span><span className="key key-line" /> {i18n.t('the line fitted to all {{seasons}} seasons', { seasons: SEASON_COUNT })}</span>
            </p>
            <p className="muted">{sourceNote()}</p>
        </div>
    );
};

const SELECTION_STAGES = [N_('Leave one season out'), N_('Fit the eight lines to the other seasons and choose the highest R squared'), N_('The chosen line predicts the season left out'), N_('Repeat for every season')];
type SelectionState = { round: number; kind: 'out' | 'choose' | 'test' | 'all' };
const SELECTION_STATES: SelectionState[] = [
    { round: 0, kind: 'out' },
    ...Array.from({ length: SHOWN }, (_, round): SelectionState[] => [{ round, kind: 'choose' }, { round, kind: 'test' }]).flat(),
    { round: 0, kind: 'all' },
];
/** The steps after the first view: four rounds with the choice and the test of each, then all the rounds. */
export const SELECTION_STEPS = SELECTION_STATES.length - 1;

/**
 * Checking the selection among the eight simple models: one cross-validation loop around the whole procedure. In
 * each round the choice is made again, by the R squared on the training seasons, and the chosen line is tested on
 * the season left out.
 */
export const SelectionRounds = ({ step }: { step: number }) => {
    const { round: at, kind } = SELECTION_STATES[Math.min(step, SELECTION_STEPS)];
    const all = kind === 'all';
    const rounds = SELECTION_ROUNDS;
    const round = rounds[at];
    const model = SINGLE_FITS[round.chosen];
    const done = all ? rounds : rounds.slice(0, at + (kind === 'test' ? 1 : 0));
    const stage = all ? 3 : kind === 'out' ? 0 : kind === 'choose' ? 1 : 2;
    const seasonAxis = { x: [rounds[0].season - 0.7, rounds[rounds.length - 1].season + 0.7] as [number, number], ticks: rounds.filter(item => item.season % 2 === 0).map(item => item.season) };
    const top = Math.ceil((Math.max(...rounds.flatMap(item => item.candidates.map(candidate => candidate.r2))) + 0.08) * 10) / 10;
    const [from, to] = [Math.min(...model.values), Math.max(...model.values)];
    const domain: [number, number] = [from - (to - from) * 0.06, to + (to - from) * 0.06];
    const picks = SINGLE_FITS.map((item, index) => ({ item, count: rounds.filter(item_ => item_.chosen === index).length })).filter(pick => pick.count > 0).sort((a, b) => b.count - a.count);
    const fitted = { round: at + 1, season: round.season, others: rounds.length - 1, covariate: lowerFirst(i18n.t(model.label)), r2: two(round.candidates[round.chosen].r2) };
    const caption = all ? i18n.t('Every season has been left out once. The errors together give the score of the whole procedure, the choice included.')
        : kind === 'out' ? i18n.t('{{season}} is left out. It has no part in the choice or in the training.', { season: round.season })
        : kind === 'choose' && at > 0 ? i18n.t('Round {{round}}: {{season}} is left out. The eight lines are fitted to the other {{others}} seasons. The highest R squared on those seasons: {{covariate}}, {{r2}}.', fitted)
        : kind === 'choose' ? i18n.t('The eight lines are fitted to the other {{others}} seasons. The highest R squared on those seasons: {{covariate}}, {{r2}}.', fitted)
        : i18n.t('The chosen line, fitted without {{season}}, predicts {{predicted}} for it. The real peak was {{peak}}.', { season: round.season, predicted: one(round.predicted), peak: one(round.peak) });
    return (
        <div className="stat-nested">
            <ol className="stat-stages">
                {SELECTION_STAGES.map((text, index) => <li key={text} className={index === stage ? 'stat-stage-current' : undefined}><span>{index + 1}</span>{i18n.t(text)}</li>)}
            </ol>
            <div className="stat-strip" role="img" aria-label={i18n.t('The seasons, with the one left out in this round marked')}>
                {rounds.map(item => <span key={item.season} className={!all && item === round ? 'stat-role-test' : undefined}>{item.season}</span>)}
            </div>
            <div className="split split-wide stat-view">
                <div className="split-main">
                    {kind === 'choose' && (
                        <Plot x={[-0.6, SINGLE_FITS.length - 0.4]} y={[0, top]} height={300} xTicks={SINGLE_FITS.map((_, index) => index)} xTick={index => (SINGLE_FITS[index] ? i18n.t(SINGLE_FITS[index].short) : '')}
                            xLabel={i18n.t('The covariate, and how many months up to January it sums up')} yLabel={i18n.t('R squared, training data')}
                            label={i18n.t('R squared on the training seasons for each of the eight lines, with season {{season}} left out', { season: round.season })}
                            marks={[
                                { kind: 'bars', className: 'stat-bar-muted', data: round.candidates.map((candidate, index) => ({ x: index, y: candidate.r2, width: 0.7 })).filter((_, index) => index !== round.chosen) },
                                { kind: 'bars', className: 'stat-bar', data: [{ x: round.chosen, y: round.candidates[round.chosen].r2, width: 0.7 }] },
                                { kind: 'labels', className: 'stat-bar-label', data: round.candidates.map((candidate, index) => ({ x: index, y: candidate.r2 + top * 0.03, text: two(candidate.r2) })) },
                            ]} />
                    )}
                    {kind === 'test' && (
                        <Plot x={domain} y={[20, 70]} height={300} xLabel={`${i18n.t(model.label)}, ${model.unit}`} yLabel={i18n.t('Peak, cases per 1,000')}
                            label={i18n.t('The seasons against {{covariate}}, the line fitted without season {{season}} and its prediction for that season', { covariate: lowerFirst(i18n.t(model.label)), season: round.season })}
                            marks={[
                                { kind: 'curve', className: 'stat-line', data: curveOf(value => linePrediction(round.candidates[round.chosen].line, value), domain, 2) },
                                { kind: 'segments', className: 'stat-error-strong', data: [{ x: round.x, from: round.predicted, to: round.peak }] },
                                { kind: 'points', className: 'stat-week-strong', radius: 7, data: rounds.filter(item => item !== round).map((item) => ({ x: model.values[rounds.indexOf(item)], y: item.peak })) },
                                { kind: 'points', className: 'stat-test', radius: 10, data: [{ x: round.x, y: round.peak }] },
                                { kind: 'points', className: 'stat-chosen', radius: 9, data: [{ x: round.x, y: round.predicted }] },
                            ]} />
                    )}
                    {(kind === 'out' || all) && (
                        <Plot x={seasonAxis.x} y={[20, 70]} height={300} xTicks={seasonAxis.ticks} xLabel={i18n.t('Season')} yLabel={i18n.t('Peak, cases per 1,000')}
                            label={i18n.t('The real peak of each season and the prediction of the line chosen without that season')}
                            marks={[
                                { kind: 'segments', className: 'stat-error-strong', data: done.map(item => ({ x: item.season, from: item.predicted, to: item.peak })) },
                                { kind: 'points', className: 'stat-week-strong', radius: 7, data: rounds.filter(item => all || item !== round).map(item => ({ x: item.season, y: item.peak })) },
                                ...(all ? [] : [{ kind: 'points', className: 'stat-test', radius: 10, data: [{ x: round.season, y: round.peak }] } as Mark]),
                                { kind: 'points', className: 'stat-chosen', radius: 7, data: done.map(item => ({ x: item.season, y: item.predicted })) },
                            ]} />
                    )}
                    <p className="legend-line">
                        {kind === 'choose' && <span><span className="key key-bar" /> {i18n.t('the line chosen in this round')}</span>}
                        {kind === 'choose' && <span><span className="key key-bar-muted" /> {i18n.t('the other seven')}</span>}
                        {(kind === 'out' || kind === 'test') && <span><span className="key key-test" /> {i18n.t('the season left out')}</span>}
                        {kind !== 'choose' && <span><span className="key key-week" /> {all ? i18n.t('the real peak of the season') : i18n.t('the seasons trained on')}</span>}
                        {kind === 'test' && <span><span className="key key-line" /> {i18n.t('the chosen line')}</span>}
                        {(kind === 'test' || all) && <span><span className="key key-predicted" /> {all ? i18n.t('the prediction of the line chosen without that season') : i18n.t('its prediction')}</span>}
                        {(kind === 'test' || all) && <span><span className="key key-error" /> {i18n.t('the error')}</span>}
                    </p>
                    <p className="stat-now">{caption}</p>
                    <p className="muted">{sourceNote()}</p>
                </div>
                <table className="stat-table stat-rounds">
                    <thead><tr><th>{i18n.t('Season left out')}</th><th>{i18n.t('Line chosen')}</th><th>{i18n.t('Error on that season')}</th></tr></thead>
                    <tbody>
                        {rounds.map((item, index) => {
                            const chosenKnown = all || index < at || (index === at && kind !== 'out');
                            const tested = all || index < at || (index === at && kind === 'test');
                            const error = item.predicted - item.peak;
                            return (
                                <tr key={item.season} className={!all && item === round ? 'stat-current' : undefined}>
                                    <td>{item.season}</td>
                                    <td>{chosenKnown ? i18n.t(SINGLE_FITS[item.chosen].short) : ''}</td>
                                    <td>{tested ? `${error < 0 ? '−' : '+'}${one(Math.abs(error))}` : ''}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                    {all && (
                        <tfoot><tr><td colSpan={3}>
                            {rich(i18n.t('R squared: <strong>{{training}}</strong> on the training data for the line chosen on all the seasons, <strong>{{unseen}}</strong> for the procedure on unseen seasons. {{picks}}.', {
                                training: two(SINGLE_BEST.scores.r2),
                                unseen: signed(SELECTION_R2),
                                picks: picks.map(pick => i18n.t('{{covariate}} was chosen in {{rounds}} rounds', { covariate: i18n.t(pick.item.short), rounds: pick.count })).join(', '),
                            }))}
                        </td></tr></tfoot>
                    )}
                </table>
            </div>
        </div>
    );
};
