import './readingBands.css';
import { i18n } from '@learning-material/deck';
import { SAMPLES_PER_WEEK, type BandsView } from './readingBands.data';


const tickStep = (max: number, count: number) => {
    const raw = max / count;
    const power = 10 ** Math.floor(Math.log10(raw || 1));
    return [1, 2, 5, 10].map(factor => factor * power).find(step => step >= raw) ?? power * 10;
};
const line = (xs: number[], ys: number[]) => xs.map((x, index) => `${x},${ys[index]}`).join(' ');
const area = (xs: number[], low: number[], high: number[]) => `M${line(xs, high).replaceAll(' ', ' L')} L${line([...xs].reverse(), [...low].reverse()).replaceAll(' ', ' L')} Z`;

/** Which parts of the forecast to draw. Parts left out keep their place, so the plot does not jump between steps. */
export interface ForecastParts {
    samples?: boolean;
    wide?: boolean;
    mid?: boolean;
    median?: boolean;
    reported?: boolean;
    /** A ring where what was reported fell outside the 80% band. */
    misses?: boolean;
    /** A filled dot where what was reported is inside the 80% band. */
    hits?: boolean;
    /** A stick from the median to what was reported, each week: the error MAE averages. */
    errors?: boolean;
}

const hide = (shown: boolean | undefined) => (shown ? '' : ' reading-bands-hidden');

/** The invented forecast of 'Reading the bands' as a plot; later slides draw the same forecast with other parts. */
export const ForecastChart = ({ view, show, width = 1140, height = 280, splitLabels = true, highlight }: { view: BandsView; show: ForecastParts; width?: number; height?: number; splitLabels?: boolean; highlight?: number }) => {
    const CHART = { width, height, left: 52, right: 16, top: 34, bottom: 34 };
    const { before, weeks } = view;
    const slots = before.length + weeks.length;
    const top = Math.max(...before, ...weeks.flatMap(week => [...week.samples, week.reported]));
    const tick = tickStep(top, 5);
    const maxY = Math.ceil((top * 1.02) / tick) * tick;
    const ticks = Array.from({ length: Math.round(maxY / tick) + 1 }, (_, index) => index * tick);
    const plotWidth = CHART.width - CHART.left - CHART.right;
    const plotHeight = CHART.height - CHART.top - CHART.bottom;
    const slot = plotWidth / slots;
    const xOf = (index: number) => CHART.left + (index + 0.5) * slot;
    const yOf = (value: number) => CHART.top + plotHeight - (value / maxY) * plotHeight;
    const xs = weeks.map((_, index) => xOf(before.length + index));
    const splitX = CHART.left + before.length * slot;
    const lastBefore = before.length - 1;

    return (
        <svg className="reading-bands-chart" viewBox={`0 0 ${CHART.width} ${CHART.height}`} role="img"
            aria-label={i18n.t('An invented {{weeks}}-week forecast: {{samples}} possible values per week, the 80% band around 8 of every 10 of them, the 50% band around half of them, and the cases reported', { weeks: weeks.length, samples: SAMPLES_PER_WEEK })}>
            {ticks.map(value => (
                <g key={value}>
                    <line x1={CHART.left} x2={CHART.width - CHART.right} y1={yOf(value)} y2={yOf(value)} className="reading-bands-grid" />
                    <text x={CHART.left - 8} y={yOf(value) + 5} className="reading-bands-tick" textAnchor="end">{value}</text>
                </g>
            ))}
            {weeks.map((week, index) => (
                <text key={week.week} x={xs[index]} y={CHART.top + plotHeight + 22} className="reading-bands-tick" textAnchor="middle">{week.week}</text>
            ))}
            <text x={splitX - 8} y={CHART.top + plotHeight + 22} className="reading-bands-tick" textAnchor="end">{i18n.t('forecast week')}</text>
            <text x={CHART.left - 44} y={CHART.top - 14} className="reading-bands-tick">{i18n.t('cases')}</text>

            <path d={area(xs, weeks.map(week => yOf(week.low)), weeks.map(week => yOf(week.high)))} className={`reading-bands-wide${hide(show.wide)}`} />
            <path d={area(xs, weeks.map(week => yOf(week.midLow)), weeks.map(week => yOf(week.midHigh)))} className={`reading-bands-mid${hide(show.mid)}`} />
            <polyline points={line(xs, weeks.map(week => yOf(week.median)))} className={`reading-bands-median${hide(show.median)}`} />

            {weeks.map((week, index) => week.week === highlight && (
                <rect key={week.week} x={xs[index] - slot / 2} y={CHART.top} width={slot} height={plotHeight} className="reading-bands-highlight" />
            ))}
            <line x1={splitX} x2={splitX} y1={CHART.top - 6} y2={CHART.top + plotHeight} className="reading-bands-split" />
            {splitLabels && (
                <>
                    <text x={splitX - 8} y={CHART.top - 12} className="reading-bands-label" textAnchor="end">{i18n.t('← what the model saw')}</text>
                    <text x={splitX + 8} y={CHART.top - 12} className="reading-bands-label">{i18n.t('forecast →')}</text>
                </>
            )}

            {weeks.map((week, index) => week.samples.map((value, sample) => (
                <circle key={`${week.week}-${sample}`} cx={xs[index] + (((sample * 7) % 5) - 2) * 5} cy={yOf(value)} r={3.5}
                    className={`reading-bands-sample${show.wide && (value < week.low || value > week.high) ? ' reading-bands-sample-outside' : ''}${hide(show.samples)}`} />
            )))}

            {weeks.map((week, index) => (
                <line key={week.week} x1={xs[index]} x2={xs[index]} y1={yOf(week.median)} y2={yOf(week.reported)} className={`reading-bands-error${hide(show.errors)}`} />
            ))}
            <polyline points={line(before.map((_, index) => xOf(index)), before.map(yOf))} className="reading-bands-reported" />
            <polyline points={line([xOf(lastBefore), ...xs], [yOf(before[lastBefore]), ...weeks.map(week => yOf(week.reported))])}
                className={`reading-bands-reported${hide(show.reported)}`} />
            {weeks.map((week, index) => week.inside && (
                <circle key={week.week} cx={xs[index]} cy={yOf(week.reported)} r={7} className={`reading-bands-hit${hide(show.hits)}`} />
            ))}
            {weeks.map((week, index) => !week.inside && (
                <circle key={week.week} cx={xs[index]} cy={yOf(week.reported)} r={8} className={`reading-bands-miss${hide(show.misses)}`} />
            ))}
        </svg>
    );
};
