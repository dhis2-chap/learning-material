import './modelPool.css';
import { useState } from 'react';
import { Heading, type Slide } from '@learning-material/deck';
import { COUNTRIES, type Country } from './validationResults.data';
import saved from './modelPoolSelection.json';

// Part 3: benchmark more and more real models on one year, pick the best, and score it on the next year. From the
// team's validation-evaluation research (scripts/model_pool_selection.py, 2026-11-17): seven models per country, the
// six of validationResults.data.ts plus Chap's seasonal shift persistence baseline, which is in every benchmark and is
// what the others are compared with. Every subset of the other six is a benchmark, for every pair of consecutive years.
// Monthly dengue cases per province, retrained every month, one month ahead, CRPS on log values. Skill is Chap's skill
// ratio, 1 - score / baseline score. Each box is the 5th, 25th, 50th, 75th and 95th percentile over the benchmarks.

type Stats = number[]; // [p5, q1, median, q3, p95]
type Row = { n: number; benchmarks: number; worse: number; next: Stats; overstated: Stats };
const data = saved.countries as Record<Country, { firstYear: number; lastYear: number; yearPairs: number; byN: Row[] }>;

const PLOT = { width: 420, height: 300, left: 52, right: 12, top: 12, bottom: 44 };

const signed = (share: number) => {
    const rounded = Math.round(share * 100);
    return `${rounded > 0 ? '+' : rounded < 0 ? '−' : ''}${Math.abs(rounded)}%`;
};
const percent = (share: number) => `${Math.round(Math.abs(share) * 100)}%`;

/** One box per number of models: the middle half as a box, the median as a line, whiskers from 5% to 95%. */
const BoxPlot = ({ rows, pick, range, ticks, label }: {
    rows: Row[]; pick: (row: Row) => Stats; range: [number, number]; ticks: number[]; label: string;
}) => {
    const { width, height, left, right, top, bottom } = PLOT;
    const step = (width - left - right) / rows.length;
    const xOf = (index: number) => left + step * (index + 0.5);
    const yOf = (share: number) => top + ((range[1] - share) / (range[1] - range[0])) * (height - top - bottom);
    const half = Math.min(18, step * 0.32);
    return (
        <svg className="mp-plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
            {ticks.map(tick => (
                <g key={tick}>
                    <line x1={left} x2={width - right} y1={yOf(tick)} y2={yOf(tick)} className={tick === 0 ? 'mp-zero' : 'mp-gridline'} />
                    <text x={left - 8} y={yOf(tick) + 4} textAnchor="end" className="mp-axis">{signed(tick)}</text>
                </g>
            ))}
            {rows.map((row, index) => {
                const [p5, q1, median, q3, p95] = pick(row);
                const x = xOf(index);
                return (
                    <g key={row.n}>
                        <line x1={x} x2={x} y1={yOf(p95)} y2={yOf(q3)} className="mp-whisker" />
                        <line x1={x} x2={x} y1={yOf(q1)} y2={yOf(p5)} className="mp-whisker" />
                        <line x1={x - half / 2} x2={x + half / 2} y1={yOf(p95)} y2={yOf(p95)} className="mp-whisker" />
                        <line x1={x - half / 2} x2={x + half / 2} y1={yOf(p5)} y2={yOf(p5)} className="mp-whisker" />
                        <rect x={x - half} y={yOf(q3)} width={half * 2} height={Math.max(1, yOf(q1) - yOf(q3))} rx={2} className="mp-box" />
                        <line x1={x - half} x2={x + half} y1={yOf(median)} y2={yOf(median)} className="mp-median" />
                        <text x={x} y={height - bottom + 18} textAnchor="middle" className="mp-axis">{row.n}</text>
                        <rect x={x - step / 2} y={top} width={step} height={height - top - bottom} className="mp-hit">
                            <title>{`${row.n} models (${row.benchmarks} benchmarks): median ${signed(median)}, middle half ${signed(q1)} to ${signed(q3)}, 5–95% ${signed(p5)} to ${signed(p95)}`}</title>
                        </rect>
                    </g>
                );
            })}
            <text x={left + (width - left - right) / 2} y={height - 6} textAnchor="middle" className="mp-axis">Models in the benchmark, the baseline included</text>
        </svg>
    );
};

const ModelPool = ({ step }: { step: number }) => {
    const [country, setCountry] = useState<Country>('thailand');
    const { byN, firstYear, lastYear, yearPairs } = data[country];
    const first = byN[0];
    const last = byN[byN.length - 1];
    const name = COUNTRIES.find(item => item.id === country)!.name;
    const hidden = (at: number) => (step < at ? 'reveal-hidden' : undefined);
    return (
        <div className="mp-layout">
            <div className="mp-tabs" role="tablist">
                {COUNTRIES.map(item => (
                    <button key={item.id} role="tab" aria-selected={country === item.id} className={country === item.id ? 'active' : ''} onClick={() => setCountry(item.id)}>
                        {item.name}
                    </button>
                ))}
            </div>
            <div className="mp-panels">
                <div>
                    <h3>The pick against the baseline, the next year</h3>
                    <BoxPlot rows={byN} pick={row => row.next} range={[-0.08, 0.3]} ticks={[-0.05, 0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3]}
                        label={`${name}: how much better than the baseline the picked model is the next year, by number of models`} />
                    <p className={hidden(1)} aria-hidden={step < 1 || undefined}>
                        Median <strong>{signed(first.next[2])}</strong> with {first.n} models, <strong>{signed(last.next[2])}</strong> with {last.n}.
                        Worse than the baseline in {percent(first.worse)} of the benchmarks with {first.n} models and <strong>{percent(last.worse)}</strong> with {last.n}.
                    </p>
                </div>
                <div className={hidden(2)} aria-hidden={step < 2 || undefined}>
                    <h3>How much the benchmark year overstates it</h3>
                    <BoxPlot rows={byN} pick={row => row.overstated} range={[-0.2, 0.4]} ticks={[-0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4]}
                        label={`${name}: the pick's gain over the baseline on the benchmark year minus its gain the next year, by number of models`} />
                    <p>
                        Median <strong>{signed(first.overstated[2])}</strong> with {first.n} models, <strong>{signed(last.overstated[2])}</strong> with {last.n}.
                        For a single benchmark the whiskers (5% to 95%) run from <strong>{signed(Math.min(...byN.map(row => row.overstated[0])))}</strong> to <strong>{signed(Math.max(...byN.map(row => row.overstated[4])))}</strong>.
                    </p>
                </div>
            </div>
            <p className="mp-note">
                {name}, {firstYear} to {lastYear}: each box covers every set of models, picked on one year and scored on the next, over {yearPairs} pairs of years.
                Box: the middle half, line: the median, whiskers: 5% to 95%.
            </p>
        </div>
    );
};

export const modelPool: Slide = {
    title: 'More models in the benchmark',
    part: 2,
    steps: 2,
    content: ({ step }) => (
        <>
            <Heading
                title="More models in the benchmark"
                lede="Seven real models, the seasonal shift persistence baseline among them. Benchmark some of them on one year, pick the best, and score it on the next year. Monthly dengue cases per province, one month ahead."
            />
            <ModelPool step={step} />
        </>
    ),
};
