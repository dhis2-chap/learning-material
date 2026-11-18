import './metrics.css';
import './capacity.css';
import { useMemo, useState } from 'react';
import { getPeriodNameFromId } from '@chap-blocks/ui';
import type { CaseSeries } from '@learning-material/data';
import { CAPACITY_HORIZON, capacitySetup, fitCapacity, type CapacityFit, type CapacitySetup } from './capacity';

const CHART = { width: 760, height: 260, left: 44, right: 12, top: 22, bottom: 30 };
const CURVE = { width: 360, height: 200, left: 40, right: 12, top: 14, bottom: 40 };

const cases = (value: number) => (value >= 1000 ? `${Math.round(value / 100) / 10}k` : String(Math.round(value)));
const miss = (value: number) => (value < 10 ? value.toFixed(1) : cases(value));
const percent = (share: number) => `${Math.round(share * 100)}%`;
const tickStep = (max: number, count: number) => {
    const raw = max / count;
    const power = 10 ** Math.floor(Math.log10(raw || 1));
    return [1, 2, 5, 10].map(factor => factor * power).find(step => step >= raw) ?? power * 10;
};
const area = (xs: number[], low: number[], high: number[]) =>
    `M${xs.map((x, index) => `${x},${high[index]}`).join(' L')} L${[...xs].reverse().map((x, index) => `${x},${low[low.length - 1 - index]}`).join(' L')} Z`;
const line = (xs: number[], ys: number[]) => xs.map((x, index) => `${x},${ys[index]}`).join(' ');

/**
 * Real cases, the fit on the last two training years and the forecasts for the held-out periods, each with its bands.
 * The grey box is what the model is tested on. When the fit has periods after it that the model also trained on
 * (`fitCapacity`'s `trainAfter`), they are outside the box, with the fit drawn on them like on the training years.
 */
const CapacityChart = ({ setup, fit }: { setup: CapacitySetup; fit: CapacityFit }) => {
    const shownFrom = setup.periods[Math.max(0, setup.testStart - setup.periodsPerYear * 2)];
    const points = fit.points.filter(point => point.period >= shownFrom);
    const maxValue = Math.max(...points.map(point => point.actual), ...points.map(point => Math.min(point.high, point.actual * 3 + 10))) * 1.05;
    const step = tickStep(maxValue, 4);
    const ticks = Array.from({ length: Math.floor(maxValue / step) + 1 }, (_, index) => index * step);
    const plotWidth = CHART.width - CHART.left - CHART.right;
    const plotHeight = CHART.height - CHART.top - CHART.bottom;
    const xOf = (index: number) => CHART.left + (index / Math.max(1, points.length - 1)) * plotWidth;
    const yOf = (value: number) => CHART.top + plotHeight - (Math.min(value, maxValue) / maxValue) * plotHeight;
    const parts = (['train', 'test', 'after'] as const).map(part => {
        const indices = points.flatMap((point, index) => (point.part === part ? [index] : []));
        const pick = (key: 'median' | 'low' | 'midLow' | 'midHigh' | 'high') => indices.map(index => yOf(points[index][key]));
        const xs = indices.map(xOf);
        return { part, xs, median: pick('median'), low: pick('low'), midLow: pick('midLow'), midHigh: pick('midHigh'), high: pick('high') };
    }).filter(part => part.xs.length > 0);
    const split = points.findIndex(point => point.part === 'test');
    const splitX = (xOf(split - 1) + xOf(split)) / 2;
    const after = points.findIndex(point => point.part === 'after');
    const endX = after < 0 ? CHART.width - CHART.right : (xOf(after - 1) + xOf(after)) / 2;
    const years = points.flatMap((point, index) => (index > 0 && point.period.slice(0, 4) !== points[index - 1].period.slice(0, 4) ? [index] : []));

    return (
        <svg className="capacity-chart" viewBox={`0 0 ${CHART.width} ${CHART.height}`} role="img"
            aria-label={`Real cases, the model's fit on the ${setup.unit}s it trained on and its forecasts for the ${setup.unit}s it is tested on, using ${fit.pastPeriods} past ${setup.unit}s`}>
            <rect x={splitX} y={CHART.top} width={endX - splitX} height={plotHeight} className="capacity-heldout" />
            {ticks.map(tick => (
                <g key={tick}>
                    <line x1={CHART.left} x2={CHART.width - CHART.right} y1={yOf(tick)} y2={yOf(tick)} className="capacity-grid" />
                    <text x={CHART.left - 6} y={yOf(tick) + 4} className="capacity-tick" textAnchor="end">{cases(tick)}</text>
                </g>
            ))}
            {years.map(index => (
                <text key={index} x={xOf(index)} y={CHART.height - 10} className="capacity-tick" textAnchor="middle">{points[index].period.slice(0, 4)}</text>
            ))}
            {parts.map(part => (
                <g key={part.part} className={`capacity-${part.part === 'test' ? 'test' : 'train'}`}>
                    <path d={area(part.xs, part.low, part.high)} className="capacity-band-wide" />
                    <path d={area(part.xs, part.midLow, part.midHigh)} className="capacity-band-mid" />
                    <polyline points={line(part.xs, part.median)} className="capacity-median" />
                </g>
            ))}
            <polyline points={line(points.map((_, index) => xOf(index)), points.map(point => yOf(point.actual)))} className="capacity-actual" />
            <line x1={splitX} x2={splitX} y1={CHART.top - 4} y2={CHART.top + plotHeight} className="capacity-split" />
            <text x={splitX - 8} y={CHART.top - 8} className="capacity-label" textAnchor="end">← trained on these years</text>
            {after < 0 ? (
                <text x={splitX + 8} y={CHART.top - 8} className="capacity-label">held out: never seen →</text>
            ) : (
                <>
                    <line x1={endX} x2={endX} y1={CHART.top - 4} y2={CHART.top + plotHeight} className="capacity-split" />
                    <text x={(splitX + endX) / 2} y={CHART.top - 8} className="capacity-label" textAnchor="middle">tested on</text>
                    <text x={(endX + CHART.width - CHART.right) / 2} y={CHART.top - 8} className="capacity-label" textAnchor="middle">trained on too</text>
                </>
            )}
        </svg>
    );
};

/** Typical miss on the training years and on the held-out year, for every choice on the slider. */
const ErrorCurves = ({ fits, leakFits = [], current, unit }: {
    fits: CapacityFit[];
    /** The same models when they also trained on periods after the ones they are tested on: a third, dashed line. */
    leakFits?: CapacityFit[];
    current: number; unit: string;
}) => {
    const errors = [...fits.flatMap(fit => [fit.trainError, fit.testError]), ...leakFits.map(fit => fit.testError)];
    const step = tickStep(Math.max(...errors) - Math.min(...errors), 4);
    const minValue = Math.max(0, Math.floor((Math.min(...errors) - step / 2) / step) * step);
    const maxValue = Math.max(...errors) + step / 4;
    const ticks = Array.from({ length: Math.floor((maxValue - minValue) / step) + 1 }, (_, index) => minValue + index * step);
    const plotWidth = CURVE.width - CURVE.left - CURVE.right;
    const plotHeight = CURVE.height - CURVE.top - CURVE.bottom;
    const xOf = (index: number) => CURVE.left + (index / Math.max(1, fits.length - 1)) * plotWidth;
    const yOf = (value: number) => CURVE.top + plotHeight - ((value - minValue) / (maxValue - minValue)) * plotHeight;
    const xs = fits.map((_, index) => xOf(index));
    const at = fits.findIndex(fit => fit.pastPeriods === current);
    const best = fits.reduce((bestIndex, fit, index) => (fit.testError < fits[bestIndex].testError ? index : bestIndex), 0);
    return (
        <svg className="capacity-curve" viewBox={`0 0 ${CURVE.width} ${CURVE.height}`} role="img" aria-label="Typical miss on the training years and on the held-out year, by number of past weeks used">
            {ticks.map(tick => (
                <g key={tick}>
                    <line x1={CURVE.left} x2={CURVE.width - CURVE.right} y1={yOf(tick)} y2={yOf(tick)} className="capacity-grid" />
                    <text x={CURVE.left - 6} y={yOf(tick) + 4} className="capacity-tick" textAnchor="end">{tick}</text>
                </g>
            ))}
            {fits.map((fit, index) => (
                (index % 2 === 0 || index === fits.length - 1) && (
                    <text key={fit.pastPeriods} x={xOf(index)} y={CURVE.height - 22} className="capacity-tick" textAnchor="middle">{fit.pastPeriods}</text>
                )
            ))}
            <text x={CURVE.left + plotWidth / 2} y={CURVE.height - 4} className="capacity-tick" textAnchor="middle">past {unit}s used</text>
            <line x1={xOf(best)} x2={xOf(best)} y1={CURVE.top} y2={CURVE.top + plotHeight} className="capacity-best" />
            <polyline points={line(xs, fits.map(fit => yOf(fit.trainError)))} className="capacity-curve-train" />
            <polyline points={line(xs, fits.map(fit => yOf(fit.testError)))} className="capacity-curve-test" />
            <text x={CURVE.width - CURVE.right} y={yOf(fits.at(-1)!.trainError) + 16} className="capacity-curve-label capacity-value-train" textAnchor="end">training</text>
            <text x={xOf(fits.length - 1) - 10} y={yOf(fits.at(-1)!.testError) + 4} className="capacity-curve-label capacity-value-test" textAnchor="end">held out</text>
            {leakFits.length === fits.length && (
                <>
                    <polyline points={line(xs, leakFits.map(fit => yOf(fit.testError)))} className="capacity-curve-leak" />
                    <text x={xOf(fits.length - 1) - 10} y={yOf(leakFits.at(-1)!.testError) - 8} className="capacity-curve-label capacity-value-leak" textAnchor="end">with later {unit}s</text>
                    {at >= 0 && <circle cx={xOf(at)} cy={yOf(leakFits[at].testError)} r={6} className="capacity-dot-leak" />}
                </>
            )}
            {at >= 0 && (
                <>
                    <circle cx={xOf(at)} cy={yOf(fits[at].trainError)} r={6} className="capacity-dot-train" />
                    <circle cx={xOf(at)} cy={yOf(fits[at].testError)} r={6} className="capacity-dot-test" />
                </>
            )}
        </svg>
    );
};

/**
 * One slider for how many past weeks (or months) the model uses. The chart shows the fit on the training years and
 * the forecasts for the held-out year, with their bands; the curves show the typical miss on both for every choice.
 * With `futureSwitch`, a switch shows data leakage: the model is tested on the first half of the last year only, and
 * also trains on the second half, which comes after. The curves then hold its typical miss (dashed) against that of
 * the model trained on the years before only, on the same periods: the leak hides the overfitting. With `yearEffect`
 * the model also learns one number per year (see `fitCapacity`), so the later periods tell it the level of the year
 * it is tested on.
 */
export const CapacitySlider = ({ data, initial = 4, futureSwitch = false, yearEffect = false }: {
    data: CaseSeries; initial?: number; futureSwitch?: boolean; yearEffect?: boolean;
}) => {
    const setup = useMemo(() => capacitySetup(data), [data]);
    const fits = useMemo(() => ('problem' in setup ? [] : setup.steps.map(step => fitCapacity(setup, step, undefined, { yearEffect }))), [setup, yearEffect]);
    // The first half of the last year, tested with and without the second half in the training data.
    const halves = useMemo(() => {
        if (!futureSwitch || 'problem' in setup) return { leak: [], honest: [] };
        const end = setup.testStart + Math.floor(setup.periodsPerYear / 2);
        return {
            leak: setup.steps.map(step => fitCapacity(setup, step, { end, trainAfter: true }, { yearEffect })),
            honest: setup.steps.map(step => fitCapacity(setup, step, { end, trainAfter: false }, { yearEffect })),
        };
    }, [setup, futureSwitch, yearEffect]);
    const [index, setIndex] = useState(() => Math.max(0, fits.findIndex(fit => fit.pastPeriods >= initial)));
    const [leak, setLeak] = useState(false);
    if ('problem' in setup || fits.length === 0) return <p className="muted">{'problem' in setup ? setup.problem : 'Too little data for this view.'}</p>;
    const at = Math.min(index, fits.length - 1);
    const fit = (leak ? halves.leak : fits)[at];
    const heldOutFrom = getPeriodNameFromId(setup.periods[setup.testStart]);

    return (
        <div className="capacity">
            <div className="capacity-controls">
                <label className="slider capacity-slider">
                    <span className="slider-label">Past {setup.unit}s used</span>
                    <input type="range" min={0} max={fits.length - 1} step={1} value={at}
                        onChange={event => setIndex(Number(event.target.value))} />
                    <span className="slider-value">{fit.pastPeriods} {fit.pastPeriods === 1 ? setup.unit : `${setup.unit}s`}</span>
                </label>
                {futureSwitch && (
                    <div className="segmented" role="group" aria-label="What the model trains on">
                        <button type="button" className={leak ? 'segment' : 'segment segment-on'} aria-pressed={!leak} onClick={() => setLeak(false)}>Backtest</button>
                        <button type="button" className={leak ? 'segment segment-on' : 'segment'} aria-pressed={leak} onClick={() => setLeak(true)}>Later {setup.unit}s in training</button>
                    </div>
                )}
            </div>
            <div className="capacity-body">
                <div>
                    <CapacityChart setup={setup} fit={fit} />
                    <ul className="capacity-legend">
                        <li><span className="swatch capacity-swatch-actual" />Real cases</li>
                        <li><span className="swatch capacity-swatch-train" />Fit on the training {leak ? 'data' : 'years'}</li>
                        <li><span className="swatch capacity-swatch-test" />Forecast, {CAPACITY_HORIZON} {setup.unit}s ahead</li>
                        <li><span className="swatch capacity-swatch-band" />Bands: 50% and 80% intervals</li>
                    </ul>
                </div>
                <div className="capacity-side">
                    <p className="capacity-side-title">Typical miss, in cases</p>
                    {leak
                        ? <ErrorCurves fits={halves.honest} leakFits={halves.leak} current={fit.pastPeriods} unit={setup.unit} />
                        : <ErrorCurves fits={fits} current={fit.pastPeriods} unit={setup.unit} />}
                    <dl className="capacity-numbers">
                        <div><dt className="capacity-value-train">{miss(fit.trainError)}</dt><dd>off on the training years</dd></div>
                        {leak
                            ? <div><dt className="capacity-value-leak">{miss(fit.testError)}</dt><dd>off on the {setup.unit}s it is tested on. Trained on the years before only: {miss(halves.honest[at].testError)}</dd></div>
                            : <div><dt className="capacity-value-test">{miss(fit.testError)}</dt><dd>off on the held-out year, from {heldOutFrom}</dd></div>}
                        <div><dt className={leak ? 'capacity-value-leak' : 'capacity-value-test'}>{percent(fit.testCoverage)}</dt><dd>of {leak ? 'those' : 'held-out'} {setup.unit}s inside the 80% band</dd></div>
                        <div><dt>{fit.parameters}</dt><dd>numbers learned from the data</dd></div>
                    </dl>
                </div>
            </div>
        </div>
    );
};
