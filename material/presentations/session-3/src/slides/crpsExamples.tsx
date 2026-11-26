import './crpsExamples.css';
import { Callout, Heading, type Slide } from '@learning-material/deck';
import { BEFORE, DIFFERENT_PICKS, SAME_MEDIAN, scored, type ScoredForecast } from './crpsExamples.data';

// Two examples of what CRPS sees and MAE does not, on invented forecasts (crpsExamples.data.ts). Both start with the
// medians only, which is all MAE looks at, then show the bands, then CRPS.
//   1. Three forecasts with the same median and a narrow, a wider and a very wide band: one MAE, three CRPS.
//   2. Two models where MAE picks one and CRPS the other: the one with the closer median is far too certain.

const decimal = (value: number) => value.toFixed(1);
const points = (xs: number[], ys: number[]) => xs.map((x, index) => `${x},${ys[index]}`).join(' ');
const area = (xs: number[], low: number[], high: number[]) => `M${points(xs, high).replaceAll(' ', ' L')} L${points([...xs].reverse(), [...low].reverse()).replaceAll(' ', ' L')} Z`;
const hide = (hidden: boolean) => (hidden ? ' reveal-hidden' : '');

/**
 * `peakGap` marks the week with most reported cases: a red line from the median up to what was reported, with the distance in cases.
 * `dots` marks every forecast week: a green dot where what was reported is inside the 80% band, a red ring where it is outside.
 * `only80` leaves out the 50% band.
 */
export const ExampleChart = ({ forecast, bands, maxY, width, height, peakGap, dots, only80 }: { forecast: ScoredForecast; bands: boolean; maxY: number; width: number; height: number; peakGap?: boolean; dots?: boolean; only80?: boolean }) => {
    const box = { left: 44, right: 8, top: 10, bottom: 30 };
    const { weeks } = forecast;
    const slots = BEFORE.length + weeks.length;
    const plotWidth = width - box.left - box.right;
    const plotHeight = height - box.top - box.bottom;
    const xOf = (index: number) => box.left + ((index + 0.5) / slots) * plotWidth;
    const yOf = (value: number) => box.top + plotHeight - (Math.min(value, maxY) / maxY) * plotHeight;
    const xs = weeks.map((_, index) => xOf(BEFORE.length + index));
    const splitX = box.left + (BEFORE.length / slots) * plotWidth;
    const ticks = Array.from({ length: Math.floor(maxY / 50) + 1 }, (_, index) => index * 50);
    const reported = [...BEFORE, ...weeks.map(week => week.reported)];
    const peak = weeks.reduce((top, week) => (week.reported > top.reported ? week : top));
    const peakX = xs[peak.week - 1];
    return (
        <svg className="crps-example-chart" viewBox={`0 0 ${width} ${height}`} role="img"
            aria-label={`${forecast.name}: an invented ${weeks.length}-week forecast with its median${bands ? (only80 ? ', its 80% band' : ', its 50% and 80% bands') : ''} and the cases reported${dots ? `, inside the 80% band in ${forecast.inside} of ${weeks.length} weeks` : ''}`}>
            {ticks.map(value => (
                <g key={value}>
                    <line x1={box.left} x2={width - box.right} y1={yOf(value)} y2={yOf(value)} className="crps-example-grid" />
                    <text x={box.left - 8} y={yOf(value) + 6} className="crps-example-tick" textAnchor="end">{value}</text>
                </g>
            ))}
            <text x={splitX + 8} y={height - 8} className="crps-example-tick">forecast weeks →</text>
            <path d={area(xs, weeks.map(week => yOf(week.low)), weeks.map(week => yOf(week.high)))} className={`crps-example-wide${hide(!bands)}`} />
            {!only80 && <path d={area(xs, weeks.map(week => yOf(week.midLow)), weeks.map(week => yOf(week.midHigh)))} className={`crps-example-mid${hide(!bands)}`} />}
            <line x1={splitX} x2={splitX} y1={box.top} y2={box.top + plotHeight} className="crps-example-split" />
            <polyline points={points(reported.map((_, index) => xOf(index)), reported.map(yOf))} className="crps-example-reported" />
            <polyline points={points(xs, weeks.map(week => yOf(week.median)))} className="crps-example-median" />
            {dots && weeks.map((week, index) => (
                <circle key={week.week} cx={xs[index]} cy={yOf(week.reported)} r={7} className={week.inside ? 'crps-example-hit' : 'crps-example-miss'} />
            ))}
            {peakGap && (
                <>
                    <line x1={peakX} x2={peakX} y1={yOf(peak.median)} y2={yOf(peak.reported)} className="crps-example-gap" />
                    <text x={peakX} y={yOf(peak.reported) - 10} className="crps-example-gap-label" textAnchor="middle">{Math.round(peak.reported - peak.median)} cases</text>
                </>
            )}
        </svg>
    );
};

/** A row of forecasts, each with its MAE, and from `crpsAt` its CRPS and how often what was reported is inside its 80% band. */
const Examples = ({ forecasts, step, maxY, width, height, peakGap }: { forecasts: ScoredForecast[]; step: number; maxY: number; width: number; height: number; peakGap?: boolean }) => {
    const bestMae = Math.min(...forecasts.map(item => item.mae));
    const bestCrps = Math.min(...forecasts.map(item => item.crps));
    const sameMae = forecasts.every(item => Math.abs(item.mae - bestMae) < 0.05);
    return (
        <>
            <div className="crps-example-row" style={{ gridTemplateColumns: `repeat(${forecasts.length}, minmax(0, 1fr))` }}>
                {forecasts.map(forecast => (
                    <div key={forecast.name} className="crps-example-item">
                        <h3>{forecast.name}</h3>
                        <ExampleChart forecast={forecast} bands={step >= 1} maxY={maxY} width={width} height={height} peakGap={peakGap} />
                        <p className={!sameMae && forecast.mae === bestMae ? 'crps-example-best' : undefined}>
                            MAE <strong>{decimal(forecast.mae)}</strong>{!sameMae && forecast.mae === bestMae ? ' · lowest' : ''}
                        </p>
                        <p className={`${forecast.crps === bestCrps ? 'crps-example-best' : ''}${hide(step < 2)}`} aria-hidden={step < 2 || undefined}>
                            CRPS <strong>{decimal(forecast.crps)}</strong>{forecast.crps === bestCrps ? ' · lowest' : ''}
                        </p>
                        <p className={`crps-example-inside${hide(step < 2)}`} aria-hidden={step < 2 || undefined}>
                            Reported inside the 80% band: {forecast.inside} of {forecast.weeks.length} weeks
                        </p>
                    </div>
                ))}
            </div>
            <p className="crps-example-legend">
                <span><i className="crps-example-key crps-example-key-reported" />reported</span>
                <span><i className="crps-example-key crps-example-key-median" />median</span>
                <span className={hide(step < 1).trim() || undefined}><i className="crps-example-key crps-example-key-mid" />50% band</span>
                <span className={hide(step < 1).trim() || undefined}><i className="crps-example-key crps-example-key-wide" />80% band</span>
                {peakGap && <span><i className="crps-example-key crps-example-key-gap" />median to reported at the peak</span>}
                <span>Invented forecasts.</span>
            </p>
        </>
    );
};

const SAME = SAME_MEDIAN.map(scored);
const PICKS = DIFFERENT_PICKS.map(scored);
const SAME_TITLE = 'Three forecasts with the same median';
const PICKS_TITLE = 'MAE and CRPS pick different models';

export const sameMedianExample: Slide = {
    title: SAME_TITLE,
    part: 0,
    steps: 3,
    content: ({ step }) => (
        <>
            <Heading title={SAME_TITLE} lede="MAE looks only at the median, so it is the same for all three." />
            <Examples forecasts={SAME} step={step} maxY={200} width={380} height={230} />
            <div className={`crps-example-callout${hide(step < 3)}`} aria-hidden={step < 3 || undefined}>
                <Callout>
                    <p>MAE cannot tell the three forecasts apart. CRPS can, because it looks at all the predicted values. The band shows how they are spread.</p>
                </Callout>
            </div>
        </>
    ),
};

export const differentPicks: Slide = {
    title: PICKS_TITLE,
    part: 0,
    steps: 3,
    content: ({ step }) => (
        <>
            <Heading title={PICKS_TITLE} lede="Model A’s median is closer to what was reported, so MAE picks model A." />
            <Examples forecasts={PICKS} step={step} maxY={118} width={560} height={180} peakGap />
            <div className={`crps-example-callout${hide(step < 3)}`} aria-hidden={step < 3 || undefined}>
                <Callout>
                    <p>
                        Model A is far too certain: what was reported is outside its 80% band in {PICKS[0].weeks.length - PICKS[0].inside} of {PICKS[0].weeks.length} weeks.
                        CRPS picks model B.
                    </p>
                </Callout>
            </div>
        </>
    ),
};
