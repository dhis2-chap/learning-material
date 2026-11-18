import './winnerNextYear.css';
import { useMemo, useState } from 'react';
import { Heading, type Slide } from '@learning-material/deck';
import { metricName } from '@learning-material/teaching';
import { BenchmarkTable, type BenchmarkTableRun } from '@chap-blocks/ui/tables';
import { OptimizationDirection, type MetricInfo } from '@chap-blocks/api';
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

/** How much higher or lower the shift makes every forecast, as a name. */
const shiftName = (bias: number) => {
    if (bias === 0) return 'Baseline, no shift';
    const percent = Math.round((Math.exp(bias) - 1) * 100);
    return `Baseline, ${Math.abs(percent)}% ${percent > 0 ? 'higher' : 'lower'}`;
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
    displayName: `${metricName('crps_log1p')}, ${year}`,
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

    return (
        <div className="wn-layout">
            <div className="wn-table">
                <div className="wn-controls">
                    <label>
                        Benchmark on
                        <select value={yearIndex} onChange={event => setYearIndex(Number(event.target.value))}>
                            {years.slice(0, -1).map((item, index) => <option key={item} value={index}>{item}</option>)}
                        </select>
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
                <p>{biases.length} configurations of one baseline model, each shifting every forecast a little up or down. The table shows the best {runs.length} in {year}.</p>
                <p>Green is better than no shift, red is worse.</p>
                <p className={hidden(1)} aria-hidden={step < 1 || undefined}>
                    Best in {year}: <strong>{shiftName(biases[result.winner])}</strong>
                    {result.winner !== NO_SHIFT && <>, {percent(result.gain)} better than no shift</>}.
                    {' '}In {year + 1}: {result.nextRank === 1 ? 'the best again' : <>number <strong>{result.nextRank}</strong> of {biases.length}</>}
                    {result.winner !== NO_SHIFT && <>, {percent(result.nextGain)} {result.nextGain >= 0 ? 'better' : 'worse'}</>}.
                </p>
                <p className={`wn-summary ${hidden(2) ?? ''}`} aria-hidden={step < 2 || undefined}>
                    A shifted configuration won in {shiftedWins.length} of {years.length - 1} years. The next year it beat no
                    shift in only <strong>{stillBetter}</strong>. The winner was mostly lucky.
                </p>
            </div>
        </div>
    );
};

export const winnerNextYear: Slide = {
    title: 'The best configuration, one year later',
    part: 2,
    steps: 2,
    content: ({ step }) => (
        <>
            <Heading
                title="The best configuration, one year later"
                lede="Benchmark many configurations on one year, pick the best, and see how it does the year after. Monthly dengue cases per province in Thailand, one month ahead."
            />
            <WinnerNextYear step={step} />
        </>
    ),
};

// --- Every year at once ------------------------------------------------------------------------------------------

const PLOT = { width: 620, height: 420, left: 64, right: 24, top: 16, bottom: 56 };
const X_RANGE = [-0.01, 0.06];
const Y_RANGE = [-0.14, 0.06];
const signed = (share: number) => `${share > 0 ? '+' : share < 0 ? '−' : ''}${percent(share)}`;

/** One point per year: the winner's gain over no shift on that year (validation) and on the next year (test). */
const GainScatter = ({ step }: { step: number }) => {
    const points = years.slice(0, -1).map((year, index) => ({ year, ...yearResult(index) }));
    const shifted = points.filter(point => point.winner !== NO_SHIFT);
    const unshifted = points.length - shifted.length;
    const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
    const { width, height, left, right, top, bottom } = PLOT;
    const xOf = (share: number) => left + ((share - X_RANGE[0]) / (X_RANGE[1] - X_RANGE[0])) * (width - left - right);
    const yOf = (share: number) => top + ((Y_RANGE[1] - share) / (Y_RANGE[1] - Y_RANGE[0])) * (height - top - bottom);
    const xTicks = [0, 0.02, 0.04, 0.06];
    const yTicks = [-0.12, -0.08, -0.04, 0, 0.04];
    const hidden = (at: number) => (step < at ? 'reveal-hidden' : undefined);
    return (
        <div className="wn-layout">
            <svg className="wn-scatter" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="For each year, the winning configuration's gain over no shift on that year and on the next year">
                <rect x={xOf(X_RANGE[0])} y={yOf(0)} width={xOf(X_RANGE[1]) - xOf(X_RANGE[0])} height={yOf(Y_RANGE[0]) - yOf(0)} className="wn-worse-zone" />
                {xTicks.map(tick => (
                    <g key={tick}>
                        <line x1={xOf(tick)} x2={xOf(tick)} y1={top} y2={height - bottom} className="wn-gridline" />
                        <text x={xOf(tick)} y={height - bottom + 18} textAnchor="middle" className="wn-axis">{signed(tick)}</text>
                    </g>
                ))}
                {yTicks.map(tick => (
                    <g key={tick}>
                        <line x1={left} x2={width - right} y1={yOf(tick)} y2={yOf(tick)} className={tick === 0 ? 'wn-zero' : 'wn-gridline'} />
                        <text x={left - 8} y={yOf(tick) + 4} textAnchor="end" className="wn-axis">{signed(tick)}</text>
                    </g>
                ))}
                <line x1={xOf(0)} x2={xOf(0.06)} y1={yOf(0)} y2={yOf(0.06)} className="wn-diagonal" />
                <text x={xOf(0.034)} y={yOf(0.034) - 8} textAnchor="end" className="wn-axis">Kept its gain</text>
                <text x={width - right - 6} y={yOf(0) + 18} textAnchor="end" className="wn-axis">Worse than no shift the next year</text>
                <text x={left + (width - left - right) / 2} y={height - 14} textAnchor="middle" className="wn-axis-title">Better than no shift in the year it was picked on</text>
                <text transform={`translate(16 ${top + (height - top - bottom) / 2}) rotate(-90)`} textAnchor="middle" className="wn-axis-title">Better than no shift the next year</text>
                {points.map(point => (
                    <circle key={point.year} cx={xOf(point.gain)} cy={yOf(point.nextGain)} r={6} className={point.winner === NO_SHIFT ? 'wn-point wn-point-none' : 'wn-point'}>
                        <title>{point.winner === NO_SHIFT
                            ? `${point.year}: no shift was best`
                            : `Picked on ${point.year}: ${shiftName(biases[point.winner])}, ${signed(point.gain)} against no shift. On ${point.year + 1}: ${signed(point.nextGain)}`}</title>
                    </circle>
                ))}
                {points.filter(point => point.nextGain < -0.08).map(point => (
                    <text key={point.year} x={xOf(point.gain) + 10} y={yOf(point.nextGain) + 4} className="wn-axis">{point.year} → {point.year + 1}</text>
                ))}
            </svg>
            <div className="wn-text">
                <p>Each point is one year: benchmark the 21 configurations on it, pick the best, and score that pick on the next year. Thailand, {years[0]} to {years[years.length - 1]}.</p>
                <p className={hidden(1)} aria-hidden={step < 1 || undefined}>
                    In {unshifted} years no shift was best (the point at zero). In the other {shifted.length}, the pick was on average <strong>{percent(mean(shifted.map(point => point.gain)))} better</strong> than no shift in its own year,
                    and <strong>{percent(Math.abs(mean(shifted.map(point => point.nextGain))))} {mean(shifted.map(point => point.nextGain)) < 0 ? 'worse' : 'better'}</strong> the year after.
                </p>
                <p className={`wn-summary ${hidden(1) ?? ''}`} aria-hidden={step < 1 || undefined}>
                    How much the winner beat the baseline in validation says almost nothing about how it does next.
                </p>
            </div>
        </div>
    );
};

export const winnerGainScatter: Slide = {
    title: 'Every year’s winner, the year after',
    part: 2,
    steps: 1,
    content: ({ step }) => (
        <>
            <Heading
                title="Every year’s winner, the year after"
                lede="The gain over the baseline on the year the configuration was picked on, against its gain on the next year."
            />
            <GainScatter step={step} />
        </>
    ),
};
