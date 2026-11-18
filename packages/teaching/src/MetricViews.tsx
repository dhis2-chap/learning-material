import './teaching.css';
import './metrics.css';
import { useMemo, useState, type ReactNode } from 'react';
import { ResultPlot } from '@chap-blocks/ui';
import type { CaseSeries } from '@learning-material/data';
import { BASELINES, baselineById, type Quantiles } from './baselines';
import { BACKTEST_HORIZON, TEST_YEARS, backtest, toResultPlotData, type BacktestPoint, type TestYear } from './backtest';
import { BaselineChips, YearToggle } from './BacktestViews';
import {
    EXAMPLE_FORECAST,
    METRICS,
    bestOf,
    metricById,
    scoreMetric,
    skillRatio,
    stretchBand,
    stretchPoints,
    winklerParts,
    type Metric,
    type MetricId,
} from './metrics';
import { useChoices } from './store';

const testYearOf = (year: string) => TEST_YEARS.find(item => item.year === year) ?? TEST_YEARS[0];
const backtestOf = (data: CaseSeries, baselineId: string, year: TestYear) =>
    backtest(data.cases, BASELINES.find(item => item.id === baselineId)!.forecast, year.splits, BACKTEST_HORIZON);
const signedPercent = (share: number) => (Number.isFinite(share) ? `${share >= 0 ? '+' : '−'}${Math.abs(Math.round(share * 100))}%` : '–');

/** A labelled range input. */
const Slider = ({ label, value, min, max, step, onChange, display }: {
    label: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void; display: string;
}) => (
    <label className="slider">
        <span className="slider-label">{label}</span>
        <input type="range" min={min} max={max} step={step} value={value} onChange={event => onChange(Number(event.target.value))} />
        <span className="slider-value">{display}</span>
    </label>
);

// ---------------------------------------------------------------------------------------------------------------
// One forecast, one real value: the "try it" slide of every metric guide.

const AXIS_MAX = 300;
const WIDTH = 640;
const PAD = 24;
const xOf = (cases: number) => PAD + (Math.min(cases, AXIS_MAX) / AXIS_MAX) * (WIDTH - 2 * PAD);

/** The forecast as a number line: light band 10–90%, dark band 25–75%, middle line, and the real value. */
const NumberLine = ({ forecast, observed, metric }: { forecast: Quantiles; observed: number; metric: Metric }) => {
    const y = 34;
    const inside = observed >= forecast.quantile_low && observed <= forecast.quantile_high;
    const showMiss = metric.id === 'mae' || metric.id === 'rmse' || metric.id === 'mape';
    const miss = Math.round(Math.abs(observed - forecast.median));
    const showWinkler = metric.id === 'winkler_score_25_75_log1p';
    const edge = observed > forecast.quantile_mid_high ? forecast.quantile_mid_high : forecast.quantile_mid_low;
    const outsideMiddle = observed > forecast.quantile_mid_high || observed < forecast.quantile_mid_low;
    return (
        <svg className="number-line" viewBox={`0 0 ${WIDTH} 96`} role="img" aria-label="The forecast and the real value on a line of case counts">
            <rect x={xOf(forecast.quantile_low)} y={y - 14} width={xOf(forecast.quantile_high) - xOf(forecast.quantile_low)} height={28}
                className={metric.id === 'coverage_10_90' ? (inside ? 'band-light band-hit' : 'band-light band-miss') : 'band-light'} />
            <rect x={xOf(forecast.quantile_mid_low)} y={y - 14} width={xOf(forecast.quantile_mid_high) - xOf(forecast.quantile_mid_low)} height={28}
                className={showWinkler ? 'band-dark band-focus' : 'band-dark'} />
            <line x1={xOf(forecast.median)} x2={xOf(forecast.median)} y1={y - 20} y2={y + 20} className="median-line" />
            {showMiss && <line x1={xOf(forecast.median)} x2={xOf(observed)} y1={y + 26} y2={y + 26} className="miss-line" />}
            {showMiss && miss > 0 && (
                <text x={Math.min(Math.max((xOf(forecast.median) + xOf(observed)) / 2, PAD + 40), WIDTH - PAD - 40)} y={y + 41} className="miss-text" textAnchor="middle">
                    {miss} cases off
                </text>
            )}
            {showWinkler && outsideMiddle && <line x1={xOf(edge)} x2={xOf(observed)} y1={y + 26} y2={y + 26} className="penalty-line" />}
            <circle cx={xOf(observed)} cy={y} r={7} className="observed-dot" />
            <line x1={PAD} x2={WIDTH - PAD} y1={78} y2={78} className="axis" />
            {[0, 50, 100, 150, 200, 250, 300].map(tick => (
                <text key={tick} x={xOf(tick)} y={92} className="tick" textAnchor="middle">{tick}</text>
            ))}
        </svg>
    );
};

/** The score for every possible real value, with the current one marked. */
const ScoreCurve = ({ forecast, observed, metric }: { forecast: Quantiles; observed: number; metric: Metric }) => {
    const height = 130;
    const cap = metric.id === 'mape' ? 150 : Infinity;
    const xs = Array.from({ length: 151 }, (_, i) => i * 2);
    const values = xs.map(x => Math.min(cap, metric.point(forecast, x)));
    const finite = values.filter(Number.isFinite);
    const top = Math.max(...finite, metric.goal === 'target' ? 1 : 0) || 1;
    const yOf = (value: number) => 10 + (1 - value / top) * (height - 30);
    const path = xs
        .map((x, i) => (Number.isFinite(values[i]) ? `${xOf(x)},${yOf(values[i])}` : null))
        .filter(Boolean)
        .join(' ');
    const current = Math.min(cap, metric.point(forecast, observed));
    return (
        <svg className="score-curve" viewBox={`0 0 ${WIDTH} ${height}`} role="img" aria-label={`${metric.name} for every possible real value`}>
            <line x1={PAD} x2={WIDTH - PAD} y1={yOf(0)} y2={yOf(0)} className="axis" />
            <polyline points={path} className="curve" />
            {Number.isFinite(current) && <circle cx={xOf(observed)} cy={yOf(current)} r={6} className="observed-dot" />}
            <text x={PAD} y={height - 4} className="tick">{metric.goal === 'target' ? '0 = outside' : '0 = perfect'}</text>
            <text x={WIDTH - PAD} y={height - 4} className="tick" textAnchor="end">
                {metric.goal === 'target' ? '1 = inside the light band' : metric.id === 'mape' ? 'capped at 150% here' : 'higher = worse'}
            </text>
        </svg>
    );
};

/** The period a forecast covers, as the slides name it: the made-up district is monthly, Chap's data on master weekly. */
export type PeriodUnit = 'month' | 'week';

const explain = (metric: Metric, forecast: Quantiles, observed: number, unit: PeriodUnit): ReactNode => {
    const miss = Math.round(Math.abs(observed - forecast.median));
    switch (metric.id) {
        case 'mae':
        case 'rmse':
            return <>The middle line said <strong>{forecast.median}</strong>; <strong>{observed}</strong> happened. That is <strong>{miss} cases</strong> off. The band does not matter.</>;
        case 'mape':
            return observed === 0
                ? <>Zero cases happened, so there is nothing to take a percentage of. Chap <strong>leaves this {unit} out</strong> of MAPE.</>
                : <><strong>{miss}</strong> cases off out of <strong>{observed}</strong> that happened: <strong>{Math.round((miss / observed) * 100)}%</strong>.</>;
        case 'coverage_10_90':
            return observed >= forecast.quantile_low && observed <= forecast.quantile_high
                ? <>Inside the light band ({Math.round(forecast.quantile_low)}–{Math.round(forecast.quantile_high)}): this {unit} <strong>counts as a hit</strong>.</>
                : <>Outside the light band ({Math.round(forecast.quantile_low)}–{Math.round(forecast.quantile_high)}): this {unit} <strong>counts as a miss</strong>.</>;
        case 'winkler_score_25_75_log1p': {
            const parts = winklerParts(Math.log1p(forecast.quantile_mid_low), Math.log1p(forecast.quantile_mid_high), Math.log1p(observed), 0.5);
            return <>Width of the dark band: <strong>{parts.width.toFixed(2)}</strong>. {parts.penalty > 0
                ? <>Outside it, so add 4 × the distance: <strong>+{parts.penalty.toFixed(2)}</strong>.</>
                : <>Inside it, so no penalty.</>}</>;
        }
        case 'crps_log1p':
            return <>Low when the real value lands where the forecast put most of its weight, and when that weight is not spread wide.</>;
    }
};

/** Drag the real value (and the band width) and watch one metric score a single forecast month (or week). */
export const MetricPlayground = ({ metric: id, defaultObserved = 160, unit = 'month' }: { metric: MetricId; defaultObserved?: number; unit?: PeriodUnit }) => {
    const metric = metricById(id);
    const [observed, setObserved] = useState(defaultObserved);
    const [factor, setFactor] = useState(1);
    const forecast = stretchBand(EXAMPLE_FORECAST, factor);
    const value = metric.point(forecast, observed);
    return (
        <div className="split split-wide metric-playground">
            <div className="split-main">
                <NumberLine forecast={forecast} observed={observed} metric={metric} />
                <ScoreCurve forecast={forecast} observed={observed} metric={metric} />
                <Slider label="What really happened" value={observed} min={0} max={AXIS_MAX} step={1} onChange={setObserved} display={`${observed} cases`} />
                <Slider label="Band width" value={factor} min={0.25} max={2} step={0.05} onChange={setFactor} display={`${factor.toFixed(2)}×`} />
            </div>
            <div className="metric-column">
                <div className="metric">
                    <span className="metric-value">{Number.isFinite(value) ? (metric.goal === 'target' ? (value ? 'Hit' : 'Miss') : metric.format(value)) : 'Left out'}</span>
                    <span className="metric-label">{metric.name} for this {unit}</span>
                    <p>{explain(metric, forecast, observed, unit)}</p>
                </div>
                {metric.onCases && (
                    <div className="metric">
                        <span className="metric-value">{Math.round(metric.onCases(forecast, observed))}</span>
                        <span className="metric-label">the same score in cases</span>
                        <p>Chap scores on log(1 + cases), so the number above is small and has no unit.</p>
                    </div>
                )}
                <p className="legend-line">
                    <span className="key key-light" /> 10–90% <span className="key key-dark" /> 25–75% <span className="key key-median" /> middle line <span className="key key-observed" /> real value
                    {(metric.id === 'mae' || metric.id === 'rmse' || metric.id === 'mape') && <><span className="key key-miss" /> how far off: from the middle line to the real value</>}
                    {metric.id === 'winkler_score_25_75_log1p' && <><span className="key key-miss" /> distance outside the dark band</>}
                </p>
            </div>
        </div>
    );
};

// ---------------------------------------------------------------------------------------------------------------
// RMSE: one big miss.

const STEADY_MISSES = [10, 15, 5, 20, 10];
const BIGGEST_MISS = 200;

/** Five ordinary misses and one you set: MAE moves a little, RMSE a lot. */
export const MissesPlayground = ({ unit = 'month' }: { unit?: PeriodUnit }) => {
    const [big, setBig] = useState(80);
    const misses = [...STEADY_MISSES, big];
    const mae = misses.reduce((sum, miss) => sum + miss, 0) / misses.length;
    const rmse = Math.sqrt(misses.reduce((sum, miss) => sum + miss * miss, 0) / misses.length);
    // A fixed height, so the bars do not rescale while the slider moves.
    const top = BIGGEST_MISS;
    return (
        <div className="split split-wide">
            <div className="split-main">
                <div className="misses" role="img" aria-label={`How many cases each ${unit} was off`}>
                    {misses.map((miss, index) => (
                        <div key={index} className="miss-column">
                            <span className={index === misses.length - 1 ? 'miss-bar miss-bar-big' : 'miss-bar'} style={{ height: `${(miss / top) * 100}%` }} />
                            <span className="miss-label">{miss}</span>
                        </div>
                    ))}
                </div>
                <p className="muted">Cases off in each of six forecast {unit}s. The last one is yours.</p>
                <Slider label={`Last ${unit}'s miss`} value={big} min={0} max={BIGGEST_MISS} step={5} onChange={setBig} display={`${big} cases`} />
            </div>
            <div className="metric-column">
                <div className="metric">
                    <span className="metric-value">{Math.round(mae)}</span>
                    <span className="metric-label">MAE: plain average of the misses</span>
                </div>
                <div className="metric">
                    <span className="metric-value">{Math.round(rmse)}</span>
                    <span className="metric-label">RMSE: square, average, square root</span>
                    <p>{big >= 60 ? 'One big miss now decides most of the score.' : 'With no big miss, RMSE is close to MAE.'}</p>
                </div>
            </div>
        </div>
    );
};

// ---------------------------------------------------------------------------------------------------------------
// Backtests of the four baselines.

const Bar = ({ value, max, best, label }: { value: number; max: number; best: boolean; label: string }) => (
    <span className="bar-cell">
        <span className={best ? 'bar bar-best' : 'bar'} style={{ width: `${max > 0 ? (value / max) * 100 : 0}%` }} />
        <span className="bar-value">{label}{best && ' ★'}</span>
    </span>
);

/** One metric for every baseline in both test years. */
export const MetricByBaseline = ({ data, metric: id }: { data: CaseSeries; metric: MetricId }) => {
    const metric = metricById(id);
    const years = useMemo(
        () => TEST_YEARS.map(year => ({ year, values: BASELINES.map(baseline => scoreMetric(metric, backtestOf(data, baseline.id, year))) })),
        [data, metric],
    );
    const max = Math.max(...years.flatMap(year => year.values.filter(Number.isFinite)), metric.goal === 'target' ? 1 : 0);
    return (
        <div className="scoreboard-wrap">
            <table className="scoreboard">
                <thead>
                    <tr>
                        <th scope="col">Baseline</th>
                        {years.map(({ year }) => <th key={year.year} scope="col">{year.label}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {BASELINES.map((baseline, row) => (
                        <tr key={baseline.id}>
                            <th scope="row">{baseline.name}</th>
                            {years.map(({ year, values }) => (
                                <td key={year.year}>
                                    <Bar value={values[row]} max={max} best={bestOf(metric, values).includes(row)} label={metric.format(values[row])} />
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
            <p className="muted">
                ★ {metric.goal === 'target' ? `reaches the ${Math.round((metric.target ?? 0) * 100)}% target, or comes closest` : 'best (lowest) in that year'}.
                Each year is 12 forecast months: 4 rounds × 3 months ahead.
            </p>
        </div>
    );
};

/** All six metrics for every baseline in the chosen year: do they agree on the winner? */
export const MetricsScoreboard = ({ data }: { data: CaseSeries }) => {
    const [{ testYear }] = useChoices();
    const year = testYearOf(testYear);
    const points = useMemo(() => BASELINES.map(baseline => backtestOf(data, baseline.id, year)), [data, year]);
    const table = METRICS.map(metric => {
        const values = points.map(item => scoreMetric(metric, item));
        return { metric, values, best: bestOf(metric, values) };
    });
    const wins = BASELINES.map((_, row) => table.filter(item => item.best.includes(row)).length);
    return (
        <div className="stack">
            <YearToggle />
            <div className="scoreboard-wrap">
                <table className="scoreboard scoreboard-metrics">
                    <thead>
                        <tr>
                            <th scope="col">Metric</th>
                            {BASELINES.map(baseline => <th key={baseline.id} scope="col">{baseline.name}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {table.map(({ metric, values, best }) => (
                            <tr key={metric.id}>
                                <th scope="row">{metric.name}<span className="metric-plain">{metric.plain}</span></th>
                                {values.map((value, row) => (
                                    <td key={row} className={best.includes(row) ? 'cell-best' : undefined}>{metric.format(value)}{best.includes(row) && ' ★'}</td>
                                ))}
                            </tr>
                        ))}
                        <tr className="row-total">
                            <th scope="row">Metrics won</th>
                            {wins.map((count, row) => <td key={row}>{count} of {METRICS.length}</td>)}
                        </tr>
                    </tbody>
                </table>
            </div>
            <p className="muted">★ best in the row: lowest score, or for coverage reaching 80% (several can share it).</p>
        </div>
    );
};

/** Chap's comparison with a baseline: how much better or worse each baseline scores than the one you pick. */
export const SkillTable = ({ data }: { data: CaseSeries }) => {
    const [{ testYear, baseline: reference }] = useChoices();
    const year = testYearOf(testYear);
    const errorMetrics = METRICS.filter(metric => metric.goal === 'lower');
    const scores = useMemo(
        () => BASELINES.map(baseline => errorMetrics.map(metric => scoreMetric(metric, backtestOf(data, baseline.id, year)))),
        [data, year, errorMetrics],
    );
    const referenceRow = BASELINES.findIndex(baseline => baseline.id === reference);
    return (
        <div className="stack">
            <div className="toolbar">
                <YearToggle />
            </div>
            <div className="callout">
                <p><strong>Compared with:</strong></p>
                <BaselineChips />
            </div>
            <div className="scoreboard-wrap">
                <table className="scoreboard">
                    <thead>
                        <tr>
                            <th scope="col">Baseline</th>
                            {errorMetrics.map(metric => <th key={metric.id} scope="col">{metric.name}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {BASELINES.map((baseline, row) => (
                            <tr key={baseline.id} aria-current={row === referenceRow ? 'true' : undefined}>
                                <th scope="row">{baseline.name}</th>
                                {errorMetrics.map((metric, column) => {
                                    if (row === referenceRow) return <td key={metric.id} className="muted">reference</td>;
                                    const skill = skillRatio(scores[row][column], scores[referenceRow][column]);
                                    return <td key={metric.id} className={skill > 0 ? 'skill-better' : skill < 0 ? 'skill-worse' : undefined}>{signedPercent(skill)}</td>;
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <p className="muted">
                +20% means a 20% smaller error than the reference; −50% means 50% larger. Coverage is not in the table: Chap
                compares it with its 80% target instead.
            </p>
        </div>
    );
};

// ---------------------------------------------------------------------------------------------------------------
// Make the band wider or narrower over a whole backtest.

const FACTORS = Array.from({ length: 36 }, (_, i) => 0.25 + i * 0.1);

const Spark = ({ metric, values, current }: { metric: Metric; values: number[]; current: number }) => {
    const width = 220;
    const height = 70;
    const finite = values.filter(Number.isFinite);
    const low = Math.min(...finite, metric.goal === 'target' ? 0 : Infinity);
    const high = Math.max(...finite, metric.goal === 'target' ? 1 : -Infinity);
    const span = high - low || 1;
    const xAt = (index: number) => 6 + (index / (values.length - 1)) * (width - 12);
    const yAt = (value: number) => 6 + (1 - (value - low) / span) * (height - 12);
    const bestIndex = values.indexOf(metric.goal === 'target' ? values.find(value => value >= (metric.target ?? 1)) ?? Math.max(...finite) : Math.min(...finite));
    const currentIndex = FACTORS.findIndex(factor => Math.abs(factor - current) < 0.051);
    return (
        <svg className="spark" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
            {metric.goal === 'target' && <line x1={6} x2={width - 6} y1={yAt(metric.target ?? 0)} y2={yAt(metric.target ?? 0)} className="target-line" />}
            <polyline points={values.map((value, index) => `${xAt(index)},${yAt(value)}`).join(' ')} className="curve" />
            {bestIndex >= 0 && <circle cx={xAt(bestIndex)} cy={yAt(values[bestIndex])} r={4} className="best-dot" />}
            {currentIndex >= 0 && <circle cx={xAt(currentIndex)} cy={yAt(values[currentIndex])} r={5} className="observed-dot" />}
        </svg>
    );
};

/** Stretch every forecast's band by the same factor and watch the metrics react; the middle line never moves. */
export const BandStretch = ({ data, metrics: ids }: { data: CaseSeries; metrics: MetricId[] }) => {
    const [{ testYear, baseline }] = useChoices();
    const [factor, setFactor] = useState(1);
    const year = testYearOf(testYear);
    const points = useMemo(() => backtestOf(data, baseline, year), [data, baseline, year]);
    const stretched: BacktestPoint[] = stretchPoints(points, factor);
    const window = data.cases.filter(point => point.period >= `${Number(year.year) - 1}07` && point.period <= `${year.year}12`);
    const series = useMemo(
        () => ids.map(id => ({ metric: metricById(id), values: FACTORS.map(f => scoreMetric(metricById(id), stretchPoints(points, f))) })),
        [ids, points],
    );
    return (
        <div className="stack">
            <div className="toolbar">
                <YearToggle />
                <BaselineChips />
            </div>
            <div className="split split-wide">
                <div className="split-main">
                    <div className="chart chart-short">
                        <ResultPlot data={toResultPlotData(window, stretched)} modelName={baselineById(baseline).name} />
                    </div>
                    <Slider label="Band width" value={factor} min={0.25} max={3.75} step={0.1} onChange={setFactor} display={`${factor.toFixed(2)}×`} />
                </div>
                <div className="spark-grid">
                    {series.map(({ metric, values }) => (
                        <div key={metric.id} className="spark-tile">
                            <span className="spark-name">{metric.name}</span>
                            <span className="spark-value">{metric.format(scoreMetric(metric, stretched))}</span>
                            <Spark metric={metric} values={values} current={factor} />
                        </div>
                    ))}
                    <p className="muted">Each line: the score at every band width, from narrow (left) to wide (right). Green dot: best.</p>
                </div>
            </div>
        </div>
    );
};

// ---------------------------------------------------------------------------------------------------------------
// Why log(1 + cases): a small and a large district with the same relative miss.

const SMALL: Quantiles = { quantile_low: 12, quantile_mid_low: 16, median: 20, quantile_mid_high: 25, quantile_high: 30 };
const LARGE: Quantiles = { quantile_low: 120, quantile_mid_low: 160, median: 200, quantile_mid_high: 250, quantile_high: 300 };

const SCALE_ROWS = [
    { name: 'Small district', forecast: SMALL, observed: 30 },
    { name: 'Large district', forecast: LARGE, observed: 300 },
];

const SCALES = [
    {
        key: 'cases',
        title: 'Normal scale: cases',
        transform: (value: number) => value,
        ticks: [0, 100, 200, 300],
        text: 'The large district’s miss looks ten times bigger, so it would decide any average.',
    },
    {
        key: 'log',
        title: 'Log scale: log(1 + cases)',
        transform: Math.log1p,
        ticks: [0, 10, 30, 100, 300],
        text: 'Each step is “times 3” or so, not “plus 100”. Both misses are now the same size.',
    },
] as const;

const SCALE_PLOT = { width: 440, left: 112, right: 16, rowHeight: 46, top: 8, axis: 26 };

/** Both districts' forecasts on one scale: bands, middle line, and the real value. */
const ScalePlot = ({ transform, ticks }: { transform: (value: number) => number; ticks: readonly number[] }) => {
    const max = transform(ticks[ticks.length - 1]);
    const plotWidth = SCALE_PLOT.width - SCALE_PLOT.left - SCALE_PLOT.right;
    const xOf = (value: number) => SCALE_PLOT.left + (transform(value) / max) * plotWidth;
    const height = SCALE_PLOT.top + SCALE_ROWS.length * SCALE_PLOT.rowHeight + SCALE_PLOT.axis;
    const axisY = SCALE_PLOT.top + SCALE_ROWS.length * SCALE_PLOT.rowHeight;
    return (
        <svg className="scale-plot" viewBox={`0 0 ${SCALE_PLOT.width} ${height}`} role="img" aria-label="The two districts' forecasts and real values on this scale">
            {SCALE_ROWS.map((row, index) => {
                const y = SCALE_PLOT.top + index * SCALE_PLOT.rowHeight + SCALE_PLOT.rowHeight / 2;
                const { forecast } = row;
                return (
                    <g key={row.name}>
                        <text x={0} y={y + 5} className="scale-tick">{row.name}</text>
                        <rect x={xOf(forecast.quantile_low)} y={y - 14} width={xOf(forecast.quantile_high) - xOf(forecast.quantile_low)} height={28} className="band-light" />
                        <rect x={xOf(forecast.quantile_mid_low)} y={y - 14} width={xOf(forecast.quantile_mid_high) - xOf(forecast.quantile_mid_low)} height={28} className="band-dark" />
                        <line x1={xOf(forecast.median)} x2={xOf(row.observed)} y1={y + 20} y2={y + 20} className="miss-line" />
                        <line x1={xOf(forecast.median)} x2={xOf(forecast.median)} y1={y - 16} y2={y + 16} className="median-line" />
                        <circle cx={xOf(row.observed)} cy={y} r={7} className="observed-dot" />
                    </g>
                );
            })}
            <line x1={SCALE_PLOT.left} x2={SCALE_PLOT.width - SCALE_PLOT.right} y1={axisY} y2={axisY} className="scale-axis" />
            {ticks.map(tick => (
                <text key={tick} x={xOf(tick)} y={axisY + 18} className="scale-tick" textAnchor="middle">{tick}</text>
            ))}
        </svg>
    );
};

/**
 * The same forecast shape at two sizes, both 50% too low, drawn on the normal and the log scale: ten times apart
 * in cases, the same size on Chap's log scale. The scores under each plot are the metric on that scale.
 */
export const ScaleComparison = ({ metric: id }: { metric: MetricId }) => {
    const metric = metricById(id);
    const score = (scale: (typeof SCALES)[number]['key'], row: (typeof SCALE_ROWS)[number]) =>
        scale === 'cases' ? Math.round(metric.onCases!(row.forecast, row.observed)).toString() : metric.format(metric.point(row.forecast, row.observed));
    return (
        <div className="stack">
            <div className="cards cards-2">
                {SCALES.map(scale => (
                    <div key={scale.key} className="card">
                        <h3>{scale.title}</h3>
                        <ScalePlot transform={scale.transform} ticks={scale.ticks} />
                        <p className="scale-scores">
                            {SCALE_ROWS.map(row => (
                                <span key={row.name}>{row.name}: <strong>{score(scale.key, row)}</strong> {metric.name}</span>
                            ))}
                        </p>
                        <p className="muted">{scale.text}</p>
                    </div>
                ))}
            </div>
            <p className="legend-line">
                <span className="key key-light" /> 10–90% <span className="key key-dark" /> 25–75% <span className="key key-median" /> middle line <span className="key key-observed" /> real value <span className="key key-miss" /> how far off.
                Small district: forecast 20, real 30. Large district: forecast 200, real 300.
            </p>
        </div>
    );
};
