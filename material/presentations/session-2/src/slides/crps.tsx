import './maeByHand.css';
import './crps.css';
import { useMemo, useState } from 'react';
import { Heading, type Slide } from '@learning-material/deck';
import { crpsShown, meanCrps } from './crps.compute';
import { ForecastChart } from './forecastChart';
import { maeOfWeeks } from './maeByHand.compute';
import { bandsView, type BandWeek } from './readingBands.data';

// CRPS on the invented forecast of 'Reading the bands': zoom in on the week of the peak, measure from every possible
// value to what was reported (not only from the median, as MAE does), then take away the spread of the values. In the
// last step the reported value can be moved: the distance changes, the spread does not, as it depends only on the forecast.

const TITLE = 'CRPS: MAE for a band';
/** The week the slide zooms in on: the peak of what was reported. */
const ZOOM_WEEK = 7;
const ZOOM = { width: 400, height: 300, left: 44, right: 12, top: 30, bottom: 16 };
const decimal = (value: number) => value.toFixed(1);

/** The zoom's value range, fixed for the week so the picture holds still while the reported value moves. */
const zoomRange = (week: BandWeek) => {
    const values = [...week.samples, week.reported];
    return {
        min: Math.max(0, Math.floor(Math.min(...values) / 20) * 20 - 20),
        max: Math.ceil(Math.max(...values) / 20) * 20 + 20,
    };
};

const WeekZoom = ({ week, reported, sticks }: { week: BandWeek; reported: number; sticks: boolean }) => {
    const { min, max } = zoomRange(week);
    const plotHeight = ZOOM.height - ZOOM.top - ZOOM.bottom;
    const plotWidth = ZOOM.width - ZOOM.left - ZOOM.right;
    const yOf = (value: number) => ZOOM.top + plotHeight - ((value - min) / (max - min)) * plotHeight;
    const xOf = (index: number) => ZOOM.left + ((index + 0.5) / week.samples.length) * plotWidth;
    const ticks = Array.from({ length: (max - min) / 20 + 1 }, (_, index) => min + index * 20);
    return (
        <svg className="crps-zoom" viewBox={`0 0 ${ZOOM.width} ${ZOOM.height}`} role="img"
            aria-label={`Week ${week.week}: the model's ${week.samples.length} possible values and their distance to the ${reported} cases reported`}>
            <text x={ZOOM.left} y={16} className="reading-bands-label">Week {week.week}, zoomed in</text>
            <rect x={ZOOM.left} y={yOf(week.high)} width={plotWidth} height={yOf(week.low) - yOf(week.high)} className="reading-bands-wide" />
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
    const week = view.weeks.find(item => item.week === ZOOM_WEEK) ?? view.weeks[0];
    const [reported, setReported] = useState<number | null>(null);
    const current = step >= 4 && reported !== null ? reported : week.reported;
    const moved = current !== week.reported;
    const shown = crpsShown(week.samples, current);
    const { min, max } = zoomRange(week);
    const all = meanCrps(view.weeks);
    const { mae } = maeOfWeeks(view.weeks);
    const hidden = (at: number) => (step < at ? 'reveal-hidden' : undefined);
    return (
        <>
            <Heading title={TITLE} lede="MAE measured from the median only. CRPS measures from every point, so the band counts too." />
            <div className="mae-layout">
                <div>
                    <ForecastChart view={view} show={{ samples: true, wide: true, reported: true }} width={700} height={235} splitLabels={false} highlight={week.week} />
                    <div className="mae-result">
                        <div className={hidden(2)} aria-hidden={step < 2 || undefined}>
                            <span className="mae-value">{decimal(shown.crps)}</span>
                            <span className="mae-label">CRPS for week {week.week}, in cases{moved ? `, if ${current} were reported` : ''}</span>
                        </div>
                        <div className="crps-lines">
                            <p className={hidden(1)} aria-hidden={step < 1 || undefined}>
                                Average distance from the {week.samples.length} points to what was reported: <strong className={moved ? 'crps-changed' : undefined}>{decimal(shown.distance)}</strong>
                            </p>
                            <p className={hidden(2)} aria-hidden={step < 2 || undefined}>
                                Minus half the average distance between the points themselves: <strong>{decimal(shown.spread)}</strong>
                            </p>
                            <p className={hidden(3)} aria-hidden={step < 3 || undefined}>
                                All {view.weeks.length} weeks: CRPS <strong>{decimal(all)}</strong>, MAE {decimal(mae)}. With all points on one spot, the two are the same.
                            </p>
                        </div>
                    </div>
                </div>
                <div>
                    <WeekZoom week={week} reported={current} sticks={step >= 1} />
                    <div className={`crps-move ${hidden(4) ?? ''}`} aria-hidden={step < 4 || undefined}>
                        <label>
                            <span>Move what was reported: <strong>{current}</strong> cases</span>
                            <input type="range" min={min} max={max} step={1} value={current} onChange={event => setReported(Number(event.target.value))} />
                        </label>
                        <button type="button" disabled={!moved} onClick={() => setReported(week.reported)}>Back to {week.reported}</button>
                        <p>Only the distance to what was reported changes. The spread between the points belongs to the forecast alone, so it stays at {decimal(shown.spread)}.</p>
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
