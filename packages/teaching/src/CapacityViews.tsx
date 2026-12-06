import './metrics.css';
import './capacity.css';
import { useMemo, useState } from 'react';
import { getPeriodNameFromId } from '@chap-blocks/ui';
import type { CaseSeries } from '@learning-material/data';
import { i18n } from '@learning-material/deck';
import { CAPACITY_HORIZON, capacityGrid, capacitySetup, fitCapacity, type CapacityFit, type CapacityGrid, type CapacitySetup, type CapacitySplitFit } from './capacity';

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
/** The text for weekly data or the one for monthly data: each is a whole sentence, so it can be translated. */
const byUnit = (unit: string, week: string, month: string) => (unit === 'week' ? week : month);

/**
 * Real cases, the fit on the last two training years and the forecasts for the held-out periods, each with its bands.
 * The grey box is what the model is tested on. When the fit has periods after it that the model also trained on
 * (`fitCapacity`'s `trainAfter`), they are outside the box, with the fit drawn on them like on the training years.
 */
const CapacityChart = ({ setup, fit, height = CHART.height }: { setup: CapacitySetup; fit: CapacityFit; height?: number }) => {
    const firstHeldOut = fit.points.find(point => point.part !== 'train')?.period ?? setup.periods[setup.testStart];
    const shownFrom = setup.periods[Math.max(0, setup.periods.indexOf(firstHeldOut) - setup.periodsPerYear * 2)];
    const points = fit.points.filter(point => point.period >= shownFrom);
    const maxValue = Math.max(...points.map(point => point.actual), ...points.map(point => Math.min(point.high, point.actual * 3 + 10))) * 1.05;
    const step = tickStep(maxValue, 4);
    const ticks = Array.from({ length: Math.floor(maxValue / step) + 1 }, (_, index) => index * step);
    const plotWidth = CHART.width - CHART.left - CHART.right;
    const plotHeight = height - CHART.top - CHART.bottom;
    const xOf = (index: number) => CHART.left + (index / Math.max(1, points.length - 1)) * plotWidth;
    const yOf = (value: number) => CHART.top + plotHeight - (Math.min(value, maxValue) / maxValue) * plotHeight;
    const parts = (['train', 'validation', 'test', 'after'] as const).map(part => {
        const indices = points.flatMap((point, index) => (point.part === part ? [index] : []));
        const pick = (key: 'median' | 'low' | 'midLow' | 'midHigh' | 'high') => indices.map(index => yOf(points[index][key]));
        const xs = indices.map(xOf);
        return { part, xs, median: pick('median'), low: pick('low'), midLow: pick('midLow'), midHigh: pick('midHigh'), high: pick('high') };
    }).filter(part => part.xs.length > 0);
    const between = (index: number) => (xOf(index - 1) + xOf(index)) / 2;
    const validation = points.findIndex(point => point.part === 'validation');
    const test = points.findIndex(point => point.part === 'test');
    const split = validation >= 0 ? validation : test;
    const splitX = between(split);
    const testX = between(test);
    const after = points.findIndex(point => point.part === 'after');
    const endX = after < 0 ? CHART.width - CHART.right : (xOf(after - 1) + xOf(after)) / 2;
    const years = points.flatMap((point, index) => (index > 0 && point.period.slice(0, 4) !== points[index - 1].period.slice(0, 4) ? [index] : []));

    return (
        <svg className="capacity-chart" viewBox={`0 0 ${CHART.width} ${height}`} role="img"
            aria-label={byUnit(
                setup.unit,
                i18n.t("Real cases, the model's fit on the weeks it trained on and its forecasts for the weeks it is tested on, using {{periods}} past weeks", { periods: fit.pastPeriods }),
                i18n.t("Real cases, the model's fit on the months it trained on and its forecasts for the months it is tested on, using {{periods}} past months", { periods: fit.pastPeriods }),
            )}>
            <rect x={splitX} y={CHART.top} width={endX - splitX} height={plotHeight} className="capacity-heldout" />
            {ticks.map(tick => (
                <g key={tick}>
                    <line x1={CHART.left} x2={CHART.width - CHART.right} y1={yOf(tick)} y2={yOf(tick)} className="capacity-grid" />
                    <text x={CHART.left - 6} y={yOf(tick) + 4} className="capacity-tick" textAnchor="end">{cases(tick)}</text>
                </g>
            ))}
            {years.map(index => (
                <text key={index} x={xOf(index)} y={height - 10} className="capacity-tick" textAnchor="middle">{points[index].period.slice(0, 4)}</text>
            ))}
            {parts.map(part => (
                <g key={part.part} className={`capacity-${part.part === 'after' ? 'train' : part.part}`}>
                    <path d={area(part.xs, part.low, part.high)} className="capacity-band-wide" />
                    <path d={area(part.xs, part.midLow, part.midHigh)} className="capacity-band-mid" />
                    <polyline points={line(part.xs, part.median)} className="capacity-median" />
                </g>
            ))}
            <polyline points={line(points.map((_, index) => xOf(index)), points.map(point => yOf(point.actual)))} className="capacity-actual" />
            <line x1={splitX} x2={splitX} y1={CHART.top - 4} y2={CHART.top + plotHeight} className="capacity-split" />
            <text x={splitX - 8} y={CHART.top - 8} className="capacity-label" textAnchor="end">{i18n.t('← trained on these years')}</text>
            {validation >= 0 ? (
                <>
                    <line x1={testX} x2={testX} y1={CHART.top - 4} y2={CHART.top + plotHeight} className="capacity-split" />
                    <text x={(splitX + testX) / 2} y={CHART.top - 8} className="capacity-label" textAnchor="middle">{i18n.t('validation')}</text>
                    <text x={(testX + endX) / 2} y={CHART.top - 8} className="capacity-label" textAnchor="middle">{i18n.t('test')}</text>
                </>
            ) : after < 0 ? (
                <text x={splitX + 8} y={CHART.top - 8} className="capacity-label">{i18n.t('held out: never seen →')}</text>
            ) : (
                <>
                    <line x1={endX} x2={endX} y1={CHART.top - 4} y2={CHART.top + plotHeight} className="capacity-split" />
                    <text x={(splitX + endX) / 2} y={CHART.top - 8} className="capacity-label" textAnchor="middle">{i18n.t('tested on')}</text>
                    <text x={(endX + CHART.width - CHART.right) / 2} y={CHART.top - 8} className="capacity-label" textAnchor="middle">{i18n.t('trained on too')}</text>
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
        <svg className="capacity-curve" viewBox={`0 0 ${CURVE.width} ${CURVE.height}`} role="img" aria-label={i18n.t('Typical miss on the training years and on the held-out year, by number of past weeks used')}>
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
            <text x={CURVE.left + plotWidth / 2} y={CURVE.height - 4} className="capacity-tick" textAnchor="middle">{byUnit(unit, i18n.t('past weeks used'), i18n.t('past months used'))}</text>
            <line x1={xOf(best)} x2={xOf(best)} y1={CURVE.top} y2={CURVE.top + plotHeight} className="capacity-best" />
            <polyline points={line(xs, fits.map(fit => yOf(fit.trainError)))} className="capacity-curve-train" />
            <polyline points={line(xs, fits.map(fit => yOf(fit.testError)))} className="capacity-curve-test" />
            <text x={CURVE.width - CURVE.right} y={yOf(fits.at(-1)!.trainError) + 16} className="capacity-curve-label capacity-value-train" textAnchor="end">{i18n.t('training')}</text>
            <text x={xOf(fits.length - 1) - 10} y={yOf(fits.at(-1)!.testError) + 4} className="capacity-curve-label capacity-value-test" textAnchor="end">{i18n.t('held out')}</text>
            {leakFits.length === fits.length && (
                <>
                    <polyline points={line(xs, leakFits.map(fit => yOf(fit.testError)))} className="capacity-curve-leak" />
                    <text x={xOf(fits.length - 1) - 10} y={yOf(leakFits.at(-1)!.testError) - 8} className="capacity-curve-label capacity-value-leak" textAnchor="end">{byUnit(unit, i18n.t('with later weeks'), i18n.t('with later months'))}</text>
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
    if ('problem' in setup || fits.length === 0) return <p className="muted">{'problem' in setup ? i18n.t(setup.problem) : i18n.t('Too little data for this view.')}</p>;
    const at = Math.min(index, fits.length - 1);
    const fit = (leak ? halves.leak : fits)[at];
    const heldOutFrom = getPeriodNameFromId(setup.periods[setup.testStart]);

    return (
        <div className="capacity">
            <div className="capacity-controls">
                <label className="slider capacity-slider">
                    <span className="slider-label">{byUnit(setup.unit, i18n.t('Past weeks used'), i18n.t('Past months used'))}</span>
                    <input type="range" min={0} max={fits.length - 1} step={1} value={at}
                        onChange={event => setIndex(Number(event.target.value))} />
                    <span className="slider-value">
                        {byUnit(
                            setup.unit,
                            i18n.t('{{count}} weeks', { count: fit.pastPeriods, defaultValue: '{{count}} week', defaultValue_plural: '{{count}} weeks' }),
                            i18n.t('{{count}} months', { count: fit.pastPeriods, defaultValue: '{{count}} month', defaultValue_plural: '{{count}} months' }),
                        )}
                    </span>
                </label>
                {futureSwitch && (
                    <div className="segmented" role="group" aria-label={i18n.t('What the model trains on')}>
                        <button type="button" className={leak ? 'segment' : 'segment segment-on'} aria-pressed={!leak} onClick={() => setLeak(false)}>{i18n.t('Backtest')}</button>
                        <button type="button" className={leak ? 'segment segment-on' : 'segment'} aria-pressed={leak} onClick={() => setLeak(true)}>{byUnit(setup.unit, i18n.t('Later weeks in training'), i18n.t('Later months in training'))}</button>
                    </div>
                )}
            </div>
            <div className="capacity-body">
                <div>
                    <CapacityChart setup={setup} fit={fit} />
                    <ul className="capacity-legend">
                        <li><span className="swatch capacity-swatch-actual" />{i18n.t('Real cases')}</li>
                        <li><span className="swatch capacity-swatch-train" />{leak ? i18n.t('Fit on the training data') : i18n.t('Fit on the training years')}</li>
                        <li>
                            <span className="swatch capacity-swatch-test" />
                            {byUnit(
                                setup.unit,
                                i18n.t('Forecast, {{periods}} weeks ahead', { periods: CAPACITY_HORIZON }),
                                i18n.t('Forecast, {{periods}} months ahead', { periods: CAPACITY_HORIZON }),
                            )}
                        </li>
                        <li><span className="swatch capacity-swatch-band" />{i18n.t('Bands: 50% and 80% intervals')}</li>
                    </ul>
                </div>
                <div className="capacity-side">
                    <p className="capacity-side-title">{i18n.t('Typical miss, in cases')}</p>
                    {leak
                        ? <ErrorCurves fits={halves.honest} leakFits={halves.leak} current={fit.pastPeriods} unit={setup.unit} />
                        : <ErrorCurves fits={fits} current={fit.pastPeriods} unit={setup.unit} />}
                    <dl className="capacity-numbers">
                        <div><dt className="capacity-value-train">{miss(fit.trainError)}</dt><dd>{i18n.t('off on the training years')}</dd></div>
                        {leak
                            ? (
                                <div>
                                    <dt className="capacity-value-leak">{miss(fit.testError)}</dt>
                                    <dd>
                                        {byUnit(
                                            setup.unit,
                                            i18n.t('off on the weeks it is tested on. Trained on the years before only: {{miss}}', { miss: miss(halves.honest[at].testError) }),
                                            i18n.t('off on the months it is tested on. Trained on the years before only: {{miss}}', { miss: miss(halves.honest[at].testError) }),
                                        )}
                                    </dd>
                                </div>
                            )
                            : <div><dt className="capacity-value-test">{miss(fit.testError)}</dt><dd>{i18n.t('off on the held-out year, from {{heldOutFrom}}', { heldOutFrom })}</dd></div>}
                        <div>
                            <dt className={leak ? 'capacity-value-leak' : 'capacity-value-test'}>{percent(fit.testCoverage)}</dt>
                            <dd>
                                {leak
                                    ? byUnit(setup.unit, i18n.t('of those weeks inside the 80% band'), i18n.t('of those months inside the 80% band'))
                                    : byUnit(setup.unit, i18n.t('of held-out weeks inside the 80% band'), i18n.t('of held-out months inside the 80% band'))}
                            </dd>
                        </div>
                        <div><dt>{fit.parameters}</dt><dd>{i18n.t('numbers learned from the data')}</dd></div>
                    </dl>
                </div>
            </div>
        </div>
    );
};

const HEAT = { width: 560, height: 168, left: 30, right: 8, top: 6, bottom: 34 };
/** Light to dark: the tenth of settings with the smallest miss on that year to the tenth with the largest. */
const HEAT_STEPS = ['#f3f6fb', '#dfe8f5', '#c6d6ee', '#a9c3e6', '#88abdc', '#6590cd', '#4474bb', '#2a5aa4', '#163f80', '#0b2a5e'];

/** Colours each miss by its rank among all the settings' misses on the same year, so both maps use every step. */
const rankScale = (misses: number[]) => {
    const sorted = [...misses].sort((a, b) => a - b);
    return (value: number) => {
        const below = sorted.findIndex(miss => miss >= value);
        return HEAT_STEPS[Math.min(HEAT_STEPS.length - 1, Math.floor((below / sorted.length) * HEAT_STEPS.length))];
    };
};

interface GridCell { row: number; column: number }

/**
 * One heatmap: the typical miss on one year for every pair of settings. Darker is a larger miss, ranked among the
 * settings on that year, so the two maps show where the good settings are rather than how hard each year was. A ring marks the pick on validation, a star the best on the test year, and an outline the
 * cell shown in the chart.
 */
const MissHeatmap = ({ grid, value, label, scale, picked, best, selected, onSelect, unit }: {
    grid: CapacityGrid;
    value: (fit: CapacitySplitFit) => number;
    label: string;
    scale: (miss: number) => string;
    picked: GridCell; best: GridCell; selected: GridCell;
    onSelect: (cell: GridCell) => void;
    unit: string;
}) => {
    const plotWidth = HEAT.width - HEAT.left - HEAT.right;
    const plotHeight = HEAT.height - HEAT.top - HEAT.bottom;
    const cellWidth = plotWidth / grid.steps.length;
    const cellHeight = plotHeight / grid.penalties.length;
    // The strongest penalty at the top.
    const xOf = (column: number) => HEAT.left + column * cellWidth;
    const yOf = (row: number) => HEAT.top + (grid.penalties.length - 1 - row) * cellHeight;
    const centre = ({ row, column }: GridCell) => ({ x: xOf(column) + cellWidth / 2, y: yOf(row) + cellHeight / 2 });
    const ring = centre(picked);
    const star = centre(best);
    return (
        <svg className="capacity-heat" viewBox={`0 0 ${HEAT.width} ${HEAT.height}`} role="img"
            aria-label={byUnit(
                unit,
                i18n.t('Typical miss on {{year}} for every number of past weeks and ridge penalty', { year: label }),
                i18n.t('Typical miss on {{year}} for every number of past months and ridge penalty', { year: label }),
            )}>
            {grid.fits.map((row, rowIndex) => row.map((fit, column) => (
                <rect key={`${rowIndex}-${column}`} x={xOf(column) + 1} y={yOf(rowIndex) + 1} width={cellWidth - 2} height={cellHeight - 2} rx={2}
                    fill={scale(value(fit))} className="capacity-heat-cell" onClick={() => onSelect({ row: rowIndex, column })}>
                    <title>
                        {byUnit(
                            unit,
                            i18n.t('Penalty {{penalty}}, {{periods}} past weeks: off by {{miss}} on {{year}}', { penalty: grid.penalties[rowIndex], periods: grid.steps[column], miss: miss(value(fit)), year: label }),
                            i18n.t('Penalty {{penalty}}, {{periods}} past months: off by {{miss}} on {{year}}', { penalty: grid.penalties[rowIndex], periods: grid.steps[column], miss: miss(value(fit)), year: label }),
                        )}
                    </title>
                </rect>
            )))}
            <rect x={xOf(selected.column)} y={yOf(selected.row)} width={cellWidth} height={cellHeight} rx={3} className="capacity-heat-selected" />
            <circle cx={ring.x} cy={ring.y} r={Math.min(cellWidth, cellHeight) / 2 - 3} className="capacity-heat-pick" />
            <text x={star.x} y={star.y + 5} textAnchor="middle" className="capacity-heat-best">★</text>
            {grid.penalties.map((penalty, row) => (
                <text key={penalty} x={HEAT.left - 6} y={yOf(row) + cellHeight / 2 + 4} className="capacity-tick" textAnchor="end">{penalty}</text>
            ))}
            {grid.steps.map((step, column) => (
                (grid.steps.length - 1 - column) % 2 === 0 && (
                    <text key={step} x={xOf(column) + cellWidth / 2} y={HEAT.top + plotHeight + 14} className="capacity-tick" textAnchor="middle">{step}</text>
                )
            ))}
            <text x={HEAT.left + plotWidth / 2} y={HEAT.height - 6} className="capacity-tick" textAnchor="middle">{byUnit(unit, i18n.t('past weeks used'), i18n.t('past months used'))}</text>
        </svg>
    );
};

/**
 * Two settings for the same model, with a train, validation and test split: how many past weeks (or months) it uses
 * and its ridge penalty, how strongly their numbers are pulled towards zero. Two heatmaps hold the typical miss on
 * the validation year and on the test year for every pair. The pick on validation (ring) is often not the best on the
 * test year (star): among many pairs, the one that looks best on one year was partly lucky. A cell shows its forecast
 * in the chart.
 */
export const CapacityGridView = ({ data }: { data: CaseSeries }) => {
    const setup = useMemo(() => capacitySetup(data), [data]);
    const grid = useMemo(() => ('problem' in setup ? null : capacityGrid(setup)), [setup]);
    const cells = useMemo(() => (grid ? grid.fits.flatMap((row, rowIndex) => row.map((fit, column) => ({ row: rowIndex, column, fit }))) : []), [grid]);
    const lowest = (key: 'validationError' | 'testError') => cells.reduce((best, cell) => (cell.fit[key] < best.fit[key] ? cell : best), cells[0]);
    const picked = cells.length > 0 ? lowest('validationError') : undefined;
    const best = cells.length > 0 ? lowest('testError') : undefined;
    const [chosen, setChosen] = useState<GridCell | undefined>(undefined);
    if ('problem' in setup) return <p className="muted">{i18n.t(setup.problem)}</p>;
    if (!grid || !picked || !best) return <p className="muted">{i18n.t('This view needs at least five years of data: three to train on, one to validate on and one to test on.')}</p>;
    const selected = chosen ?? picked;
    const fit = grid.fits[selected.row][selected.column];
    const validationScale = rankScale(cells.map(cell => cell.fit.validationError));
    const testScale = rankScale(cells.map(cell => cell.fit.testError));
    const year = (start: number) => setup.periods[start].slice(0, 4);
    const validationYear = year(setup.testStart - setup.periodsPerYear);
    const testYear = year(setup.testStart);
    const settings = (cell: GridCell) => {
        const count = grid.steps[cell.column];
        const penalty = grid.penalties[cell.row];
        return byUnit(
            setup.unit,
            i18n.t('{{count}} past weeks, penalty {{penalty}}', { count, penalty, defaultValue: '{{count}} past week, penalty {{penalty}}', defaultValue_plural: '{{count}} past weeks, penalty {{penalty}}' }),
            i18n.t('{{count}} past months, penalty {{penalty}}', { count, penalty, defaultValue: '{{count}} past month, penalty {{penalty}}', defaultValue_plural: '{{count}} past months, penalty {{penalty}}' }),
        );
    };
    const same = picked.row === best.row && picked.column === best.column;
    const heat = { grid, picked, best, selected, onSelect: setChosen, unit: setup.unit };

    return (
        <div className="capacity capacity-grid">
            <div className="capacity-heats">
                <div>
                    <p className="capacity-side-title capacity-value-validation">{i18n.t('Validation: typical miss on {{year}}', { year: validationYear })}</p>
                    <MissHeatmap {...heat} scale={validationScale} value={item => item.validationError} label={validationYear} />
                </div>
                <div>
                    <p className="capacity-side-title capacity-value-test">{i18n.t('Test: typical miss on {{year}}', { year: testYear })}</p>
                    <MissHeatmap {...heat} scale={testScale} value={item => item.testError} label={testYear} />
                </div>
            </div>
            <ul className="capacity-legend">
                <li>
                    {byUnit(
                        setup.unit,
                        i18n.t('Rows: ridge penalty, how strongly the model is held back from leaning on any one past week. Darker: a larger miss than the other settings on that year.'),
                        i18n.t('Rows: ridge penalty, how strongly the model is held back from leaning on any one past month. Darker: a larger miss than the other settings on that year.'),
                    )}
                </li>
                <li>
                    <span className="capacity-key-ring" />
                    {i18n.t('Pick on validation: {{settings}}, off by {{validationMiss}} on {{validationYear}} and {{testMiss}} on {{testYear}}', {
                        settings: settings(picked),
                        validationMiss: miss(picked.fit.validationError),
                        validationYear,
                        testMiss: miss(picked.fit.testError),
                        testYear,
                    })}
                </li>
                {!same && (
                    <li>
                        <span className="capacity-key-star">★</span>
                        {i18n.t('Best on test: {{settings}}, off by {{testMiss}} on {{testYear}}', { settings: settings(best), testMiss: miss(best.fit.testError), testYear })}
                    </li>
                )}
            </ul>
            <div className="capacity-grid-detail">
                <CapacityChart setup={setup} fit={fit} height={200} />
                <dl className="capacity-numbers">
                    <div><dt className="capacity-value-train">{miss(fit.trainError)}</dt><dd>{i18n.t('off on the training years')}</dd></div>
                    <div><dt className="capacity-value-validation">{miss(fit.validationError)}</dt><dd>{i18n.t('off on {{year}}, validation', { year: validationYear })}</dd></div>
                    <div><dt className="capacity-value-test">{miss(fit.testError)}</dt><dd>{i18n.t('off on {{year}}, test', { year: testYear })}</dd></div>
                    <p className="capacity-pick">{i18n.t('Chart: {{settings}}. Click a square to see another.', { settings: settings(selected) })}</p>
                </dl>
            </div>
        </div>
    );
};
