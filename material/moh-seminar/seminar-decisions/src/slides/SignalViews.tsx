import './views.css';
import './signals.css';
import { useMemo, useState } from 'react';
import { buildPredictionSeries, UncertaintyAreaChart } from '@chap-blocks/ui';
import { i18n } from '@learning-material/deck';
import { chap } from '../chap-data';
import { exceedanceShare } from '../decisions';
import { longWeek, shortWeek } from './periods';

// Views of the latest forecast of the deck's snapshot against the levels of its signal policy: the province's
// possible values for each week (`signals` in chap-data.ts) and the thresholds Chap worked out for them.

const { policy, weeks } = chap.data.signals;

type LevelParams = (typeof policy.levels)[number]['threshold'];

const first = (value: number | number[] | null | undefined) => (Array.isArray(value) ? value[0] : value);

/** A level's threshold in words, from its parameters (`SeasonalParams` and `PercentileParams` in chap-core). */
export const describeThreshold = (params: LevelParams) => {
    if (params.type === 'seasonal') {
        const k = first('stdMultiplier' in params ? params.stdMultiplier : undefined) ?? 2;
        return i18n.t('average of the same week in earlier years + {{count}} standard deviations', {
            count: k,
            defaultValue: 'average of the same week in earlier years + {{count}} standard deviation',
            defaultValue_plural: 'average of the same week in earlier years + {{count}} standard deviations',
        });
    }
    const quantile = first('quantile' in params ? params.quantile : undefined) ?? 0.75;
    return i18n.t('{{percentile}}th percentile of the same week in earlier years', { percentile: Math.round(quantile * 100) });
};

export const LEVELS = policy.levels.map((level, index) => ({
    index,
    name: level.name,
    required: level.exceedanceThreshold,
    /** The threshold in words, in the language shown: read it while rendering. */
    get description() {
        return describeThreshold(level.threshold);
    },
}));

/** The weeks of the forecast that have a threshold at this level, with the probability of crossing it. */
export const weeksAt = (level: number) =>
    weeks.flatMap((week) => {
        const threshold = week.thresholds[level];
        if (threshold === null || threshold === undefined) return [];
        const above = week.values.filter(value => value > threshold).length;
        return [{ period: week.period, values: week.values, threshold, above, share: exceedanceShare(week.values, threshold) }];
    });

export const percent = (share: number) => `${Math.round(share * 100)}%`;

const LevelChips = ({ level, onChange }: { level: number; onChange: (level: number) => void }) => (
    <div className="chips" role="radiogroup" aria-label={i18n.t('Level of the signal policy')}>
        {LEVELS.map(item => (
            <button key={item.name} type="button" role="radio" aria-checked={item.index === level}
                className={item.index === level ? 'chip chip-on' : 'chip'} onClick={() => onChange(item.index)}>
                {item.name}
            </button>
        ))}
    </div>
);

/** The latest forecast with one dashed line per level of the signal policy, in the Modeling App's own chart. */
export const ForecastWithThresholds = () => {
    const { forecast } = chap.data;
    const series = useMemo(() => buildPredictionSeries(forecast.entries, new Map(), 'disease_cases', forecast.actualCases)[0], [forecast]);
    const lines = useMemo(() => LEVELS.map(level => ({
        label: `${level.name}: ${level.description}`,
        points: weeks.map(week => ({ period: week.period, value: week.thresholds[level.index] ?? null })),
    })), []);
    if (!series) return <p className="muted">{i18n.t('This presentation has no forecast saved from Chap.')}</p>;
    return (
        <div className="stack decision-view signal-view">
            <div className="signal-chart">
                <UncertaintyAreaChart series={series} predictionTargetName={i18n.t('Cases')} thresholdLines={lines} chartHeight={380} />
            </div>
            <p className="legend-line signal-legend">
                <span><span className="key key-observed" /> {i18n.t('reported cases (simulated)')}</span>
                <span><span className="key key-median" /> {i18n.t('median forecast, with the 50% and 80% bands')}</span>
                <span>
                    <span className="key key-threshold" />
                    {' '}
                    {LEVELS[1]
                        ? i18n.t('thresholds, lower line: {{lower}}, upper line: {{upper}}', { lower: LEVELS[0].name, upper: LEVELS[1].name })
                        : i18n.t('thresholds, lower line: {{lower}}', { lower: LEVELS[0]?.name ?? '' })}
                </span>
            </p>
        </div>
    );
};

const DOTS = { width: 900, height: 330, left: 30, right: 30, top: 44, bottom: 52, bins: 45 };

/** One week's possible values as dots along the case axis, with the threshold: count the dots to the right of it. */
export const ValuesAboveThreshold = () => {
    const [level, setLevel] = useState(0);
    const options = useMemo(() => weeksAt(level), [level]);
    // Start at the week most likely to cross the threshold, so there are dots on both sides of the line.
    const likeliest = useMemo(() => options.reduce((best, week, index) => (week.share > options[best].share ? index : best), 0), [options]);
    const [chosen, setChosen] = useState<string | null>(null);
    const week = options.find(item => item.period === chosen) ?? options[likeliest];
    if (!week) return <p className="muted">{i18n.t('Chap has no threshold for the weeks of this forecast.')}</p>;

    const max = Math.max(...week.values, week.threshold) * 1.08 || 1;
    const plotWidth = DOTS.width - DOTS.left - DOTS.right;
    const plotHeight = DOTS.height - DOTS.top - DOTS.bottom;
    const x = (value: number) => DOTS.left + (value / max) * plotWidth;
    const stacks = new Map<number, number>();
    const placed = week.values.map((value) => {
        const bin = Math.min(DOTS.bins - 1, Math.floor((value / max) * DOTS.bins));
        const height = stacks.get(bin) ?? 0;
        stacks.set(bin, height + 1);
        return { value, bin, height };
    });
    const tallest = Math.max(...stacks.values());
    const size = Math.min(plotWidth / DOTS.bins, plotHeight / tallest);
    const baseline = DOTS.height - DOTS.bottom;
    const ticks = Array.from({ length: 5 }, (_, index) => (max / 1.08) * (index / 4));
    const required = LEVELS[level].required;
    const raised = week.share >= required;
    return (
        <div className="stack decision-view signal-view">
            <div className="toolbar">
                <label className="decision-pick">
                    {i18n.t('Week')}
                    <select value={week.period} onChange={event => setChosen(event.target.value)}>
                        {options.map(item => <option key={item.period} value={item.period}>{longWeek(item.period)}</option>)}
                    </select>
                </label>
                <span className="decision-pick">{i18n.t('Level')} <LevelChips level={level} onChange={setLevel} /></span>
            </div>
            <div className="split split-wide">
                <div className="split-main">
                    <svg className="signal-svg" viewBox={`0 0 ${DOTS.width} ${DOTS.height}`} role="img"
                        aria-label={i18n.t('{{above}} of {{total}} possible values are above the threshold of {{threshold}} cases', { above: week.above, total: week.values.length, threshold: week.threshold })}>
                        <line className="axis" x1={DOTS.left} x2={DOTS.width - DOTS.right} y1={baseline} y2={baseline} />
                        {ticks.map(tick => (
                            <text key={tick} className="tick" x={x(tick)} y={baseline + 24} textAnchor="middle">{tick.toFixed(1)}</text>
                        ))}
                        <text className="tick" x={DOTS.width - DOTS.right} y={DOTS.height - 4} textAnchor="end">{i18n.t('cases in {{week}}', { week: longWeek(week.period) })}</text>
                        {placed.map((dot, index) => (
                            <circle key={index} className={dot.value > week.threshold ? 'dot-above' : 'dot-below'}
                                cx={DOTS.left + (dot.bin + 0.5) * (plotWidth / DOTS.bins)} cy={baseline - (dot.height + 0.5) * size} r={size * 0.42} />
                        ))}
                        <line className="threshold" x1={x(week.threshold)} x2={x(week.threshold)} y1={DOTS.top - 14} y2={baseline} />
                        <text className="label-strong" x={x(week.threshold)} y={DOTS.top - 22} textAnchor={x(week.threshold) > DOTS.width * 0.7 ? 'end' : 'start'}>
                            {i18n.t('threshold: {{threshold}} cases', { threshold: week.threshold })}
                        </text>
                    </svg>
                    <p className="legend-line signal-legend">
                        <span><span className="key key-below" /> {i18n.t('possible value at or below the threshold')}</span>
                        <span><span className="key key-above" /> {i18n.t('possible value above the threshold')}</span>
                    </p>
                </div>
                <div className="metric-column">
                    <div className="metric">
                        <span className="metric-value">{i18n.t('{{above}} of {{total}}', { above: week.above, total: week.values.length })}</span>
                        <span className="metric-label">{i18n.t('possible values are above the threshold')}</span>
                    </div>
                    <div className="metric">
                        <span className="metric-value">{percent(week.share)}</span>
                        <span className="metric-label">{i18n.t('probability that cases cross the threshold')}</span>
                    </div>
                    <div className="metric">
                        <span className={raised ? 'metric-label signal-raised' : 'metric-label'}>
                            {raised
                                ? i18n.t('A signal is raised: the level asks for {{required}}', { required: percent(required) })
                                : i18n.t('No signal: the level asks for {{required}}', { required: percent(required) })}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
};

const BARS = { width: 900, height: 340, left: 64, right: 16, top: 30, bottom: 44 };

/**
 * Every week of the forecast: the probability of crossing the level's threshold as a bar, and the required
 * probability as a line the participant moves. A bar that reaches the line raises a signal.
 */
export const SignalDemo = () => {
    const [level, setLevel] = useState(0);
    const policyValue = LEVELS[level].required;
    const [chosen, setChosen] = useState<number | null>(null);
    const required = chosen ?? policyValue;
    const options = useMemo(() => weeksAt(level), [level]);
    if (!options.length) return <p className="muted">{i18n.t('Chap has no threshold for the weeks of this forecast.')}</p>;
    const plotWidth = BARS.width - BARS.left - BARS.right;
    const plotHeight = BARS.height - BARS.top - BARS.bottom;
    const baseline = BARS.height - BARS.bottom;
    const y = (share: number) => baseline - share * plotHeight;
    const step = plotWidth / options.length;
    const raised = options.filter(week => week.share >= required);
    return (
        <div className="stack decision-view signal-view">
            <div className="toolbar">
                <span className="decision-pick">{i18n.t('Level')} <LevelChips level={level} onChange={(next) => { setLevel(next); setChosen(null); }} /></span>
                <label className="decision-pick">
                    {i18n.t('Required probability')}
                    <input type="range" min={5} max={95} step={5} value={Math.round(required * 100)}
                        onChange={event => setChosen(Number(event.target.value) / 100)} />
                    <output>{percent(required)}</output>
                </label>
                <button type="button" className="button" disabled={chosen === null || chosen === policyValue} onClick={() => setChosen(null)}>
                    {i18n.t('The policy’s value: {{value}}', { value: percent(policyValue) })}
                </button>
            </div>
            <div className="split split-wide">
                <div className="split-main">
                    <svg className="signal-svg" viewBox={`0 0 ${BARS.width} ${BARS.height}`} role="img"
                        aria-label={i18n.t('{{raised}} of {{total}} weeks raise a signal when the required probability is {{required}}', { raised: raised.length, total: options.length, required: percent(required) })}>
                        {[0, 0.25, 0.5, 0.75, 1].map(tick => (
                            <g key={tick}>
                                <line className={tick === 0 ? 'axis' : 'grid'} x1={BARS.left} x2={BARS.width - BARS.right} y1={y(tick)} y2={y(tick)} />
                                <text className="tick" x={BARS.left - 10} y={y(tick) + 6} textAnchor="end">{percent(tick)}</text>
                            </g>
                        ))}
                        {options.map((week, index) => {
                            const fires = week.share >= required;
                            const centre = BARS.left + (index + 0.5) * step;
                            return (
                                <g key={week.period}>
                                    <rect className={fires ? 'bar-signal' : 'bar'} x={centre - step * 0.32} width={step * 0.64}
                                        y={y(week.share)} height={Math.max(1, baseline - y(week.share))} />
                                    <text className={fires ? 'label-bad' : undefined} x={centre} y={y(week.share) - 8} textAnchor="middle">{percent(week.share)}</text>
                                    <text className="tick" x={centre} y={baseline + 26} textAnchor="middle">{shortWeek(week.period)}</text>
                                </g>
                            );
                        })}
                        <line className="required" x1={BARS.left} x2={BARS.width - BARS.right} y1={y(required)} y2={y(required)} />
                    </svg>
                    <p className="legend-line signal-legend">
                        <span><span className="key key-below" /> {i18n.t('probability of crossing the threshold')}</span>
                        <span><span className="key key-required" /> {i18n.t('required probability')}</span>
                        <span><span className="key key-above" /> {i18n.t('week that raises a signal')}</span>
                    </p>
                </div>
                <div className="metric-column">
                    <div className="metric">
                        <span className={raised.length ? 'metric-value signal-raised' : 'metric-value'}>{i18n.t('{{raised}} of {{total}}', { raised: raised.length, total: options.length })}</span>
                        <span className="metric-label">{i18n.t('weeks raise a signal at the level “{{level}}”', { level: LEVELS[level].name })}</span>
                    </div>
                    <div className="metric">
                        <span className="metric-label">{i18n.t('Threshold of this level')}</span>
                        <p>{i18n.t('The {{threshold}}.', { threshold: LEVELS[level].description })}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};
