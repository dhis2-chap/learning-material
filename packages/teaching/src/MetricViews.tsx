import './teaching.css';
import './metrics.css';
import { useMemo, useState, type ReactNode } from 'react';
import { ResultPlot } from '@chap-blocks/ui';
import type { CaseSeries } from '@learning-material/data';
import { i18n, N_, rich } from '@learning-material/deck';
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
import { AXIS_MAX, NumberLine, ScoreCurve, Slider } from './MetricPlayground';
import { useChoices } from './store';

const testYearOf = (year: string) => TEST_YEARS.find(item => item.year === year) ?? TEST_YEARS[0];
const backtestOf = (data: CaseSeries, baselineId: string, year: TestYear) =>
    backtest(data.cases, BASELINES.find(item => item.id === baselineId)!.forecast, year.splits, BACKTEST_HORIZON);
const signedPercent = (share: number) => (Number.isFinite(share) ? `${share >= 0 ? '+' : '−'}${Math.abs(Math.round(share * 100))}%` : '–');

// ---------------------------------------------------------------------------------------------------------------
// One forecast, one real value: the "try it" slide of every metric guide.

/** The period a forecast covers, as the slides name it: the made-up district is monthly, Chap's data on master weekly. */
export type PeriodUnit = 'month' | 'week';

const explain = (metric: Metric, forecast: Quantiles, observed: number, unit: PeriodUnit): ReactNode => {
    const miss = Math.round(Math.abs(observed - forecast.median));
    const week = unit === 'week';
    switch (metric.id) {
        case 'mae':
        case 'rmse':
            return rich(i18n.t(
                'The middle line said <strong>{{forecast}}</strong>; <strong>{{observed}}</strong> happened. That is <strong>{{miss}} cases</strong> off. The band does not matter.',
                { forecast: forecast.median, observed, miss },
            ));
        case 'mape':
            if (observed === 0) {
                return week
                    ? rich(i18n.t('Zero cases happened, so there is nothing to take a percentage of. Chap <strong>leaves this week out</strong> of MAPE.'))
                    : rich(i18n.t('Zero cases happened, so there is nothing to take a percentage of. Chap <strong>leaves this month out</strong> of MAPE.'));
            }
            return rich(i18n.t('<strong>{{miss}}</strong> cases off out of <strong>{{observed}}</strong> that happened: <strong>{{percent}}%</strong>.', {
                miss,
                observed,
                percent: Math.round((miss / observed) * 100),
            }));
        case 'coverage_10_90': {
            const band = { low: Math.round(forecast.quantile_low), high: Math.round(forecast.quantile_high) };
            if (observed >= forecast.quantile_low && observed <= forecast.quantile_high) {
                return week
                    ? rich(i18n.t('Inside the light band ({{low}}–{{high}}): this week <strong>counts as a hit</strong>.', band))
                    : rich(i18n.t('Inside the light band ({{low}}–{{high}}): this month <strong>counts as a hit</strong>.', band));
            }
            return week
                ? rich(i18n.t('Outside the light band ({{low}}–{{high}}): this week <strong>counts as a miss</strong>.', band))
                : rich(i18n.t('Outside the light band ({{low}}–{{high}}): this month <strong>counts as a miss</strong>.', band));
        }
        case 'winkler_score_25_75_log1p': {
            const parts = winklerParts(Math.log1p(forecast.quantile_mid_low), Math.log1p(forecast.quantile_mid_high), Math.log1p(observed), 0.5);
            return parts.penalty > 0
                ? rich(i18n.t('Width of the dark band: <strong>{{width}}</strong>. Outside it, so add 4 × the distance: <strong>+{{penalty}}</strong>.', {
                    width: parts.width.toFixed(2),
                    penalty: parts.penalty.toFixed(2),
                }))
                : rich(i18n.t('Width of the dark band: <strong>{{width}}</strong>. Inside it, so no penalty.', { width: parts.width.toFixed(2) }));
        }
        case 'crps_log1p':
            return i18n.t('Low when the real value lands where the forecast put most of its weight, and when that weight is not spread wide.');
    }
};

/** The colour keys of the legends, for `rich`. */
const KEYS = {
    light: <span className="key key-light" />,
    dark: <span className="key key-dark" />,
    median: <span className="key key-median" />,
    observed: <span className="key key-observed" />,
    miss: <span className="key key-miss" />,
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
                <Slider label={i18n.t('What really happened')} value={observed} min={0} max={AXIS_MAX} step={1} onChange={setObserved} display={i18n.t('{{value}} cases', { value: observed })} />
                <Slider label={i18n.t('Band width')} value={factor} min={0.25} max={2} step={0.05} onChange={setFactor} display={`${factor.toFixed(2)}×`} />
            </div>
            <div className="metric-column">
                <div className="metric">
                    <span className="metric-value">{Number.isFinite(value) ? (metric.goal === 'target' ? (value ? i18n.t('Hit') : i18n.t('Miss')) : metric.format(value)) : i18n.t('Left out')}</span>
                    <span className="metric-label">
                        {unit === 'week' ? i18n.t('{{metric}} for this week', { metric: metric.name }) : i18n.t('{{metric}} for this month', { metric: metric.name })}
                    </span>
                    <p>{explain(metric, forecast, observed, unit)}</p>
                </div>
                {metric.onCases && (
                    <div className="metric">
                        <span className="metric-value">{Math.round(metric.onCases(forecast, observed))}</span>
                        <span className="metric-label">{i18n.t('the same score in cases')}</span>
                        <p>{i18n.t('Chap scores on log(1 + cases), so the number above is small and has no unit.')}</p>
                    </div>
                )}
                <p className="legend-line">
                    {metric.id === 'mae' || metric.id === 'rmse' || metric.id === 'mape'
                        ? rich(i18n.t('<light/> 10–90% <dark/> 25–75% <median/> middle line <observed/> real value<miss/> how far off: from the middle line to the real value'), KEYS)
                        : metric.id === 'winkler_score_25_75_log1p'
                            ? rich(i18n.t('<light/> 10–90% <dark/> 25–75% <median/> middle line <observed/> real value<miss/> distance outside the dark band'), KEYS)
                            : rich(i18n.t('<light/> 10–90% <dark/> 25–75% <median/> middle line <observed/> real value'), KEYS)}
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
                <div className="misses" role="img" aria-label={unit === 'week' ? i18n.t('How many cases each week was off') : i18n.t('How many cases each month was off')}>
                    {misses.map((miss, index) => (
                        <div key={index} className="miss-column">
                            <span className={index === misses.length - 1 ? 'miss-bar miss-bar-big' : 'miss-bar'} style={{ height: `${(miss / top) * 100}%` }} />
                            <span className="miss-label">{miss}</span>
                        </div>
                    ))}
                </div>
                <p className="muted">
                    {unit === 'week'
                        ? i18n.t('Cases off in each of six forecast weeks. The last one is yours.')
                        : i18n.t('Cases off in each of six forecast months. The last one is yours.')}
                </p>
                <Slider
                    label={unit === 'week' ? i18n.t("Last week's miss") : i18n.t("Last month's miss")}
                    value={big}
                    min={0}
                    max={BIGGEST_MISS}
                    step={5}
                    onChange={setBig}
                    display={i18n.t('{{value}} cases', { value: big })}
                />
            </div>
            <div className="metric-column">
                <div className="metric">
                    <span className="metric-value">{Math.round(mae)}</span>
                    <span className="metric-label">{i18n.t('MAE: plain average of the misses')}</span>
                </div>
                <div className="metric">
                    <span className="metric-value">{Math.round(rmse)}</span>
                    <span className="metric-label">{i18n.t('RMSE: square, average, square root')}</span>
                    <p>{big >= 60 ? i18n.t('One big miss now decides most of the score.') : i18n.t('With no big miss, RMSE is close to MAE.')}</p>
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
                        <th scope="col">{i18n.t('Baseline')}</th>
                        {years.map(({ year }) => <th key={year.year} scope="col">{i18n.t(year.label)}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {BASELINES.map((baseline, row) => (
                        <tr key={baseline.id}>
                            <th scope="row">{i18n.t(baseline.name)}</th>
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
                {metric.goal === 'target'
                    ? i18n.t('★ reaches the {{target}}% target, or comes closest. Each year is 12 forecast months: 4 rounds × 3 months ahead.', {
                        target: Math.round((metric.target ?? 0) * 100),
                    })
                    : i18n.t('★ best (lowest) in that year. Each year is 12 forecast months: 4 rounds × 3 months ahead.')}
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
                            <th scope="col">{i18n.t('Metric')}</th>
                            {BASELINES.map(baseline => <th key={baseline.id} scope="col">{i18n.t(baseline.name)}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {table.map(({ metric, values, best }) => (
                            <tr key={metric.id}>
                                <th scope="row">{metric.name}<span className="metric-plain">{i18n.t(metric.plain)}</span></th>
                                {values.map((value, row) => (
                                    <td key={row} className={best.includes(row) ? 'cell-best' : undefined}>{metric.format(value)}{best.includes(row) && ' ★'}</td>
                                ))}
                            </tr>
                        ))}
                        <tr className="row-total">
                            <th scope="row">{i18n.t('Metrics won')}</th>
                            {wins.map((count, row) => <td key={row}>{i18n.t('{{won}} of {{total}}', { won: count, total: METRICS.length })}</td>)}
                        </tr>
                    </tbody>
                </table>
            </div>
            <p className="muted">{i18n.t('★ best in the row: lowest score, or for coverage reaching 80% (several can share it).')}</p>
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
                <p><strong>{i18n.t('Compared with:')}</strong></p>
                <BaselineChips />
            </div>
            <div className="scoreboard-wrap">
                <table className="scoreboard">
                    <thead>
                        <tr>
                            <th scope="col">{i18n.t('Baseline')}</th>
                            {errorMetrics.map(metric => <th key={metric.id} scope="col">{metric.name}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {BASELINES.map((baseline, row) => (
                            <tr key={baseline.id} aria-current={row === referenceRow ? 'true' : undefined}>
                                <th scope="row">{i18n.t(baseline.name)}</th>
                                {errorMetrics.map((metric, column) => {
                                    if (row === referenceRow) return <td key={metric.id} className="muted">{i18n.t('reference')}</td>;
                                    const skill = skillRatio(scores[row][column], scores[referenceRow][column]);
                                    return <td key={metric.id} className={skill > 0 ? 'skill-better' : skill < 0 ? 'skill-worse' : undefined}>{signedPercent(skill)}</td>;
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <p className="muted">
                {i18n.t('+20% means a 20% smaller error than the reference; −50% means 50% larger. Coverage is not in the table: Chap compares it with its 80% target instead.')}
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
                        <ResultPlot data={toResultPlotData(window, stretched)} modelName={i18n.t(baselineById(baseline).name)} />
                    </div>
                    <Slider label={i18n.t('Band width')} value={factor} min={0.25} max={3.75} step={0.1} onChange={setFactor} display={`${factor.toFixed(2)}×`} />
                </div>
                <div className="spark-grid">
                    {series.map(({ metric, values }) => (
                        <div key={metric.id} className="spark-tile">
                            <span className="spark-name">{metric.name}</span>
                            <span className="spark-value">{metric.format(scoreMetric(metric, stretched))}</span>
                            <Spark metric={metric} values={values} current={factor} />
                        </div>
                    ))}
                    <p className="muted">{i18n.t('Each line: the score at every band width, from narrow (left) to wide (right). Green dot: best.')}</p>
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
    { name: N_('Small district'), forecast: SMALL, observed: 30 },
    { name: N_('Large district'), forecast: LARGE, observed: 300 },
];

const SCALES = [
    {
        key: 'cases',
        title: N_('Normal scale: cases'),
        transform: (value: number) => value,
        ticks: [0, 100, 200, 300],
        text: N_('The large district’s miss looks ten times bigger, so it would decide any average.'),
    },
    {
        key: 'log',
        title: N_('Log scale: log(1 + cases)'),
        transform: Math.log1p,
        ticks: [0, 10, 30, 100, 300],
        text: N_('Each step is “times 3” or so, not “plus 100”. Both misses are now the same size.'),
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
        <svg className="scale-plot" viewBox={`0 0 ${SCALE_PLOT.width} ${height}`} role="img" aria-label={i18n.t("The two districts' forecasts and real values on this scale")}>
            {SCALE_ROWS.map((row, index) => {
                const y = SCALE_PLOT.top + index * SCALE_PLOT.rowHeight + SCALE_PLOT.rowHeight / 2;
                const { forecast } = row;
                return (
                    <g key={row.name}>
                        <text x={0} y={y + 5} className="scale-tick">{i18n.t(row.name)}</text>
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
                        <h3>{i18n.t(scale.title)}</h3>
                        <ScalePlot transform={scale.transform} ticks={scale.ticks} />
                        <p className="scale-scores">
                            {SCALE_ROWS.map(row => (
                                <span key={row.name}>
                                    {rich(i18n.t('{{district}}: <strong>{{score}}</strong> {{metric}}', { district: i18n.t(row.name), score: score(scale.key, row), metric: metric.name }))}
                                </span>
                            ))}
                        </p>
                        <p className="muted">{i18n.t(scale.text)}</p>
                    </div>
                ))}
            </div>
            <p className="legend-line">
                {rich(i18n.t(
                    '<light/> 10–90% <dark/> 25–75% <median/> middle line <observed/> real value <miss/> how far off. Small district: forecast 20, real 30. Large district: forecast 200, real 300.',
                ), KEYS)}
            </p>
        </div>
    );
};
