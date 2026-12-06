import './maeByHand.css';
import './crps.css';
import { useMemo, useState } from 'react';
import { Heading, i18n, N_, rich, type Slide } from '@learning-material/deck';
import { crpsShown, meanCrps } from './crps.compute';
import { ForecastChart } from './forecastChart';
import { maeOfWeeks } from './maeByHand.compute';
import { bandsView, type BandWeek } from './readingBands.data';

// CRPS on the invented forecast of 'Reading the bands': zoom in on the week of the peak, measure from every possible
// value to what was reported (not only from the median, as MAE does), then take away the spread of the values. In the
// last step the reported value can be moved (the distance changes, the spread does not, as it depends only on the
// forecast) and the band made narrower or wider around the same median (both change).

const TITLE = N_('CRPS: MAE for many samples');
/** The week the slide zooms in on: the peak of what was reported. */
const ZOOM_WEEK = 7;
const ZOOM = { width: 400, height: 215, left: 44, right: 12, top: 30, bottom: 16 };
/** How far the band slider goes: from all points on the median to twice as wide. */
const MAX_WIDTH = 2;
const decimal = (value: number) => value.toFixed(1);

/** The week with its points and band pulled towards the median or pushed away from it: `width` 1 is the forecast as it is. */
const resized = (week: BandWeek, width: number): BandWeek => {
    const scale = (value: number) => Math.max(0, week.median + (value - week.median) * width);
    return { ...week, samples: week.samples.map(scale), low: scale(week.low), midLow: scale(week.midLow), midHigh: scale(week.midHigh), high: scale(week.high) };
};

/** The zoom's value range, fixed for the week so the picture holds still while the reported value moves. */
const zoomRange = (week: BandWeek) => {
    const values = [...resized(week, MAX_WIDTH).samples, week.reported];
    return {
        min: Math.max(0, Math.floor(Math.min(...values) / 20) * 20 - 20),
        max: Math.ceil(Math.max(...values) / 20) * 20 + 20,
    };
};

const WeekZoom = ({ week, range, reported, sticks }: { week: BandWeek; range: { min: number; max: number }; reported: number; sticks: boolean }) => {
    const { min, max } = range;
    const plotHeight = ZOOM.height - ZOOM.top - ZOOM.bottom;
    const plotWidth = ZOOM.width - ZOOM.left - ZOOM.right;
    const yOf = (value: number) => ZOOM.top + plotHeight - ((value - min) / (max - min)) * plotHeight;
    const xOf = (index: number) => ZOOM.left + ((index + 0.5) / week.samples.length) * plotWidth;
    const ticks = Array.from({ length: Math.floor((max - min) / 40) + 1 }, (_, index) => min + index * 40);
    return (
        <svg className="crps-zoom" viewBox={`0 0 ${ZOOM.width} ${ZOOM.height}`} role="img"
            aria-label={i18n.t("Week {{week}}: the model's {{samples}} possible values and their distance to the {{reported}} cases reported", { week: week.week, samples: week.samples.length, reported })}>
            <text x={ZOOM.left} y={16} className="reading-bands-label">{i18n.t('Week {{week}}, zoomed in', { week: week.week })}</text>
            <rect x={ZOOM.left} y={yOf(week.high)} width={plotWidth} height={Math.max(0, yOf(week.low) - yOf(week.high))} className="reading-bands-wide" />
            {ticks.map(value => (
                <g key={value}>
                    <line x1={ZOOM.left} x2={ZOOM.width - ZOOM.right} y1={yOf(value)} y2={yOf(value)} className="reading-bands-grid" />
                    <text x={ZOOM.left - 8} y={yOf(value) + 5} className="reading-bands-tick" textAnchor="end">{value}</text>
                </g>
            ))}
            {week.samples.map((value, index) => (
                <line key={index} x1={xOf(index)} x2={xOf(index)} y1={yOf(value)} y2={yOf(reported)} className={`crps-stick${sticks ? '' : ' reading-bands-hidden'}`} />
            ))}
            <line x1={ZOOM.left} x2={ZOOM.width - ZOOM.right} y1={yOf(reported)} y2={yOf(reported)} className="crps-reported" />
            {week.samples.map((value, index) => (
                <circle key={index} cx={xOf(index)} cy={yOf(value)} r={5} className={`reading-bands-sample${value < week.low || value > week.high ? ' reading-bands-sample-outside' : ''}`} />
            ))}
        </svg>
    );
};

const CrpsSlide = ({ step }: { step: number }) => {
    const view = useMemo(() => bandsView(), []);
    const original = view.weeks.find(item => item.week === ZOOM_WEEK) ?? view.weeks[0];
    const [reported, setReported] = useState<number | null>(null);
    const [width, setWidth] = useState(1);
    const bandWidth = step >= 4 ? width : 1;
    const week = useMemo(() => resized(original, bandWidth), [original, bandWidth]);
    const current = step >= 4 && reported !== null ? reported : week.reported;
    const moved = current !== week.reported;
    const widened = bandWidth !== 1;
    const shown = crpsShown(week.samples, current);
    const range = zoomRange(original);
    const { min, max } = range;
    const all = meanCrps(view.weeks);
    const { mae } = maeOfWeeks(view.weeks);
    const hidden = (at: number) => (step < at ? 'reveal-hidden' : undefined);
    return (
        <>
            <Heading title={i18n.t(TITLE)} lede={i18n.t('MAE measured from the median only. CRPS measures from every point, so the spread counts too.')} />
            <div className="mae-layout">
                <div>
                    <ForecastChart view={view} show={{ samples: true, wide: true, reported: true }} width={700} height={205} splitLabels={false} highlight={week.week} />
                    <div className="mae-result">
                        <div className={hidden(2)} aria-hidden={step < 2 || undefined}>
                            <span className="mae-value">{decimal(shown.crps)}</span>
                            <span className="mae-label">
                                {moved && widened
                                    ? i18n.t('CRPS for week {{week}}, in cases, if {{reported}} were reported, band × {{width}}', { week: week.week, reported: current, width: bandWidth.toFixed(1) })
                                    : moved
                                      ? i18n.t('CRPS for week {{week}}, in cases, if {{reported}} were reported', { week: week.week, reported: current })
                                      : widened
                                        ? i18n.t('CRPS for week {{week}}, in cases, band × {{width}}', { week: week.week, width: bandWidth.toFixed(1) })
                                        : i18n.t('CRPS for week {{week}}, in cases', { week: week.week })}
                            </span>
                        </div>
                        <div className="crps-lines">
                            <p className={hidden(1)} aria-hidden={step < 1 || undefined}>
                                {rich(
                                    i18n.t('<strong>Distance</strong>, the average distance from the {{points}} points to what was reported: <value>{{distance}}</value>', { points: week.samples.length, distance: decimal(shown.distance) }),
                                    { value: <strong className={moved || widened ? 'crps-changed' : undefined} /> },
                                )}
                            </p>
                            <p className={hidden(2)} aria-hidden={step < 2 || undefined}>
                                {rich(
                                    i18n.t('Minus <strong>spread</strong>, half the average distance between the points themselves: <value>{{spread}}</value>', { spread: decimal(shown.spread) }),
                                    { value: <strong className={widened ? 'crps-changed' : undefined} /> },
                                )}
                            </p>
                            <p className={`crps-why ${hidden(2) ?? ''}`} aria-hidden={step < 2 || undefined}>
                                {i18n.t('The spread depends only on the forecast. Spread-out points are always some distance from what was reported; taking the spread away corrects for that.')}
                            </p>
                            <p className={hidden(3)} aria-hidden={step < 3 || undefined}>
                                {rich(i18n.t('All {{weeks}} weeks: CRPS <strong>{{crps}}</strong>, MAE {{mae}}. With all points on one spot, the two are the same.', { weeks: view.weeks.length, crps: decimal(all), mae: decimal(mae) }))}
                            </p>
                        </div>
                    </div>
                </div>
                <div>
                    <WeekZoom week={week} range={range} reported={current} sticks={step >= 1} />
                    <div className={`crps-move ${hidden(4) ?? ''}`} aria-hidden={step < 4 || undefined}>
                        <label>
                            <span>{rich(i18n.t('Move what was reported: <strong>{{reported}}</strong> cases', { reported: current }))}</span>
                            <input type="range" min={min} max={max} step={1} value={current} onChange={event => setReported(Number(event.target.value))} />
                        </label>
                        <label>
                            <span>{rich(i18n.t('Band width: <strong>× {{width}}</strong>', { width: bandWidth.toFixed(1) }))}</span>
                            <input className="crps-width" type="range" min={0} max={MAX_WIDTH} step={0.1} value={bandWidth} onChange={event => setWidth(Number(event.target.value))} />
                        </label>
                        <p>
                            {i18n.t('What was reported changes only the distance. The band changes both parts; with no band, CRPS is as MAE.')}{' '}
                            <button type="button" disabled={!moved && !widened} onClick={() => { setReported(week.reported); setWidth(1); }}>{i18n.t('Reset')}</button>
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
};

export const crps: Slide = {
    title: TITLE,
    part: 0,
    steps: 4,
    content: ({ step }) => <CrpsSlide step={step} />,
};
