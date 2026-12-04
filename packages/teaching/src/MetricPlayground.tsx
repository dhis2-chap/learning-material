import './teaching.css';
import './metrics.css';
import { useState, type ReactNode } from 'react';
import type { Quantiles } from './baselines';
import { crps as quantileCrps, metricById, stretchBand, winkler, winklerParts, type Metric, type MetricId } from './metrics';

// The "try it" picture of the metric guides: one forecast on a number line, the real value to move, and the score for
// every place it could land. Kept apart from MetricViews.tsx (which draws Chap's charts) so that it can also be used
// for a prediction from a regression: `RegressionMetricPlayground` and `ErrorsPlayground` below.

/** A labelled range input. */
export const Slider = ({ label, value, min, max, step, onChange, display }: {
    label: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void; display: string;
}) => (
    <label className="slider">
        <span className="slider-label">{label}</span>
        <input type="range" min={min} max={max} step={step} value={value} onChange={event => onChange(Number(event.target.value))} />
        <span className="slider-value">{display}</span>
    </label>
);

export const AXIS_MAX = 300;
const WIDTH = 640;
const PAD = 24;
const xOf = (cases: number, max = AXIS_MAX) => PAD + (Math.min(cases, max) / max) * (WIDTH - 2 * PAD);

/**
 * A prediction from a regression instead of Chap's made-up forecast month: the value on the line with the ranges
 * the model gives around it, in the unit of the outcome. The scores are on that unit, not on log(1 + cases), and the
 * Winkler score and "inside" are for the wider range (10–90%, said to hold 80% of the outcomes).
 */
export interface RegressionSetting {
    /** The prediction: the value on the line as `median`, the 80% range as `quantile_low`/`_high`, the 50% range as `quantile_mid_low`/`_mid_high`. */
    forecast: Quantiles;
    /** The number line runs from 0 to this. */
    axisMax: number;
    ticks: number[];
    /** Decimals shown. */
    digits: number;
    /** What the numbers are, after a value: "per 1,000". */
    unit: string;
    /** Where the real value starts. */
    observed: number;
    /** CRPS of the prediction when it has a formula; otherwise it is worked out from the five values drawn. */
    crps?: (forecast: Quantiles, observed: number) => number;
}
/** The share of the outcomes left outside the wider range, as the Winkler score counts it. */
const OUTER_ALPHA = 0.2;

/** What one prediction scores in the regression setting. */
const regressionPoint = (metric: Metric, setting: RegressionSetting) => (forecast: Quantiles, observed: number) => {
    if (metric.id === 'crps_log1p') return (setting.crps ?? quantileCrps)(forecast, observed);
    if (metric.id === 'winkler_score_25_75_log1p') return winkler(forecast.quantile_low, forecast.quantile_high, observed, OUTER_ALPHA);
    return metric.point(forecast, observed);
};

/** The forecast as a number line: light band 10–90%, dark band 25–75%, middle line, and the real value. */
export const NumberLine = ({ forecast, observed, metric, setting }: { forecast: Quantiles; observed: number; metric: Metric; setting?: RegressionSetting }) => {
    const y = 34;
    const max = setting?.axisMax ?? AXIS_MAX;
    const at = (value: number) => xOf(value, max);
    const inside = observed >= forecast.quantile_low && observed <= forecast.quantile_high;
    const showMiss = metric.id === 'mae' || metric.id === 'rmse' || metric.id === 'mape';
    const miss = Math.round(Math.abs(observed - forecast.median));
    const showWinkler = metric.id === 'winkler_score_25_75_log1p';
    // The Winkler score is for the dark band in Chap, and for the wider range in the regression setting.
    const [low, high] = setting ? [forecast.quantile_low, forecast.quantile_high] : [forecast.quantile_mid_low, forecast.quantile_mid_high];
    const edge = observed > high ? high : low;
    const outsideMiddle = observed > high || observed < low;
    const focus = showWinkler ? ' band-focus' : '';
    return (
        <svg className="number-line" viewBox={`0 0 ${WIDTH} 96`} role="img" aria-label={setting ? 'The prediction and the real value on a line' : 'The forecast and the real value on a line of case counts'}>
            <rect x={at(forecast.quantile_low)} y={y - 14} width={at(forecast.quantile_high) - at(forecast.quantile_low)} height={28}
                className={metric.id === 'coverage_10_90' ? (inside ? 'band-light band-hit' : 'band-light band-miss') : `band-light${setting ? focus : ''}`} />
            <rect x={at(forecast.quantile_mid_low)} y={y - 14} width={at(forecast.quantile_mid_high) - at(forecast.quantile_mid_low)} height={28}
                className={`band-dark${setting ? '' : focus}`} />
            <line x1={at(forecast.median)} x2={at(forecast.median)} y1={y - 20} y2={y + 20} className="median-line" />
            {showMiss && <line x1={at(forecast.median)} x2={at(observed)} y1={y + 26} y2={y + 26} className="miss-line" />}
            {showMiss && !setting && miss > 0 && (
                <text x={Math.min(Math.max((at(forecast.median) + at(observed)) / 2, PAD + 40), WIDTH - PAD - 40)} y={y + 41} className="miss-text" textAnchor="middle">
                    {miss} cases off
                </text>
            )}
            {showMiss && setting && Math.abs(observed - forecast.median) > 0 && (
                <text x={Math.min(Math.max((at(forecast.median) + at(observed)) / 2, PAD + 40), WIDTH - PAD - 40)} y={y + 41} className="miss-text" textAnchor="middle">
                    {Math.abs(observed - forecast.median).toFixed(setting.digits)} off
                </text>
            )}
            {showWinkler && outsideMiddle && <line x1={at(edge)} x2={at(observed)} y1={y + 26} y2={y + 26} className="penalty-line" />}
            <circle cx={at(observed)} cy={y} r={7} className="observed-dot" />
            <line x1={PAD} x2={WIDTH - PAD} y1={78} y2={78} className="axis" />
            {(setting?.ticks ?? [0, 50, 100, 150, 200, 250, 300]).map(tick => (
                <text key={tick} x={at(tick)} y={92} className="tick" textAnchor="middle">{tick}</text>
            ))}
        </svg>
    );
};

/** The score for every possible real value, with the current one marked. */
export const ScoreCurve = ({ forecast, observed, metric, setting }: { forecast: Quantiles; observed: number; metric: Metric; setting?: RegressionSetting }) => {
    const height = 130;
    const cap = metric.id === 'mape' ? 150 : Infinity;
    const max = setting?.axisMax ?? AXIS_MAX;
    const point = setting ? regressionPoint(metric, setting) : metric.point;
    const at = (value: number) => xOf(value, max);
    const xs = Array.from({ length: 151 }, (_, i) => (i * max) / 150);
    const values = xs.map(x => Math.min(cap, point(forecast, x)));
    const finite = values.filter(Number.isFinite);
    const top = Math.max(...finite, metric.goal === 'target' ? 1 : 0) || 1;
    const yOf = (value: number) => 10 + (1 - value / top) * (height - 30);
    const path = xs
        .map((x, i) => (Number.isFinite(values[i]) ? `${at(x)},${yOf(values[i])}` : null))
        .filter(Boolean)
        .join(' ');
    const current = Math.min(cap, point(forecast, observed));
    return (
        <svg className="score-curve" viewBox={`0 0 ${WIDTH} ${height}`} role="img" aria-label={`${metric.name} for every possible real value`}>
            <line x1={PAD} x2={WIDTH - PAD} y1={yOf(0)} y2={yOf(0)} className="axis" />
            <polyline points={path} className="curve" />
            {Number.isFinite(current) && <circle cx={at(observed)} cy={yOf(current)} r={6} className="observed-dot" />}
            <text x={PAD} y={height - 4} className="tick">{metric.goal === 'target' ? '0 = outside' : '0 = perfect'}</text>
            <text x={WIDTH - PAD} y={height - 4} className="tick" textAnchor="end">
                {metric.goal === 'target' ? (setting ? '1 = inside the 80% range' : '1 = inside the light band') : metric.id === 'mape' ? 'capped at 150% here' : 'higher = worse'}
            </text>
        </svg>
    );
};

// ---------------------------------------------------------------------------------------------------------------
// The same playground for a prediction from a regression.

const REGRESSION_NAMES: Partial<Record<MetricId, string>> = {
    mae: 'The absolute error',
    rmse: 'The absolute error',
    coverage_10_90: 'The 80% range',
    winkler_score_25_75_log1p: 'The Winkler score of the 80% range',
    crps_log1p: 'CRPS',
};

const explainRegression = (metric: Metric, forecast: Quantiles, observed: number, setting: RegressionSetting): ReactNode => {
    const show = (value: number) => value.toFixed(setting.digits);
    const miss = show(Math.abs(observed - forecast.median));
    switch (metric.id) {
        case 'coverage_10_90':
            return observed >= forecast.quantile_low && observed <= forecast.quantile_high
                ? <>The real value is inside the 80% range ({show(forecast.quantile_low)} to {show(forecast.quantile_high)}). Over many predictions, about 80% should be.</>
                : <>The real value is outside the 80% range ({show(forecast.quantile_low)} to {show(forecast.quantile_high)}). Over many predictions, about 20% should be.</>;
        case 'winkler_score_25_75_log1p': {
            const parts = winklerParts(forecast.quantile_low, forecast.quantile_high, observed, OUTER_ALPHA);
            return <>Width of the 80% range: <strong>{show(parts.width)}</strong>. {parts.penalty > 0
                ? <>The real value is outside it, so add 10 × the distance: <strong>+{show(parts.penalty)}</strong>.</>
                : <>The real value is inside it, so nothing is added.</>}</>;
        }
        case 'crps_log1p':
            return <>Low when the real value lands where the prediction put most of its weight, and when that weight is not spread wide. With no range at all, the score would be the absolute error: <strong>{miss}</strong>.</>;
        default:
            return <>The line said <strong>{show(forecast.median)}</strong>; the real value is <strong>{show(observed)}</strong>. The error is <strong>{miss}</strong>. The ranges play no part.</>;
    }
};

/** Drag the real value (and the width of the ranges) and watch one metric score a single prediction from a regression. */
export const RegressionMetricPlayground = ({ metric: id, setting }: { metric: MetricId; setting: RegressionSetting }) => {
    const metric = metricById(id);
    const [observed, setObserved] = useState(setting.observed);
    const [factor, setFactor] = useState(1);
    const forecast = stretchBand(setting.forecast, factor);
    const value = regressionPoint(metric, setting)(forecast, observed);
    const step = 1 / 10 ** setting.digits;
    return (
        <div className="split split-wide metric-playground">
            <div className="split-main">
                <NumberLine forecast={forecast} observed={observed} metric={metric} setting={setting} />
                <ScoreCurve forecast={forecast} observed={observed} metric={metric} setting={setting} />
                <Slider label="The real value" value={observed} min={0} max={setting.axisMax} step={step} onChange={setObserved} display={`${observed.toFixed(setting.digits)} ${setting.unit}`} />
                <Slider label="Width of the ranges" value={factor} min={0.25} max={2} step={0.05} onChange={setFactor} display={`${factor.toFixed(2)}×`} />
            </div>
            <div className="metric-column">
                <div className="metric">
                    <span className="metric-value">{metric.goal === 'target' ? (value ? 'Inside' : 'Outside') : value.toFixed(setting.digits)}</span>
                    <span className="metric-label">{REGRESSION_NAMES[metric.id] ?? metric.name} for this prediction, {setting.unit}</span>
                    <p>{explainRegression(metric, forecast, observed, setting)}</p>
                </div>
                <p className="legend-line">
                    <span className="key key-light" /> 80% range <span className="key key-dark" /> 50% range <span className="key key-median" /> the value on the line <span className="key key-observed" /> real value
                    {(metric.id === 'mae' || metric.id === 'rmse') && <><span className="key key-miss" /> the error: from the line to the real value</>}
                    {metric.id === 'winkler_score_25_75_log1p' && <><span className="key key-miss" /> distance outside the 80% range</>}
                </p>
            </div>
        </div>
    );
};

/** The errors of a regression (without their sign), with the last one yours to change: MAE moves a little, RMSE a lot. */
export const ErrorsPlayground = ({ errors, max, digits = 1, unit }: { errors: number[]; max: number; digits?: number; unit: string }) => {
    const [last, setLast] = useState(errors[errors.length - 1]);
    const all = [...errors.slice(0, -1), last];
    const mae = all.reduce((sum, value) => sum + value, 0) / all.length;
    const rmse = Math.sqrt(all.reduce((sum, value) => sum + value * value, 0) / all.length);
    return (
        <div className="split split-wide">
            <div className="split-main">
                <div className="misses" role="img" aria-label="The size of each error of the regression">
                    {all.map((value, index) => (
                        <div key={index} className="miss-column">
                            <span className={index === all.length - 1 ? 'miss-bar miss-bar-big' : 'miss-bar'} style={{ height: `${(value / max) * 100}%` }} />
                            <span className="miss-label">{value.toFixed(digits)}</span>
                        </div>
                    ))}
                </div>
                <p className="muted">The size of each error of the line, {unit}, without its sign. The last one is the largest: change it.</p>
                <Slider label="The largest error" value={last} min={0} max={max} step={1 / 10 ** digits} onChange={setLast} display={`${last.toFixed(digits)} ${unit}`} />
            </div>
            <div className="metric-column">
                <div className="metric">
                    <span className="metric-value">{mae.toFixed(digits)}</span>
                    <span className="metric-label">MAE: plain average of the errors</span>
                </div>
                <div className="metric">
                    <span className="metric-value">{rmse.toFixed(digits)}</span>
                    <span className="metric-label">RMSE: square, average, square root</span>
                    <p>The further the largest error is from the others, the more RMSE rises above MAE.</p>
                </div>
            </div>
        </div>
    );
};
