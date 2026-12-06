import './winnerNextYear.css';
import { useMemo, useState } from 'react';
import { Heading, i18n, N_, Points, rich, type Slide } from '@learning-material/deck';
import { metricName } from '@learning-material/teaching';
import { BenchmarkTable, type BenchmarkTableRun } from '@chap-blocks/ui/tables';
import { OptimizationDirection, type MetricInfo } from '@chap-blocks/api';
import { comparePeriodIds } from '@learning-material/data';
import { chap } from '../chap-data';
import saved from './baselineBiasThailand.json';

// Part 3: 21 configurations of one baseline model, differing only in a fixed shift of every forecast up or down, ranked
// on one year of Thailand's monthly dengue cases per province, then on the next year. From the team's
// validation-evaluation research (scripts/baseline_config_sweep.py, 2026-11-17): chap-models/configurable_baseline_model
// (Chap's seasonal shift persistence with `log_bias` added in log(1 + cases) space, `spread_factor` 1), retrained every
// month and forecasting one month ahead; `scores` are the mean CRPS on log values per calendar year and configuration.

const { biases, years, scores } = saved;
const NO_SHIFT = biases.indexOf(0);
const FIRST_DEFAULT_YEAR = 2021;
const ROWS_SHOWN = 8;

/** How much higher or lower the shift makes every forecast, as a name (translated). */
const shiftName = (bias: number) => {
    if (bias === 0) return i18n.t('Baseline, no shift');
    const percent = Math.round((Math.exp(bias) - 1) * 100);
    return percent > 0
        ? i18n.t('Baseline, {{percent}}% higher', { percent: Math.abs(percent) })
        : i18n.t('Baseline, {{percent}}% lower', { percent: Math.abs(percent) });
};

const percent = (share: number) => `${Math.abs(share * 100).toFixed(1)}%`;

/** For a year: which configuration wins, by how much over no shift, and how it does the next year. */
const yearResult = (index: number) => {
    const now = scores[index];
    const next = scores[index + 1];
    const winner = now.indexOf(Math.min(...now));
    return {
        winner,
        gain: 1 - now[winner] / now[NO_SHIFT],
        nextGain: 1 - next[winner] / next[NO_SHIFT],
        nextRank: [...next].sort((a, b) => a - b).indexOf(next[winner]) + 1,
    };
};

const metric = (id: string, year: number): MetricInfo => ({
    id,
    displayName: `${i18n.t(metricName('crps_log1p'))}, ${year}`,
    sortOrder: 0,
    isSelected: true,
    optimizationDirection: OptimizationDirection.MINIMIZE,
    comparisonOp: 'skill_ratio',
});

const WinnerNextYear = ({ step }: { step: number }) => {
    const [yearIndex, setYearIndex] = useState(years.indexOf(FIRST_DEFAULT_YEAR));
    const year = years[yearIndex];
    const result = yearResult(yearIndex);

    // The table shows the best of the year only, so the rows are large enough to read; no shift is always among them.
    const runs = useMemo<BenchmarkTableRun[]>(() => {
        const best = biases.map((_, index) => index)
            .sort((a, b) => scores[yearIndex][a] - scores[yearIndex][b])
            .slice(0, ROWS_SHOWN);
        if (!best.includes(NO_SHIFT)) best[best.length - 1] = NO_SHIFT;
        return best.map(index => {
            const now = scores[yearIndex][index];
            const next = scores[yearIndex + 1][index];
            return {
                id: index,
                name: shiftName(biases[index]),
                aggregateMetrics: { year: now, next },
                // Chap's skill ratio: positive means better than the reference.
                comparison: { year: 1 - now / scores[yearIndex][NO_SHIFT], next: 1 - next / scores[yearIndex + 1][NO_SHIFT] },
            };
        });
    }, [yearIndex]);
    const metrics = useMemo(() => [metric('year', year), metric('next', year + 1)], [year]);

    // Over all pairs of years: how often a shifted configuration won, and how often it still beat no shift the next year.
    const shiftedWins = years.slice(0, -1).map((_, index) => yearResult(index)).filter(item => item.winner !== NO_SHIFT);
    const stillBetter = shiftedWins.filter(item => item.nextGain > 0).length;
    const hidden = (at: number) => (step < at ? 'reveal-hidden' : undefined);
    // Step 1 shows one pair of years first: every configuration on it, and its winner. Step 2 adds every winner; the
    // pair's configurations stay coloured.
    const example = years[years.length - 2];
    const shown = (year: number) => step >= 2 || (step === 1 && year === example);
    // Step 1's two sentences, each whole: the winner on the year, and how it did the year after.
    const shifted = result.winner !== NO_SHIFT;
    const bestIn = shifted
        ? i18n.t('Best in {{year}}: <strong>{{name}}</strong>, {{gain}} better than no shift.', { year, name: shiftName(biases[result.winner]), gain: percent(result.gain) })
        : i18n.t('Best in {{year}}: <strong>{{name}}</strong>.', { year, name: shiftName(biases[result.winner]) });
    const after = { year: year + 1, rank: result.nextRank, models: biases.length, gain: percent(result.nextGain) };
    const better = result.nextGain >= 0;
    const yearAfter = result.nextRank === 1
        ? !shifted
            ? i18n.t('In {{year}}: the best again.', after)
            : better ? i18n.t('In {{year}}: the best again, {{gain}} better.', after) : i18n.t('In {{year}}: the best again, {{gain}} worse.', after)
        : !shifted
            ? i18n.t('In {{year}}: number <strong>{{rank}}</strong> of {{models}}.', after)
            : better
                ? i18n.t('In {{year}}: number <strong>{{rank}}</strong> of {{models}}, {{gain}} better.', after)
                : i18n.t('In {{year}}: number <strong>{{rank}}</strong> of {{models}}, {{gain}} worse.', after);

    return (
        <div className="wn-layout">
            <div className="wn-table">
                <div className="wn-controls">
                    <label>
                        <span>{rich(i18n.t('Evaluation on <strong>{{year}}</strong>', { year }))}</span>
                        <input type="range" min={0} max={years.length - 2} step={1} value={yearIndex} aria-valuetext={String(year)} onChange={event => setYearIndex(Number(event.target.value))} />
                    </label>
                </div>
                <BenchmarkTable
                    key={year}
                    runs={runs}
                    metricIds={['year', 'next']}
                    metrics={metrics}
                    reference={{ name: shiftName(0), runId: NO_SHIFT }}
                    showVersion={false}
                    initialSorting={[{ id: 'metric:year', desc: false }]}
                />
            </div>
            <div className="wn-text wn-text-large">
                <p>{i18n.t('{{models}} models (shifted variants of one baseline model), each shifting every forecast a little up or down. The table shows the best {{shown}} in {{year}}.', { models: biases.length, shown: runs.length, year })}</p>
                <p>{i18n.t('Green is better than no shift, red is worse.')}</p>
                <p className={hidden(1)} aria-hidden={step < 1 || undefined}>
                    {rich(bestIn)}
                    {' '}{rich(yearAfter)}
                </p>
                <p className={`wn-summary ${hidden(2) ?? ''}`} aria-hidden={step < 2 || undefined}>
                    {rich(i18n.t(
                        'A shifted model won in {{won}} of {{years}} years. The next year it beat no shift in only <strong>{{stillBetter}}</strong>. The winner was mostly lucky.',
                        { won: shiftedWins.length, years: years.length - 1, stillBetter },
                    ))}
                </p>
            </div>
        </div>
    );
};

// --- The experiment ----------------------------------------------------------------------------------------------

/** The shift as a share of the forecast: -0.14 for 14% lower. */
const shiftShare = (bias: number) => Math.exp(bias) - 1;

const SHIFT_PLOT = { width: 600, height: 400, left: 44, right: 112, top: 30, bottom: 34 };

/**
 * What a shift does, with forecasts made on Chap: the median forecast of the baseline model, and of two configurations
 * of it with every forecast shifted up and down, after the cases the models saw. The cases are simulated and weekly;
 * the experiment itself is on Thailand's monthly cases.
 */
const ShiftPlot = ({ shifted }: { shifted: boolean }) => {
    const { configurations, reported, splitPeriod } = chap.data.shiftedBaseline;
    const before = reported.filter(item => comparePeriodIds(item.period, splitPeriod) < 0);
    const periods = [...before.map(item => item.period), ...configurations[0].median.map(item => item.period)];
    const { width, height, left, right, top, bottom } = SHIFT_PLOT;
    const top5 = Math.ceil(Math.max(...before.map(item => item.value ?? 0), ...configurations.flatMap(item => item.median.map(point => point.value))) / 5) * 5;
    const xOf = (period: string) => left + ((periods.indexOf(period) + 0.5) / periods.length) * (width - left - right);
    const yOf = (value: number) => top + (1 - value / top5) * (height - top - bottom);
    const path = (points: { period: string; value: number | null }[]) => points.filter(point => point.value != null).map(point => `${xOf(point.period)},${yOf(point.value ?? 0)}`).join(' ');
    const splitX = (xOf(before[before.length - 1].period) + xOf(configurations[0].median[0].period)) / 2;
    const week = (period: string) => `W${period.split('W')[1]}`;
    const label = (bias: number) => {
        const percent = Math.abs(Math.round(shiftShare(bias) * 100));
        return bias === 0 ? i18n.t('Baseline model') : bias > 0 ? i18n.t('{{percent}}% higher', { percent }) : i18n.t('{{percent}}% lower', { percent });
    };
    return (
        <figure className="wn-shift">
            <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={i18n.t('The median forecast of the baseline model, and of the same model with every forecast shifted up and shifted down')}>
                {Array.from({ length: top5 / 5 + 1 }, (_, index) => index * 5).map(value => (
                    <g key={value}>
                        <line x1={left} x2={width - right} y1={yOf(value)} y2={yOf(value)} className="wn-gridline" />
                        <text x={left - 8} y={yOf(value) + 4} textAnchor="end" className="wn-axis">{value}</text>
                    </g>
                ))}
                <text x={left - 36} y={top - 14} className="wn-axis">{i18n.t('cases')}</text>
                {[periods[0], configurations[0].median[0].period, periods[periods.length - 1]].map(period => (
                    <text key={period} x={xOf(period)} y={height - bottom + 20} textAnchor="middle" className="wn-axis">{week(period)}</text>
                ))}
                <line x1={splitX} x2={splitX} y1={top - 6} y2={height - bottom} className="wn-diagonal" />
                <text x={splitX - 8} y={top - 12} textAnchor="end" className="wn-axis">{i18n.t('← reported cases')}</text>
                <text x={splitX + 8} y={top - 12} className="wn-axis">{i18n.t('forecast →')}</text>
                <polyline points={path(before)} className="wn-shift-reported" />
                {configurations.map(item => {
                    const last = item.median[item.median.length - 1];
                    const className = item.logBias === 0 ? 'wn-shift-baseline' : `wn-shift-shifted${shifted ? '' : ' reveal-hidden'}`;
                    return (
                        <g key={item.model} className={className} aria-hidden={(item.logBias !== 0 && !shifted) || undefined}>
                            <polyline points={path(item.median)} />
                            <text x={xOf(last.period) + 10} y={yOf(last.value) + 5}>{label(item.logBias)}</text>
                        </g>
                    );
                })}
            </svg>
            <figcaption className="muted">
                {i18n.t('Median forecasts made on Chap for one province, {{weeks}} weeks ahead. The cases are simulated and weekly; the experiment uses Thailand’s monthly cases.', { weeks: configurations[0].median.length })}
            </figcaption>
        </figure>
    );
};

const EXPERIMENT_ITEMS = [
    N_('<strong>The baseline model</strong> is seasonal shift persistence, the baseline model from Session 1.'),
    N_('<strong>We make 20 other models by shifting this baseline model:</strong> the same model with every forecast moved a fixed percentage up or down.'),
    N_('<strong>{{configurations}} configurations:</strong> one with no shift, and {{shifted}} shifted, from {{lower}}% lower to {{higher}}% higher. A shift uses no new data.'),
    N_('<strong>The experiment:</strong> evaluate all {{configurations}} on one year, pick the best, and see how that pick does the year after. Repeat for every year from {{first}} to {{last}}.'),
];
/** The numbers in the items. */
const EXPERIMENT_VALUES = {
    configurations: biases.length,
    shifted: biases.length - 1,
    lower: Math.round(-shiftShare(biases[0]) * 100),
    higher: Math.round(shiftShare(biases[biases.length - 1]) * 100),
    first: years[0],
    last: years[years.length - 2],
};

export const winnerExperiment: Slide = {
    title: N_('An experiment with 21 different models'),
    part: 2,
    steps: EXPERIMENT_ITEMS.length - 1,
    content: ({ step }) => (
        <>
            <Heading
                title={i18n.t('An experiment with 21 different models')}
                lede={i18n.t('Monthly dengue cases per province in Thailand, forecast one month ahead.')}
            />
            <div className="wn-experiment">
                <Points items={EXPERIMENT_ITEMS.map(item => rich(i18n.t(item, EXPERIMENT_VALUES)))} step={step} />
                <ShiftPlot shifted={step >= 1} />
            </div>
        </>
    ),
};

export const winnerNextYear: Slide = {
    title: N_('The best model, one year later'),
    part: 2,
    steps: 2,
    content: ({ step }) => (
        <>
            <Heading
                title={i18n.t('The best model, one year later')}
                lede={i18n.t('Evaluate many configurations on one year, pick the best, and see how it does the year after. Monthly dengue cases per province in Thailand, one month ahead.')}
            />
            <WinnerNextYear step={step} />
        </>
    ),
};

// --- Every year at once ------------------------------------------------------------------------------------------

const PLOT = { width: 620, height: 420, left: 84, right: 24, top: 16, bottom: 56 };
const X_RANGE = [-0.14, 0.06];
const Y_RANGE = [-0.14, 0.06];
const signed = (share: number) => `${share > 0 ? '+' : share < 0 ? '−' : ''}${percent(share)}`;

/**
 * Every configuration in every year: its gain over the baseline model (no shift) on that year (validation) and on the
 * next year (test), with each year's winner marked. Configurations far worse than the baseline model fall outside the plot.
 */
const GainScatter = ({ step }: { step: number }) => {
    const points = years.slice(0, -1).map((year, index) => ({ year, ...yearResult(index) }));
    const all = years.slice(0, -1).flatMap((year, index) => biases.map((bias, config) => ({
        key: `${year}:${bias}`,
        year,
        gain: 1 - scores[index][config] / scores[index][NO_SHIFT],
        nextGain: 1 - scores[index + 1][config] / scores[index + 1][NO_SHIFT],
    })));
    const outside = all.filter(point => point.gain < X_RANGE[0] || point.nextGain < Y_RANGE[0]).length;
    const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
    // Every year's winner, the baseline model included when it won: how it did the year after.
    const nextMean = mean(points.map(point => point.nextGain));
    const { width, height, left, right, top, bottom } = PLOT;
    const xOf = (share: number) => left + ((share - X_RANGE[0]) / (X_RANGE[1] - X_RANGE[0])) * (width - left - right);
    const yOf = (share: number) => top + ((Y_RANGE[1] - share) / (Y_RANGE[1] - Y_RANGE[0])) * (height - top - bottom);
    const xTicks = [-0.12, -0.08, -0.04, 0, 0.04];
    const yTicks = [-0.12, -0.08, -0.04, 0, 0.04];
    const hidden = (at: number) => (step < at ? 'reveal-hidden' : undefined);
    // Step 1 shows one pair of years first: every configuration on it, and its winner. Step 2 adds every winner; the
    // pair's configurations stay coloured.
    const example = years[years.length - 2];
    const shown = (year: number) => step >= 2 || (step === 1 && year === example);
    return (
        <div className="wn-layout">
            <svg className="wn-scatter" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={i18n.t("Every configuration's gain over the baseline model on one year and on the next year, with each year's winner marked")}>
                <clipPath id="wn-plot-clip">
                    <rect x={left} y={top} width={width - left - right} height={height - top - bottom} />
                </clipPath>
                {xTicks.map(tick => (
                    <g key={tick}>
                        <line x1={xOf(tick)} x2={xOf(tick)} y1={top} y2={height - bottom} className={tick === 0 ? 'wn-zero' : 'wn-gridline'} />
                        <text x={xOf(tick)} y={height - bottom + 18} textAnchor="middle" className="wn-axis">{signed(tick)}</text>
                    </g>
                ))}
                {yTicks.map(tick => (
                    <g key={tick}>
                        <line x1={left} x2={width - right} y1={yOf(tick)} y2={yOf(tick)} className={tick === 0 ? 'wn-zero' : 'wn-gridline'} />
                        <text x={left - 8} y={yOf(tick) + 4} textAnchor="end" className="wn-axis">{signed(tick)}</text>
                    </g>
                ))}
                <line x1={xOf(X_RANGE[0])} x2={xOf(0.06)} y1={yOf(X_RANGE[0])} y2={yOf(0.06)} className="wn-diagonal" />
                <text x={left + (width - left - right) / 2} y={height - 14} textAnchor="middle" className="wn-axis-title">{i18n.t('How much better than the baseline model, on one year')}</text>
                <text transform={`translate(14 ${top + (height - top - bottom) / 2}) rotate(-90)`} textAnchor="middle" className="wn-axis-title">
                    {rich(
                        i18n.t('<line1>How much better than the baseline model,</line1><line2>the year after</line2>'),
                        { line1: <tspan x={0} />, line2: <tspan x={0} dy={17} /> },
                    )}
                </text>
                <g clipPath="url(#wn-plot-clip)">
                    {all.map(point => <circle key={point.key} cx={xOf(point.gain)} cy={yOf(point.nextGain)} r={3.5} className="wn-point-all" />)}
                    {step >= 1 && all.filter(point => point.year === example).map(point => (
                        <circle key={point.key} cx={xOf(point.gain)} cy={yOf(point.nextGain)} r={4.5} className="wn-point-example" />
                    ))}
                </g>
                {points.map(point => (
                    <circle key={point.year} cx={xOf(point.gain)} cy={yOf(point.nextGain)} r={6} className={`wn-point${point.winner === NO_SHIFT ? ' wn-point-none' : ''}${shown(point.year) ? '' : ' reveal-hidden'}`}>
                        <title>{point.winner === NO_SHIFT
                            ? i18n.t('{{year}}: the baseline model was best', { year: point.year })
                            : i18n.t('Picked on {{year}}: {{name}}, {{gain}} against the baseline model. On {{nextYear}}: {{nextGain}}', {
                                year: point.year, name: shiftName(biases[point.winner]), gain: signed(point.gain), nextYear: point.year + 1, nextGain: signed(point.nextGain),
                            })}</title>
                    </circle>
                ))}
                {points.filter(point => point.nextGain < -0.08).map(point => (
                    <text key={point.year} x={xOf(point.gain) + 10} y={yOf(point.nextGain) + 4} className={`wn-axis${shown(point.year) ? '' : ' reveal-hidden'}`}>{point.year} → {point.year + 1}</text>
                ))}
            </svg>
            <div className="wn-text">
                <Points step={step} items={[
                    i18n.t('Most configured models do worse than the baseline model, in both years: most dots are down and to the left.'),
                    i18n.t('The pink dots are every configuration on {{year}} and {{nextYear}}. The large one is {{year}}’s winner, the one furthest to the right.', { year: example, nextYear: example + 1 }),
                    i18n.t('The large dots are each year’s winners. In the validation year they are, by definition, at least as good as the baseline model.'),
                    nextMean < 0
                        ? rich(i18n.t('The year after, the winners do <strong>{{gain}} worse</strong> than the baseline model on average.', { gain: percent(Math.abs(nextMean)) }))
                        : rich(i18n.t('The year after, the winners do <strong>{{gain}} better</strong> than the baseline model on average.', { gain: percent(Math.abs(nextMean)) })),
                ]} />
                <p className="wn-note">{i18n.t('Each small dot is one configured model on one year. Thailand, {{first}} to {{last}}. {{outside}} dots far worse than the baseline model are outside the plot.', { first: years[0], last: years[years.length - 1], outside })}</p>
            </div>
        </div>
    );
};

export const winnerGainScatter: Slide = {
    title: N_('Every year’s winner, the year after'),
    part: 2,
    steps: 3,
    content: ({ step }) => (
        <>
            <Heading
                title={i18n.t('Every year’s winner, the year after')}
                lede={i18n.t('How every configuration did against the baseline model on one year, and on the next year. Then the same for the configuration picked as the best each year.')}
            />
            <GainScatter step={step} />
        </>
    ),
};
