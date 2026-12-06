import './practice.css';
import { i18n } from '@learning-material/deck';
import { sharedMax, weekNumber, type PlotData } from './plots';

// An evaluation plot in the colours of Chap's own: the 80% and 50% bands, the median, and what was reported, with the
// weeks before the forecast for context. Drawn here and not with the Modeling App's chart, so that two or three fit
// side by side with text large enough to read.

const MARGIN = { left: 46, right: 12, top: 26, bottom: 30 };

/** A step for about `count` round ticks up to `max`. */
const tickStep = (max: number, count: number) => {
    const raw = max / count;
    const power = 10 ** Math.floor(Math.log10(raw || 1));
    return [1, 2, 5, 10].map(factor => factor * power).find(step => step >= raw) ?? power * 10;
};

export const EvaluationPlot = ({ plot, width = 640, height = 300, max, label }: {
    plot: PlotData;
    width?: number;
    height?: number;
    /** The top of the y axis; give plots that are compared the same one. */
    max?: number;
    /** What a screen reader hears in place of the plot. */
    label: string;
}) => {
    const { before, weeks } = plot;
    const periods = [...before.map(item => item[0]), ...weeks.map(week => week[0])];
    // A little air above the highest value; a given top is used as it is.
    const top = max ?? sharedMax([plot]) * 1.02;
    const tick = tickStep(top, 4);
    const maxY = Math.ceil(top / tick) * tick;
    const ticks = Array.from({ length: Math.round(maxY / tick) + 1 }, (_, index) => index * tick);
    const plotWidth = width - MARGIN.left - MARGIN.right;
    const plotHeight = height - MARGIN.top - MARGIN.bottom;
    const slot = plotWidth / Math.max(1, periods.length);
    const xOf = (index: number) => MARGIN.left + (index + 0.5) * slot;
    const yOf = (value: number) => MARGIN.top + plotHeight - (Math.min(value, maxY) / maxY) * plotHeight;
    const xs = weeks.map((_, index) => xOf(before.length + index));
    const splitX = MARGIN.left + before.length * slot;
    const area = (low: number, high: number) =>
        `M${weeks.map((week, index) => `${xs[index]},${yOf(week[high] as number)}`).join(' L')} L${[...weeks].reverse().map((week, index) => `${xs[weeks.length - 1 - index]},${yOf(week[low] as number)}`).join(' L')} Z`;
    const reported = [
        ...before.map((item, index) => ({ x: xOf(index), value: item[1] })),
        ...weeks.flatMap((week, index) => (week[6] === null ? [] : [{ x: xs[index], value: week[6] }])),
    ];
    // A week label about every fourth week, counted from the first forecast week so that one is always labelled.
    const labelled = periods.map((period, index) => ({ period, index })).filter(({ index }) => (index - before.length) % 4 === 0);

    return (
        <svg className="practice-plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
            {ticks.map(value => (
                <g key={value}>
                    <line x1={MARGIN.left} x2={width - MARGIN.right} y1={yOf(value)} y2={yOf(value)} className="practice-plot-grid" />
                    <text x={MARGIN.left - 8} y={yOf(value) + 5} className="practice-plot-tick" textAnchor="end">{value}</text>
                </g>
            ))}
            {labelled.map(({ period, index }) => (
                <text key={period} x={xOf(index)} y={height - 8} className="practice-plot-tick" textAnchor="middle">{i18n.t('W{{week}}', { week: weekNumber(period) })}</text>
            ))}
            {weeks.length > 0 && <path d={area(1, 5)} className="practice-plot-wide" />}
            {weeks.length > 0 && <path d={area(2, 4)} className="practice-plot-mid" />}
            <polyline points={weeks.map((week, index) => `${xs[index]},${yOf(week[3])}`).join(' ')} className="practice-plot-median" />
            {before.length > 0 && (
                <>
                    <line x1={splitX} x2={splitX} y1={MARGIN.top - 6} y2={MARGIN.top + plotHeight} className="practice-plot-split" />
                    <text x={splitX + 6} y={MARGIN.top - 10} className="practice-plot-tick">{i18n.t('forecast →')}</text>
                </>
            )}
            <polyline points={reported.map(item => `${item.x},${yOf(item.value)}`).join(' ')} className="practice-plot-reported" />
        </svg>
    );
};

/** What the lines and bands of the plots are; without `bands` for a forecast that has none. */
export const PlotLegend = ({ bands = true }: { bands?: boolean }) => (
    <p className="practice-legend">
        <span><i className="practice-key practice-key-reported" />{i18n.t('reported')}</span>
        <span><i className="practice-key practice-key-median" />{i18n.t('median')}</span>
        {bands && <span><i className="practice-key practice-key-mid" />{i18n.t('50% band')}</span>}
        {bands && <span><i className="practice-key practice-key-wide" />{i18n.t('80% band')}</span>}
    </p>
);
