import './modelPool.css';
import { useState } from 'react';
import { Heading, Note, Points, type Slide } from '@learning-material/deck';
import { COUNTRIES, MODELS, type Country } from './validationResults.data';
import saved from './modelPoolSelection.json';
import exampleLaos from './modelPoolExampleLaos.json';

// Part 3: evaluate more and more real models on one year, pick the best, and score it on the next year. From the
// team's validation-evaluation research (scripts/model_pool_selection.py, 2026-11-17): seven models per country, the
// six of validationResults.data.ts plus Chap's seasonal shift persistence baseline, which is in every evaluation and is
// what the others are compared with. Every subset of the other six is an evaluation, for every pair of consecutive years.
// Monthly dengue cases per province, retrained every month, one month ahead, CRPS on log values. Skill is Chap's skill
// ratio, 1 - score / baseline score. Each box is the 5th, 25th, 50th, 75th and 95th percentile over the evaluations.

type Stats = number[]; // [p5, q1, median, q3, p95]
type Row = { n: number; benchmarks: number; worse: number; validation: Stats; next: Stats; overstated: Stats; mean: { validation: number; next: number } };
type Pool = Country | 'laos_with_ar_trials';
const data = saved.countries as Record<Pool, { firstYear: number; lastYear: number; yearPairs: number; byN: Row[] }>;
/** The means slide also shows Laos with four more configured models of the auto-regressive modeling package. */
const POOLS: { id: Pool; name: string; place: string }[] = [
    { id: 'laos', name: 'Laos', place: 'Laos' },
    { id: 'vietnam', name: 'Vietnam', place: 'Vietnam' },
    { id: 'thailand', name: 'Thailand', place: 'Thailand' },
    { id: 'laos_with_ar_trials', name: 'Laos, 11 models', place: 'Laos (with four more configurations of the auto-regressive model)' },
];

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
                            <title>{`${row.n} models (${row.benchmarks} evaluations): median ${signed(median)}, middle half ${signed(q1)} to ${signed(q3)}, 5–95% ${signed(p5)} to ${signed(p95)}`}</title>
                        </rect>
                    </g>
                );
            })}
            <text x={left + (width - left - right) / 2} y={height - 6} textAnchor="middle" className="mp-axis">Number of models in the evaluation, the baseline included</text>
        </svg>
    );
};

const CountryTabs = <T extends string>({ country, onChange, items = COUNTRIES as { id: T; name: string }[] }: {
    country: T; onChange: (country: T) => void; items?: { id: T; name: string }[];
}) => (
    <div className="mp-tabs" role="tablist">
        {items.map(item => (
            <button key={item.id} role="tab" aria-selected={country === item.id} className={country === item.id ? 'active' : ''} onClick={() => onChange(item.id)}>
                {item.name}
            </button>
        ))}
    </div>
);

const ModelPool = ({ step }: { step: number }) => {
    const [country, setCountry] = useState<Country>('thailand');
    const { byN, firstYear, lastYear, yearPairs } = data[country];
    const first = byN[0];
    const last = byN[byN.length - 1];
    const name = COUNTRIES.find(item => item.id === country)!.name;
    const hidden = (at: number) => (step < at ? 'reveal-hidden' : undefined);
    return (
        <div className="mp-layout">
            <CountryTabs country={country} onChange={setCountry} />
            <div className="mp-panels">
                <div>
                    <h3>The pick against the baseline, the next year</h3>
                    <BoxPlot rows={byN} pick={row => row.next} range={[-0.08, 0.3]} ticks={[-0.05, 0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3]}
                        label={`${name}: how much better than the baseline the picked model is the next year, by number of models`} />
                    <p className={hidden(1)} aria-hidden={step < 1 || undefined}>
                        Median <strong>{signed(first.next[2])}</strong> with {first.n} models, <strong>{signed(last.next[2])}</strong> with {last.n}.
                        Worse than the baseline in {percent(first.worse)} of the evaluations with {first.n} models and <strong>{percent(last.worse)}</strong> with {last.n}.
                    </p>
                </div>
                <div className={hidden(2)} aria-hidden={step < 2 || undefined}>
                    <h3>How much the validation year overstates it</h3>
                    <BoxPlot rows={byN} pick={row => row.overstated} range={[-0.2, 0.4]} ticks={[-0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4]}
                        label={`${name}: the pick's gain over the baseline on the validation year minus its gain the next year, by number of models`} />
                    <p>
                        Median <strong>{signed(first.overstated[2])}</strong> with {first.n} models, <strong>{signed(last.overstated[2])}</strong> with {last.n}.
                        For a single evaluation the whiskers (5% to 95%) run from <strong>{signed(Math.min(...byN.map(row => row.overstated[0])))}</strong> to <strong>{signed(Math.max(...byN.map(row => row.overstated[4])))}</strong>.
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
    title: 'More models in the evaluation',
    part: 2,
    steps: 2,
    content: ({ step }) => (
        <>
            <Heading
                title="More models in the evaluation"
                lede="Seven real models, the seasonal shift persistence baseline among them. Evaluate some of them on one year, pick the best, and score it on the next year. Monthly dengue cases per province, one month ahead."
            />
            <ModelPool step={step} />
        </>
    ),
};

// --- What the experiment is, before its results ------------------------------------------------------------------

const SIZES = data.thailand.byN.map(row => row.n);
const EXPERIMENT_TITLE = 'An experiment with more models in the evaluation';
const EXPERIMENT_ITEMS = [
    <><strong>Seven models:</strong> three configured models from modeling packages, three simple baseline models, and seasonal shift persistence.</>,
    <><strong>Each evaluation</strong> has seasonal shift persistence and some of the other six: from {SIZES[0]} models to all {SIZES[SIZES.length - 1]}.</>,
    <><strong>Pick the best</strong> model in the evaluation on one year, by CRPS. Then see how that pick does the next year.</>,
    <><strong>Compare with seasonal shift persistence:</strong> how much better is the pick on the validation year, and on the next year?</>,
    <><strong>Repeat</strong> for every set of models and every pair of years. Does the pick get better with more models in the evaluation?</>,
];

export const modelPoolExperiment: Slide = {
    title: EXPERIMENT_TITLE,
    part: 2,
    steps: EXPERIMENT_ITEMS.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={EXPERIMENT_TITLE} lede="Monthly dengue cases per province in Laos, Vietnam and Thailand, forecast one month ahead." />
            <Points items={EXPERIMENT_ITEMS} step={step} />
        </>
    ),
};

// --- One round of the experiment, as a picture ------------------------------------------------------------------

const SSP = 'seasonal_shift_persistence';
const POOL_MODELS = [
    { id: SSP, name: 'Seasonal shift persistence' },
    ...MODELS,
    // Four more configurations of the auto-regressive model, in the Laos pool with eleven models.
    { id: 'ar_es_trial_7', name: 'Auto-regressive 2' },
    { id: 'ar_es_trial_19', name: 'Auto-regressive 3' },
    { id: 'ar_es_trial_62', name: 'Auto-regressive 4' },
    { id: 'ar_es_trial_10', name: 'Auto-regressive 5' },
];
const nameOf = (id: string) => POOL_MODELS.find(model => model.id === id)?.name ?? id;

/** One real case: the yearly CRPS of each model on a validation year and the year after, and the order models are added. */
interface RoundExample {
    validationYear: number;
    nextYear: number;
    order: string[];
    crps: Record<string, Record<string, number>>;
}

/** How much better than seasonal shift persistence a model did on one year of the example. */
const gainOf = (example: RoundExample, id: string, year: number) => {
    const crps = example.crps[String(year)];
    return 1 - crps[id] / crps[SSP];
};

/** Bars run from −range to +range; larger gains or losses fill their half and keep their number. */
const GainBars = ({ example, range, title, year, ids, picked, kind }: {
    example: RoundExample; range: number; title: string; year: number; ids: string[]; picked: string; kind: 'validation' | 'next';
}) => (
    <div className={`mpx-panel mpx-panel-${kind}`}>
        <h3>{title}: {year}</h3>
        {ids.map(id => {
            const gain = gainOf(example, id, year);
            const width = (Math.min(Math.abs(gain), range) / range) * 50;
            return (
                <div key={id} className={`mpx-row${id === picked ? ' mpx-row-picked' : ''}`}>
                    <span className="mpx-name">{nameOf(id)}{id === picked && <span className="mpx-tag">picked</span>}</span>
                    <span className="mpx-track">
                        <span className="mpx-zero" />
                        {id !== SSP && <span className="mpx-bar" style={gain >= 0 ? { left: '50%', width: `${width}%` } : { right: '50%', width: `${width}%` }} />}
                    </span>
                    <span className="mpx-value">{id === SSP ? 'reference' : signed(gain)}</span>
                </div>
            );
        })}
    </div>
);

/**
 * The experiment as a picture, on one real case: the models, then evaluations of 2 models up to all of them, one
 * model added each step, with each evaluation's pick on the validation year and how it does the year after.
 */
const roundSlide = ({ title, place, example, note, range }: {
    title: string; place: string; example: RoundExample; note: string; range: number;
}): Slide => {
    const sizes = Array.from({ length: example.order.length - 1 }, (_, index) => index + 2);
    const evaluationOf = (size: number) => {
        const ids = example.order.slice(0, size);
        const at = (id: string) => gainOf(example, id, example.validationYear);
        return { ids, picked: ids.reduce((best, id) => (at(id) > at(best) ? id : best)) };
    };
    return {
        title,
        part: 2,
        steps: sizes.length,
        content: ({ step }) => {
            const size = step === 0 ? 0 : sizes[step - 1];
            const { ids, picked } = evaluationOf(Math.max(size, 1));
            const caption = step === 0
                ? `${example.order.length} models. Seasonal shift persistence is in every evaluation.`
                : picked === SSP
                    ? `${size} models. On ${example.validationYear} none beats seasonal shift persistence, so it is the pick.`
                    : `${size} models. The pick on ${example.validationYear}, ${nameOf(picked)}, is ${signed(gainOf(example, picked, example.validationYear))} against seasonal shift persistence. The year after: ${signed(gainOf(example, picked, example.nextYear))}.`;
            return (
                <>
                    <Heading title={title} lede={`One real case: the models picked on ${example.validationYear} in ${place}, and how they did in ${example.nextYear}. One model is added at each step.`} />
                    <div className="mpx">
                        <div className="mpx-models" style={{ gridTemplateColumns: `repeat(${example.order.length}, minmax(0, 1fr))` }}>
                            {example.order.map(id => (
                                <div key={id} className={`mpx-chip${id === SSP ? ' mpx-chip-ssp' : ''}${step === 0 || ids.includes(id) ? '' : ' mpx-chip-out'}`}>
                                    {nameOf(id)}
                                    {id === SSP && <span className="mpx-chip-note">in every evaluation</span>}
                                </div>
                            ))}
                        </div>
                        <p className="mpx-caption">{caption}</p>
                        <div className="mpx-stage">
                            <div className={`mpx-years${step === 0 ? ' reveal-hidden' : ''}`}>
                                <GainBars example={example} range={range} title="Validation year" year={example.validationYear} ids={ids} picked={picked} kind="validation" />
                                <GainBars example={example} range={range} title="The year after" year={example.nextYear} ids={ids} picked={picked} kind="next" />
                            </div>
                        </div>
                    </div>
                    <Note>{note}</Note>
                </>
            );
        },
    };
};

export const modelPoolRound = roundSlide({
    title: 'One round of the experiment',
    place: 'Laos',
    example: exampleLaos,
    note: 'Gains over seasonal shift persistence by CRPS, monthly dengue cases in Laos. Auto-regressive 2 to 5 are four more configurations of the auto-regressive model. The three simple baseline models are left out.',
    range: 0.3,
});

// --- The same, as two means --------------------------------------------------------------------------------------

const LINES = { width: 640, height: 330, left: 70, right: 130, top: 14, bottom: 46 };
const DEFAULT_RANGE: [number, number] = [-0.02, 0.22];
const DEFAULT_TICKS = [0, 0.05, 0.1, 0.15, 0.2];

/**
 * The mean gain over the baseline on the validation year and on the next year, with the gap between them shaded.
 * Session 3 draws it for another pool, with its own scale and one decimal (`range`, `ticks`, `format`).
 */
export const MeanPlot = ({ rows, showValidation, label, range: MEAN_RANGE = DEFAULT_RANGE, ticks: MEAN_TICKS = DEFAULT_TICKS, format = signed }: {
    rows: Pick<Row, 'n' | 'mean'>[]; showValidation: boolean; label: string; range?: [number, number]; ticks?: number[]; format?: (share: number) => string;
}) => {
    const { width, height, left, right, top, bottom } = LINES;
    const xOf = (n: number) => left + ((n - rows[0].n) / (rows[rows.length - 1].n - rows[0].n)) * (width - left - right);
    const yOf = (share: number) => top + ((MEAN_RANGE[1] - share) / (MEAN_RANGE[1] - MEAN_RANGE[0])) * (height - top - bottom);
    const line = (pick: (row: Pick<Row, 'n' | 'mean'>) => number) => rows.map(row => `${xOf(row.n)},${yOf(pick(row))}`).join(' ');
    const gap = [...rows.map(row => `${xOf(row.n)},${yOf(row.mean.validation)}`), ...[...rows].reverse().map(row => `${xOf(row.n)},${yOf(row.mean.next)}`)].join(' ');
    const last = rows[rows.length - 1];
    return (
        <svg className="mp-plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
            {MEAN_TICKS.map(tick => (
                <g key={tick}>
                    <line x1={left} x2={width - right} y1={yOf(tick)} y2={yOf(tick)} className={tick === 0 ? 'mp-zero' : 'mp-gridline'} />
                    <text x={left - 8} y={yOf(tick) + 4} textAnchor="end" className="mp-axis">{format(tick)}</text>
                </g>
            ))}
            {rows.map(row => <text key={row.n} x={xOf(row.n)} y={height - bottom + 18} textAnchor="middle" className="mp-axis">{row.n}</text>)}
            <text transform={`translate(14 ${top + (height - top - bottom) / 2}) rotate(-90)`} textAnchor="middle" className="mp-axis">Relative improvement over the baseline (CRPS)</text>
            <text x={left + (width - left - right) / 2} y={height - 6} textAnchor="middle" className="mp-axis">Number of models in the evaluation, the baseline included</text>
            {showValidation && <polygon points={gap} className="mp-gap" />}
            {showValidation && <polyline points={line(row => row.mean.validation)} className="mp-line mp-line-validation" />}
            <polyline points={line(row => row.mean.next)} className="mp-line mp-line-next" />
            {rows.map(row => (
                <g key={row.n}>
                    {showValidation && <circle cx={xOf(row.n)} cy={yOf(row.mean.validation)} r={4.5} className="mp-dot mp-dot-validation" />}
                    <circle cx={xOf(row.n)} cy={yOf(row.mean.next)} r={4.5} className="mp-dot mp-dot-next" />
                    <rect x={xOf(row.n) - 20} y={top} width={40} height={height - top - bottom} className="mp-hit">
                        <title>{`${row.n} models: mean ${format(row.mean.validation)} on the validation year, ${format(row.mean.next)} the next year`}</title>
                    </rect>
                </g>
            ))}
            {showValidation && <text x={xOf(last.n) + 10} y={yOf(last.mean.validation) - 2} className="mp-line-label mp-label-validation">Validation year</text>}
            <text x={xOf(last.n) + 10} y={yOf(last.mean.next) + (showValidation ? 14 : 4)} className="mp-line-label mp-label-next">Next year</text>
        </svg>
    );
};

const ModelPoolMeans = ({ step }: { step: number }) => {
    const [pool, setPool] = useState<Pool>('laos');
    const { byN, firstYear, lastYear, yearPairs } = data[pool];
    const last = byN[byN.length - 1];
    const name = POOLS.find(item => item.id === pool)!.place;
    const hidden = (at: number) => (step < at ? 'reveal-hidden' : undefined);
    return (
        <div className="mp-means">
            <div>
                <CountryTabs country={pool} onChange={setPool} items={POOLS} />
                <MeanPlot rows={byN} showValidation={step >= 1}
                    label={`${name}: the mean gain over the baseline of the picked model, on the validation year and the next year, by number of models`} />
            </div>
            <div className="mp-means-text">
                <p>
                    <strong>Each point is an average of many picks.</strong> We take that number of models and pick the best one, again and again:
                    for every set of models and every pair of years, {Math.min(...byN.map(row => row.benchmarks))} to {Math.max(...byN.map(row => row.benchmarks))} times.
                </p>
                <p>The more models in the evaluation, the better the pick does the next year.</p>
                <p className={hidden(1)} aria-hidden={step < 1 || undefined}>
                    But on the validation year it looks better still. With {last.n} models: <strong>{signed(last.mean.validation)}</strong> on the validation year, <strong>{signed(last.mean.next)}</strong> the next year.
                </p>
                <p className={`mp-note ${hidden(1) ?? ''}`} aria-hidden={step < 1 || undefined}>
                    Shaded: how much better the pick looks than it is. {name}, {firstYear} to {lastYear}, {yearPairs} pairs of years.
                </p>
            </div>
        </div>
    );
};

export const modelPoolMeans: Slide = {
    title: 'More models: the validation year and the next, on average',
    part: 2,
    steps: 1,
    content: ({ step }) => (
        <>
            <Heading
                title="More models: the validation year and the next, on average"
                lede="Pick the best model on one year and score it on the next. The average gain over the seasonal shift persistence baseline."
            />
            <ModelPoolMeans step={step} />
        </>
    ),
};
