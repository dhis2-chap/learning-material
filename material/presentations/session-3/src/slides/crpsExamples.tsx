import './crpsExamples.css';
import { Callout, Heading, i18n, N_, rich, type Slide } from '@learning-material/deck';
import { BEFORE, DIFFERENT_PICKS, SAME_MEDIAN, scored, type ScoredForecast } from './crpsExamples.data';

// Two examples of what CRPS sees and MAE does not, on invented forecasts (crpsExamples.data.ts). Both start with the
// medians only, which is all MAE looks at, then show the bands, then CRPS.
//   1. Three forecasts with the same median and a narrow, a wider and a very wide band: one MAE, three CRPS.
//   2. Two models where MAE picks one and CRPS the other: the one with the closer median is far too certain.

const decimal = (value: number) => value.toFixed(1);
const points = (xs: number[], ys: number[]) => xs.map((x, index) => `${x},${ys[index]}`).join(' ');
const area = (xs: number[], low: number[], high: number[]) => `M${points(xs, high).replaceAll(' ', ' L')} L${points([...xs].reverse(), [...low].reverse()).replaceAll(' ', ' L')} Z`;
const hide = (hidden: boolean) => (hidden ? ' reveal-hidden' : '');

/** What the chart says to a screen reader: which bands it draws, and with `dots` how many weeks are inside the 80% band. */
const chartLabel = (forecast: ScoredForecast, bands: boolean, only80: boolean | undefined, dots: boolean | undefined) => {
    const values = { name: i18n.t(forecast.name), weeks: forecast.weeks.length, inside: forecast.inside };
    if (!bands) {
        return dots
            ? i18n.t('{{name}}: an invented {{weeks}}-week forecast with its median and the cases reported, inside the 80% band in {{inside}} of {{weeks}} weeks', values)
            : i18n.t('{{name}}: an invented {{weeks}}-week forecast with its median and the cases reported', values);
    }
    if (only80) {
        return dots
            ? i18n.t('{{name}}: an invented {{weeks}}-week forecast with its median, its 80% band and the cases reported, inside the 80% band in {{inside}} of {{weeks}} weeks', values)
            : i18n.t('{{name}}: an invented {{weeks}}-week forecast with its median, its 80% band and the cases reported', values);
    }
    return dots
        ? i18n.t('{{name}}: an invented {{weeks}}-week forecast with its median, its 50% and 80% bands and the cases reported, inside the 80% band in {{inside}} of {{weeks}} weeks', values)
        : i18n.t('{{name}}: an invented {{weeks}}-week forecast with its median, its 50% and 80% bands and the cases reported', values);
};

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
            aria-label={chartLabel(forecast, bands, only80, dots)}>
            {ticks.map(value => (
                <g key={value}>
                    <line x1={box.left} x2={width - box.right} y1={yOf(value)} y2={yOf(value)} className="crps-example-grid" />
                    <text x={box.left - 8} y={yOf(value) + 6} className="crps-example-tick" textAnchor="end">{value}</text>
                </g>
            ))}
            <text x={splitX + 8} y={height - 8} className="crps-example-tick">{i18n.t('forecast weeks →')}</text>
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
                    <text x={peakX} y={yOf(peak.reported) - 10} className="crps-example-gap-label" textAnchor="middle">{i18n.t('{{cases}} cases', { cases: Math.round(peak.reported - peak.median) })}</text>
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
                        <h3>{i18n.t(forecast.name)}</h3>
                        <ExampleChart forecast={forecast} bands={step >= 1} maxY={maxY} width={width} height={height} peakGap={peakGap} />
                        <p className={!sameMae && forecast.mae === bestMae ? 'crps-example-best' : undefined}>
                            {!sameMae && forecast.mae === bestMae
                                ? rich(i18n.t('MAE <strong>{{mae}}</strong> · lowest', { mae: decimal(forecast.mae) }))
                                : rich(i18n.t('MAE <strong>{{mae}}</strong>', { mae: decimal(forecast.mae) }))}
                        </p>
                        <p className={`${forecast.crps === bestCrps ? 'crps-example-best' : ''}${hide(step < 2)}`} aria-hidden={step < 2 || undefined}>
                            {forecast.crps === bestCrps
                                ? rich(i18n.t('CRPS <strong>{{crps}}</strong> · lowest', { crps: decimal(forecast.crps) }))
                                : rich(i18n.t('CRPS <strong>{{crps}}</strong>', { crps: decimal(forecast.crps) }))}
                        </p>
                        <p className={`crps-example-inside${hide(step < 2)}`} aria-hidden={step < 2 || undefined}>
                            {i18n.t('Reported inside the 80% band: {{inside}} of {{weeks}} weeks', { inside: forecast.inside, weeks: forecast.weeks.length })}
                        </p>
                    </div>
                ))}
            </div>
            <p className="crps-example-legend">
                <span><i className="crps-example-key crps-example-key-reported" />{i18n.t('reported')}</span>
                <span><i className="crps-example-key crps-example-key-median" />{i18n.t('median')}</span>
                <span className={hide(step < 1).trim() || undefined}><i className="crps-example-key crps-example-key-mid" />{i18n.t('50% band')}</span>
                <span className={hide(step < 1).trim() || undefined}><i className="crps-example-key crps-example-key-wide" />{i18n.t('80% band')}</span>
                {peakGap && <span><i className="crps-example-key crps-example-key-gap" />{i18n.t('median to reported at the peak')}</span>}
                <span>{i18n.t('Invented forecasts.')}</span>
            </p>
        </>
    );
};

const SAME = SAME_MEDIAN.map(scored);
const PICKS = DIFFERENT_PICKS.map(scored);
const SAME_TITLE = N_('Three forecasts with the same median');
const PICKS_TITLE = N_('MAE and CRPS pick different models');

export const sameMedianExample: Slide = {
    title: SAME_TITLE,
    part: 0,
    steps: 3,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t(SAME_TITLE)} lede={i18n.t('MAE looks only at the median, so it is the same for all three.')} />
            <Examples forecasts={SAME} step={step} maxY={200} width={380} height={230} />
            <div className={`crps-example-callout${hide(step < 3)}`} aria-hidden={step < 3 || undefined}>
                <Callout>
                    <p>{i18n.t('MAE cannot tell the three forecasts apart. CRPS can, because it looks at all the predicted values. The band shows how they are spread.')}</p>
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
            <Heading title={i18n.t(PICKS_TITLE)} lede={i18n.t('Model A’s median is closer to what was reported, so MAE picks model A.')} />
            <Examples forecasts={PICKS} step={step} maxY={118} width={560} height={180} peakGap />
            <div className={`crps-example-callout${hide(step < 3)}`} aria-hidden={step < 3 || undefined}>
                <Callout>
                    <p>
                        {i18n.t('Model A is far too certain: what was reported is outside its 80% band in {{outside}} of {{weeks}} weeks. CRPS picks model B.', {
                            outside: PICKS[0].weeks.length - PICKS[0].inside,
                            weeks: PICKS[0].weeks.length,
                        })}
                    </p>
                </Callout>
            </div>
        </>
    ),
};
