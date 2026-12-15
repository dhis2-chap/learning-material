import './teaching.css';
import './evaluation.css';
import './sampling.css';
import { useMemo, useState, type ReactNode } from 'react';
import { getPeriodNameFromId } from '@chap-blocks/ui';
import { type CaseSeries, type MonthlyCases } from '@learning-material/data';
import { i18n, rich } from '@learning-material/deck';
import { N_SAMPLES, sampleSteps, type SampleSteps } from './sampling';

const cases = (value: number) => Math.round(value).toLocaleString('en');
const monthName = (period: string) => getPeriodNameFromId(period);
const shortMonth = (period: string) => getPeriodNameFromId(period, 'short').split(' ')[0];
const year = (period: string) => period.slice(0, 4);
const times = (ratio: number) => `×${ratio.toFixed(2)}`;

/** "up 15%" or "down 8%": how a health officer says a ratio. */
const inWords = (ratio: number) => {
    const percent = Math.round(Math.abs(ratio - 1) * 100);
    if (percent === 0) return i18n.t('about the same');
    return ratio > 1 ? i18n.t('up {{percent}}%', { percent }) : i18n.t('down {{percent}}%', { percent });
};

/** A fixed small offset per sample, so the dots do not sit on one line but never move between renders. */
const jitter = (index: number) => {
    const noise = Math.sin((index + 1) * 12.9898) * 43758.5453;
    return noise - Math.floor(noise) - 0.5;
};

/** A nice step for about `count` ticks between 0 and `max`. */
const tickStep = (max: number, count: number) => {
    const rough = max / count;
    const power = 10 ** Math.floor(Math.log10(rough));
    return [1, 2, 5, 10].map(unit => unit * power).find(step => step >= rough) ?? power * 10;
};

const STRIP = { width: 420, height: 54 };

/** How many samples each distinct value has, in order of value. */
const counts = (values: number[]) => {
    const byValue = new Map<number, number>();
    values.forEach(value => byValue.set(value, (byValue.get(value) ?? 0) + 1));
    return [...byValue.entries()].sort(([a], [b]) => a - b);
};

/**
 * The samples as dots on a line, with the original values ringed and the 10–90% band and the median marked. Samples
 * repeat the values they come from, so each value is labelled with how many samples it has.
 */
const DotStrip = ({ values, marks = [], band, label }: {
    values: number[]; marks?: number[]; band?: { low: number; median: number; high: number }; label: (value: number) => string;
}) => {
    const pad = 16;
    const min = Math.min(...values, ...marks);
    const max = Math.max(...values, ...marks);
    const span = max - min || 1;
    const xOf = (value: number) => pad + ((value - min) / span) * (STRIP.width - 2 * pad);
    const y = 32;
    // Labels closer than this to the one before are left out, so they do not overlap.
    let lastLabelX = -Infinity;
    const labels = counts(values).flatMap(([value, count]) => {
        if (count < 2 || xOf(value) - lastLabelX < 26) return [];
        lastLabelX = xOf(value);
        return [{ value, count }];
    });
    return (
        <svg className="dot-strip" viewBox={`0 0 ${STRIP.width} ${STRIP.height}`} role="img" aria-label={i18n.t('{{samples}} samples from {{min}} to {{max}}', { samples: values.length, min: label(min), max: label(max) })}>
            {band && <rect x={xOf(band.low)} y={y - 10} width={xOf(band.high) - xOf(band.low)} height={20} className="sample-band" />}
            <line x1={pad} x2={STRIP.width - pad} y1={y} y2={y} className="sample-axis" />
            {values.map((value, index) => (
                <circle key={index} cx={xOf(value)} cy={y + jitter(index) * 10} r={3} className="sample-dot" />
            ))}
            {marks.map((value, index) => (
                <circle key={`mark-${index}`} cx={xOf(value)} cy={y} r={5} className="sample-mark" />
            ))}
            {band && <line x1={xOf(band.median)} x2={xOf(band.median)} y1={y - 12} y2={y + 12} className="sample-median" />}
            {labels.map(({ value, count }) => (
                <text key={`count-${value}`} x={xOf(value)} y={y - 16} className="sample-count" textAnchor="middle">{`${count}×`}</text>
            ))}
            <text x={pad} y={STRIP.height - 4} className="sample-tick">{label(min)}</text>
            {band && (band.median - min) / span > 0.15 && (max - band.median) / span > 0.15 && (
                <text x={xOf(band.median)} y={STRIP.height - 4} className="sample-tick" textAnchor="middle">{label(band.median)}</text>
            )}
            <text x={STRIP.width - pad} y={STRIP.height - 4} className="sample-tick" textAnchor="end">{label(max)}</text>
        </svg>
    );
};

const CHART = { width: 600, height: 200, left: 44, right: 52, top: 10, bottom: 34 };
const MONTHS_SHOWN = 24;

/** The last two years seen as a line, then the target month's samples as dots, with the band and the median. */
const SampleChart = ({ seen, steps }: { seen: MonthlyCases[]; steps: SampleSteps }) => {
    const window = seen.slice(-MONTHS_SHOWN);
    const slots = window.length + steps.horizon;
    const maxValue = Math.max(...window.map(point => point.value), ...steps.samples) * 1.08;
    const step = tickStep(maxValue, 5);
    const ticks = Array.from({ length: Math.floor(maxValue / step) + 1 }, (_, index) => index * step);
    const plotWidth = CHART.width - CHART.left - CHART.right;
    const plotHeight = CHART.height - CHART.top - CHART.bottom;
    const xOf = (slot: number) => CHART.left + ((slot + 0.5) / slots) * plotWidth;
    const yOf = (value: number) => CHART.top + plotHeight - (value / maxValue) * plotHeight;
    const lastSlot = window.length - 1;
    const targetSlot = lastSlot + steps.horizon;
    const bandWidth = Math.max(12, plotWidth / slots) * 0.8;
    const labelled = window.filter((_, index) => index !== lastSlot && (lastSlot - index) % 6 === 0);
    return (
        <svg className="sample-chart" viewBox={`0 0 ${CHART.width} ${CHART.height}`} role="img"
            aria-label={i18n.t('Cases seen up to {{lastSeen}} and {{samples}} samples for {{target}}', { lastSeen: monthName(steps.last.period), samples: N_SAMPLES, target: monthName(steps.target) })}>
            {ticks.map(tick => (
                <g key={tick}>
                    <line x1={CHART.left} x2={CHART.width - CHART.right} y1={yOf(tick)} y2={yOf(tick)} className="sample-grid" />
                    <text x={CHART.left - 6} y={yOf(tick) + 4} className="sample-tick" textAnchor="end">{cases(tick)}</text>
                </g>
            ))}
            <line x1={CHART.left} x2={CHART.width - CHART.right} y1={yOf(0)} y2={yOf(0)} className="sample-axis" />
            <rect x={xOf(targetSlot) - bandWidth / 2} y={yOf(steps.band.high)} width={bandWidth} height={Math.max(1, yOf(steps.band.low) - yOf(steps.band.high))} className="sample-band" />
            <polyline points={window.map((point, index) => `${xOf(index)},${yOf(point.value)}`).join(' ')} className="sample-line" />
            {steps.samples.map((sample, index) => (
                <circle key={index} cx={xOf(targetSlot) + jitter(index) * bandWidth * 0.7} cy={yOf(sample)} r={3} className="sample-dot" />
            ))}
            <line x1={xOf(targetSlot) - bandWidth / 2} x2={xOf(targetSlot) + bandWidth / 2} y1={yOf(steps.band.median)} y2={yOf(steps.band.median)} className="sample-median" />
            <circle cx={xOf(lastSlot)} cy={yOf(steps.last.value)} r={6} className="sample-last" />
            {labelled.map(point => (
                <text key={point.period} x={xOf(window.indexOf(point))} y={CHART.height - 16} className="sample-tick" textAnchor="middle">
                    {shortMonth(point.period)} {year(point.period).slice(2)}
                </text>
            ))}
            <text x={xOf(lastSlot) - 2} y={CHART.height - 2} className="sample-label" textAnchor="end">
                {i18n.t('last seen: {{month}} {{year}}', { month: shortMonth(steps.last.period), year: year(steps.last.period).slice(2) })}
            </text>
            <text x={xOf(targetSlot) + 2} y={CHART.height - 2} className="sample-label" textAnchor="start">
                {shortMonth(steps.target)} {year(steps.target).slice(2)}
            </text>
        </svg>
    );
};

const Step = ({ number, result = false, children }: { number: number; result?: boolean; children: ReactNode }) => (
    <li className={result ? 'sampling-step sampling-result' : 'sampling-step'}>
        <span className="sampling-number" aria-hidden="true">{number}</span>
        <div>{children}</div>
    </li>
);

/** Steps 1 to 3: from the last month seen to the ratio samples. */
const Collecting = ({ steps }: { steps: SampleSteps }) => {
    const fromMonth = shortMonth(steps.changes[0].from.period);
    const toMonth = shortMonth(steps.target);
    return (
        <ol className="sampling-steps">
            <Step number={1}>
                <p>
                    {rich(i18n.t('<strong>Start from the last month seen.</strong> {{month}}: <strong>{{cases}} cases</strong>.', { month: monthName(steps.last.period), cases: cases(steps.last.value) }))}
                </p>
            </Step>
            <Step number={2}>
                <p>
                    {rich(i18n.t('<strong>Look up the same jump in earlier years.</strong> From {{from}} to {{to}}, how much did cases change? ×1.20 means up 20%, ×0.80 down 20%.', { from: fromMonth, to: toMonth }))}
                </p>
                <ul className="worked-values">
                    {steps.changes.map(change => (
                        <li key={change.to.period} title={i18n.t('{{from}}: {{fromCases}} cases. {{to}}: {{toCases}} cases. {{change}}.', { from: monthName(change.from.period), fromCases: cases(change.from.value), to: monthName(change.to.period), toCases: cases(change.to.value), change: inWords(change.ratio) })}>
                            <span>{year(change.to.period)}</span>
                            <strong>{times(change.ratio)}</strong>
                            <small>{cases(change.from.value)} → {cases(change.to.value)}</small>
                        </li>
                    ))}
                </ul>
            </Step>
            <Step number={3}>
                <p>
                    {rich(i18n.t('<strong>Repeat each of these {{changes}} changes about equally often</strong>, to get {{samples}} samples. The middle one is the median change, and every other sample is a change that was seen: nothing is made up in between.', { changes: steps.changes.length, samples: N_SAMPLES }))}
                </p>
                <DotStrip values={steps.ratioSamples} marks={steps.changes.map(change => change.ratio)} label={times} />
            </Step>
        </ol>
    );
};

/** Step 4: the samples for the target month, and what the chart reads off them. */
const Result = ({ steps }: { steps: SampleSteps }) => (
    <ol className="sampling-steps">
        <Step number={4} result>
            <p>
                {rich(i18n.t('<strong>Scale {{last}} by each sample:</strong> {{samples}} possible values for {{target}}. The middle one is <strong>{{median}} cases</strong>. 8 in 10 lie between <strong>{{low}}</strong> and <strong>{{high}}</strong>: the band.', {
                    last: cases(steps.last.value),
                    samples: N_SAMPLES,
                    target: monthName(steps.target),
                    median: cases(steps.band.median),
                    low: cases(steps.band.low),
                    high: cases(steps.band.high),
                }))}
            </p>
            <DotStrip values={steps.samples} band={steps.band} label={cases} />
        </Step>
    </ol>
);

/** Months that can serve as "the last month seen": at least two earlier years must be known. */
const ORIGINS_SHOWN = 24;

/**
 * Pick the last month seen and how far ahead to look: the four steps from one number to N_SAMPLES samples, the way
 * chap-core's seasonal shift persistence makes them, beside a chart of the samples as dots with their band.
 */
export const HowSamplesAreMade = ({ data }: { data: CaseSeries }) => {
    const origins = useMemo(() => data.cases.slice(Math.max(25, data.cases.length - ORIGINS_SHOWN)).map(point => point.period), [data]);
    const [origin, setOrigin] = useState(origins[origins.length - 1]);
    const [horizon, setHorizon] = useState(1);
    const seen = useMemo(() => data.cases.slice(0, data.cases.findIndex(point => point.period === origin) + 1), [data, origin]);
    const steps = useMemo(() => (seen.length ? sampleSteps(seen, horizon) : null), [seen, horizon]);
    if (!origins.length) return <p className="muted">{i18n.t('This dataset has too few months to show how samples are made.')}</p>;
    return (
        <div className="sampling">
            <div className="toolbar">
                <label className="sampling-pick">
                    {i18n.t('Last month seen')}
                    <select value={origin} onChange={event => setOrigin(event.target.value)}>
                        {origins.map(period => (
                            <option key={period} value={period}>{monthName(period)}</option>
                        ))}
                    </select>
                </label>
                <div className="segmented" role="radiogroup" aria-label={i18n.t('Months ahead')}>
                    {[1, 2, 3].map(months => (
                        <button
                            key={months}
                            type="button"
                            role="radio"
                            aria-checked={months === horizon}
                            className={months === horizon ? 'segment segment-on' : 'segment'}
                            onClick={() => setHorizon(months)}
                        >
                            {i18n.t('{{count}} months ahead', { count: months, defaultValue: '{{count}} month ahead', defaultValue_plural: '{{count}} months ahead' })}
                        </button>
                    ))}
                </div>
            </div>
            {steps ? (
                <div className="sampling-body">
                    <Collecting steps={steps} />
                    <div className="chart sampling-chart">
                        <SampleChart seen={seen} steps={steps} />
                        <p className="sampling-legend">
                            <span className="legend-seen">{i18n.t('Cases seen')}</span>
                            <span className="legend-sample">{i18n.t('{{samples}} samples for {{target}}', { samples: N_SAMPLES, target: monthName(steps.target) })}</span>
                            <span className="legend-band">{i18n.t('10–90% band, median')}</span>
                        </p>
                        <Result steps={steps} />
                    </div>
                </div>
            ) : (
                <p className="muted">
                    {i18n.t('This jump was seen fewer than twice before, so Chap borrows the changes of nearby months instead. Pick a later month.')}
                </p>
            )}
        </div>
    );
};
