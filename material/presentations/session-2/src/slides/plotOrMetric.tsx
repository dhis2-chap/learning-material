import './plotOrMetric.css';
import { Heading, i18n, N_, rich, type Slide } from '@learning-material/deck';
import { chap } from '../chap-data';
import { evaluationPlot, metricRows, missedWeeks, weekLabel, weekList, type EvaluationPlot, type WeekWords } from './plotOrMetric.compute';

// Recap, for the participants who asked after Session 1 what the plot shows that a number does not, and why the number
// is still needed. Left: the one evaluation plot saved with this presentation (the setup's backtest, one org unit, its
// last split), with the weeks it missed ringed. Right: the backtests on the same dataset by CRPS and MAE. The snapshot
// holds one split of one org unit, so the slide says how many such plots the backtest has instead of drawing them.

const TITLE = N_('What a plot shows and what a metric shows');
/** Weeks written in the reader's language; called while rendering. */
const weekWords = (): WeekWords => ({
    one: week => i18n.t('week {{week}}', { week }),
    many: (weeks, last) => i18n.t('weeks {{weeks}} and {{last}}', { weeks, last }),
});
const CHART = { width: 640, height: 150, left: 44, right: 14, top: 16, bottom: 30 };

const tickStep = (max: number, count: number) => {
    const raw = max / count;
    const power = 10 ** Math.floor(Math.log10(raw || 1));
    return [1, 2, 5, 10].map(factor => factor * power).find(step => step >= raw) ?? power * 10;
};
const points = (xs: number[], ys: number[]) => xs.map((x, index) => `${x},${ys[index]}`).join(' ');

/** Classes and aria for a part that is not revealed yet: it keeps its space, so nothing jumps. */
const reveal = (className: string, hide: boolean) => ({
    className: hide ? `${className} reveal-hidden` : className,
    'aria-hidden': hide || undefined,
});

/** One evaluation plot in the colours of Chap's own: the 80% band, the median, and what was reported. */
const EvaluationChart = ({ plot }: { plot: EvaluationPlot }) => {
    const { before, weeks } = plot;
    const periods = [...before.map(item => item.period), ...weeks.map(week => week.period)];
    const top = Math.max(1, ...before.map(item => item.reported), ...weeks.flatMap(week => [week.high, week.reported ?? 0]));
    const tick = tickStep(top, 4);
    const maxY = Math.ceil((top * 1.02) / tick) * tick;
    const ticks = Array.from({ length: Math.round(maxY / tick) + 1 }, (_, index) => index * tick);
    const plotWidth = CHART.width - CHART.left - CHART.right;
    const plotHeight = CHART.height - CHART.top - CHART.bottom;
    const slot = plotWidth / Math.max(1, periods.length);
    const xOf = (index: number) => CHART.left + (index + 0.5) * slot;
    const yOf = (value: number) => CHART.top + plotHeight - (value / maxY) * plotHeight;
    const xs = weeks.map((_, index) => xOf(before.length + index));
    const splitX = CHART.left + before.length * slot;
    const band = `M${points(xs, weeks.map(week => yOf(week.high))).replaceAll(' ', ' L')} L${points([...xs].reverse(), weeks.map(week => yOf(week.low)).reverse()).replaceAll(' ', ' L')} Z`;
    const reported = [
        ...before.map((item, index) => ({ x: xOf(index), value: item.reported })),
        ...weeks.flatMap((week, index) => (week.reported === null ? [] : [{ x: xs[index], value: week.reported }])),
    ];

    return (
        <svg className="plot-metric-chart" viewBox={`0 0 ${CHART.width} ${CHART.height}`} role="img"
            aria-label={i18n.t('A {{weeks}}-week forecast for one org unit: the 80% band, the median and the cases reported (simulated)', { weeks: weeks.length })}>
            {ticks.map(value => (
                <g key={value}>
                    <line x1={CHART.left} x2={CHART.width - CHART.right} y1={yOf(value)} y2={yOf(value)} className="plot-metric-grid" />
                    <text x={CHART.left - 8} y={yOf(value) + 5} className="plot-metric-tick" textAnchor="end">{value}</text>
                </g>
            ))}
            {periods.map((period, index) => index % 4 === 0 && (
                <text key={period} x={xOf(index)} y={CHART.height - 8} className="plot-metric-tick" textAnchor="middle">{weekLabel(period, weekWords())}</text>
            ))}
            {weeks.length > 0 && <path d={band} className="plot-metric-band" />}
            <polyline points={points(xs, weeks.map(week => yOf(week.median)))} className="plot-metric-median" />
            {before.length > 0 && <line x1={splitX} x2={splitX} y1={CHART.top} y2={CHART.top + plotHeight} className="plot-metric-split" />}
            <polyline points={points(reported.map(item => item.x), reported.map(item => yOf(item.value)))} className="plot-metric-reported" />
            {weeks.map((week, index) => week.reported !== null && !week.inside && (
                <circle key={week.period} cx={xs[index]} cy={yOf(week.reported)} r={8} className="plot-metric-miss" />
            ))}
        </svg>
    );
};

const Plots = () => {
    const { evaluation, models } = chap.data;
    const plot = evaluationPlot(evaluation.entries, evaluation.actualCases);
    const missed = missedWeeks(plot);
    const splits = models.find(item => item.id === evaluation.backtest.id)?.splits ?? null;
    return (
        <div className="plot-metric-side">
            <h3>{i18n.t('Plots')}</h3>
            <div className="plot-metric-frame">
                <p className="plot-metric-legend">
                    <span><i className="plot-metric-key plot-metric-key-reported" />{i18n.t('reported')}</span>
                    <span><i className="plot-metric-key plot-metric-key-median" />{i18n.t('median')}</span>
                    <span><i className="plot-metric-key plot-metric-key-band" />{i18n.t('80% band')}</span>
                    {missed.length > 0 && <span><i className="plot-metric-key plot-metric-key-miss" />{i18n.t('outside the band')}</span>}
                </p>
                <EvaluationChart plot={plot} />
            </div>
            <p className="plot-metric-caption">
                {rich(i18n.t('A plot shows <strong>where and when</strong> a model is off.'))}
                {missed.length > 0 && <>{' '}{i18n.t('Here: outside the 80% band in {{weeks}}.', { weeks: weekList(missed, weekWords()) })}</>}
            </p>
            <p className="muted plot-metric-note">
                {i18n.t('One org unit, one split, simulated cases.')}
                {splits !== null && splits > 1 && <>{' '}{i18n.t('This backtest has {{splits}} plots like it for every org unit: too many to read at once.', { splits })}</>}
            </p>
        </div>
    );
};

const number = (value: number | null) => (value === null ? '–' : value.toFixed(1));

const Metrics = () => {
    const { evaluation, models } = chap.data;
    const rows = metricRows(models);
    const splits = models.find(item => item.id === evaluation.backtest.id)?.splits ?? null;
    return (
        <div className="plot-metric-side">
            <h3>{i18n.t('Metrics')}</h3>
            <table className="plot-metric-table">
                <thead>
                    <tr>
                        <th>{i18n.t('Model')}</th>
                        <th className="plot-metric-num">{'CRPS'}</th>
                        <th className="plot-metric-num">{'MAE'}</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map(row => (
                        <tr key={row.id} className={row.id === evaluation.backtest.id ? 'plot-metric-plotted' : undefined}>
                            <th>{row.model}</th>
                            <td className="plot-metric-num plot-metric-crps">{number(row.crps)}</td>
                            <td className="plot-metric-num">{number(row.mae)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <p className="plot-metric-caption">
                {rich(i18n.t('A metric is <strong>one number</strong> you can compare.'))}
            </p>
            <p className="muted plot-metric-note">
                {splits !== null
                    ? i18n.t('Lower is better. Each number covers all org units and all {{splits}} splits. The marked row is the model in the plot.', { splits })
                    : i18n.t('Lower is better. Each number covers all org units. The marked row is the model in the plot.')}
            </p>
        </div>
    );
};

export const plotOrMetric: Slide = {
    title: TITLE,
    part: 0,
    steps: 2,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t(TITLE)} lede={i18n.t('What does the plot show that a number does not? And why do we still need the number?')} />
            <div className="plot-metric-layout">
                <Plots />
                <div {...reveal('plot-metric-reveal', step < 1)}>
                    <Metrics />
                </div>
            </div>
            <p {...reveal('plot-metric-conclusion', step < 2)}>
                {rich(i18n.t('Use both: <strong>metrics to compare, plots to understand.</strong>'))}
            </p>
        </>
    ),
};
