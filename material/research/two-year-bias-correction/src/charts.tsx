import { i18n } from '@learning-material/deck';
import { useState, type ReactNode } from 'react';
import {
    COUNTRIES,
    COUNTRY_NAMES,
    difference,
    ESTIMATOR_NAMES,
    ESTIMATORS,
    fmt,
    pool,
    POOL_NAMES,
    RESULTS,
    type Country,
    type Estimator,
    type Scope,
} from './results';
import './charts.css';

// The note's charts: plain SVG drawn from results.json. Each estimator keeps one colour and one marker everywhere
// (corrected: blue circle, holdout: orange square, uncorrected: green triangle), so it is never told by colour alone.

export const NAMED_POOLS = ['train60_7', 'full', 'dar_grid', 'train60_7_dar_grid', 'full_dar_grid'];
const SCOPES: Scope[] = ['all', ...COUNTRIES];

/** A row of buttons that picks one value, as the deck's other switches. */
export function Switch<T extends string>({ label, value, options, onChange }: {
    label: string;
    value: T;
    options: [T, string][];
    onChange: (value: T) => void;
}) {
    return (
        <div className="segmented" role="radiogroup" aria-label={label}>
            {options.map(([id, text]) => (
                <button key={id} type="button" role="radio" aria-checked={value === id}
                    className={value === id ? 'segment segment-on' : 'segment'} onClick={() => onChange(id)}>
                    {text}
                </button>
            ))}
        </div>
    );
}

const scopeOptions = (scopes: Scope[] = SCOPES): [Scope, string][] => scopes.map(s => [s, i18n.t(COUNTRY_NAMES[s])]);
const poolOptions = (ids = NAMED_POOLS): [string, string][] => ids.map(id => [id, i18n.t(POOL_NAMES[id])]);

/** The marker of an estimator, centred on (x, y). */
export function Marker({ estimator, x, y, size = 9 }: { estimator: Estimator; x: number; y: number; size?: number }) {
    const className = `mark mark-${estimator}`;
    if (estimator === 'holdout') return <rect className={className} x={x - size} y={y - size} width={2 * size} height={2 * size} rx={2} />;
    if (estimator === 'naive') return <path className={className} d={`M${x},${y - size * 1.15} L${x + size * 1.1},${y + size * 0.85} L${x - size * 1.1},${y + size * 0.85} Z`} />;
    return <circle className={className} cx={x} cy={y} r={size} />;
}

export function Legend({ estimators = ESTIMATORS, truth = false }: { estimators?: readonly Estimator[]; truth?: boolean }) {
    return (
        <div className="note-legend">
            {estimators.map(e => (
                <span key={e} className="note-legend-item">
                    <svg viewBox="-12 -12 24 24" width={22} height={22} aria-hidden="true"><Marker estimator={e} x={0} y={0} size={8} /></svg>
                    {i18n.t(ESTIMATOR_NAMES[e])}
                </span>
            ))}
            {truth && (
                <span className="note-legend-item">
                    <svg viewBox="0 -12 28 24" width={28} height={22} aria-hidden="true"><line className="line-truth" x1={0} x2={28} y1={0} y2={0} /></svg>
                    {i18n.t('Next year: the truth')}
                </span>
            )}
        </div>
    );
}

/** Ticks for an axis from `low` to `high`, at a step that gives about `count` of them. */
const ticks = (low: number, high: number, count = 5) => {
    const raw = (high - low) / count;
    const power = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map(m => m * power).find(s => s >= raw) ?? raw;
    const out: number[] = [];
    for (let t = Math.ceil(low / step) * step; t <= high + step / 1e6; t += step) out.push(Number(t.toFixed(10)));
    return out;
};

// ---------------------------------------------------------------------------------------------------------------
// What each estimate uses: a timeline of year −2, year −1 and the next year.

export function EstimatesDiagram({ step = 3 }: { step?: number }) {
    const rows: { label: string; spans: { from: number; to: number; text: string; kind: string }[] }[] = [
        { label: i18n.t(ESTIMATOR_NAMES.naive), spans: [{ from: 0, to: 2, text: i18n.t('pick the best, read its score'), kind: 'naive' }] },
        { label: i18n.t(ESTIMATOR_NAMES.corrected), spans: [{ from: 0, to: 2, text: i18n.t('the same score, minus chap-core’s estimate of the selection bias'), kind: 'corrected' }] },
        { label: i18n.t(ESTIMATOR_NAMES.holdout), spans: [{ from: 0, to: 1, text: i18n.t('pick the best'), kind: 'holdout' }, { from: 1, to: 2, text: i18n.t('read its score'), kind: 'holdout' }] },
        { label: i18n.t('The truth'), spans: [{ from: 2, to: 3, text: i18n.t('the two-year pick’s score'), kind: 'truth' }] },
    ];
    const years = [i18n.t('Year −2'), i18n.t('Year −1'), i18n.t('Next year')];
    return (
        <div className="estimates">
            <div />
            {years.map((year, i) => <div key={year} className={i === 2 ? 'estimates-year estimates-next' : 'estimates-year'}>{year}</div>)}
            {rows.map((row, r) => (
                <div key={row.label} className={r > step ? 'estimates-row estimates-hidden' : 'estimates-row'}>
                    <div className="estimates-label">{row.label}</div>
                    {row.spans.map(span => (
                        <div key={span.text} className={`estimates-span estimates-${span.kind}`} style={{ gridColumn: `${span.from + 2} / ${span.to + 2}` }}>
                            {span.text}
                        </div>
                    ))}
                </div>
            ))}
        </div>
    );
}

// ---------------------------------------------------------------------------------------------------------------
// One estimate and the truth, window by window.

export function WindowsChart() {
    const [country, setCountry] = useState<Country>('laos');
    const [poolId, setPoolId] = useState('train60_7');
    const [estimator, setEstimator] = useState<Estimator>('corrected');
    const series = RESULTS.timeline[poolId][country];
    const width = 1000;
    const height = 330;
    const left = 70;
    const right = 16;
    const top = 14;
    const bottom = 44;
    const values = [...series.truth, ...ESTIMATORS.flatMap(e => series[e])];
    const low = Math.min(...values);
    const high = Math.max(...values);
    const x = (i: number) => left + (i / (series.cutoff.length - 1)) * (width - left - right);
    const y = (v: number) => top + ((high - v) / (high - low)) * (height - top - bottom);
    const path = (vs: number[]) => vs.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
    const years = series.cutoff.map((c, i) => [c, i] as const).filter(([c]) => c.endsWith('-01'));
    const errors = pool(poolId)[country][estimator];
    return (
        <div className="note-chart">
            <div className="toolbar">
                <Switch label={i18n.t('Country')} value={country} options={scopeOptions(COUNTRIES as unknown as Scope[]) as [Country, string][]} onChange={setCountry} />
                <Switch label={i18n.t('Model pool')} value={poolId} options={poolOptions(Object.keys(RESULTS.timeline))} onChange={setPoolId} />
            </div>
            <div className="toolbar">
                <Switch label={i18n.t('Estimate')} value={estimator} options={ESTIMATORS.map(e => [e, i18n.t(ESTIMATOR_NAMES[e])])} onChange={setEstimator} />
                <span className="note-stat">
                    {i18n.t('RMSE {{rmse}}, bias {{bias}}', { rmse: fmt(errors.rmse), bias: fmt(errors.bias, true) })}
                </span>
            </div>
            <svg viewBox={`0 0 ${width} ${height}`} className="note-svg" role="img"
                aria-label={i18n.t('The next-year skill of the selected model and its estimate, by cutoff month')}>
                {ticks(low, high, 6).map(t => (
                    <g key={t}>
                        <line className="grid" x1={left} x2={width - right} y1={y(t)} y2={y(t)} />
                        <text className="axis" x={left - 8} y={y(t)} dy="0.35em" textAnchor="end">{fmt(t)}</text>
                    </g>
                ))}
                <line className="zero" x1={left} x2={width - right} y1={y(0)} y2={y(0)} />
                {years.filter((_, i) => years.length < 14 || i % 2 === 0).map(([c, i]) => (
                    <text key={c} className="axis" x={x(i)} y={height - 14} textAnchor="middle">{c.slice(0, 4)}</text>
                ))}
                <path className="line-truth" d={path(series.truth)} />
                <path className={`line-estimate line-${estimator}`} d={path(series[estimator])} />
            </svg>
            <Legend estimators={[estimator]} truth />
        </div>
    );
}

// ---------------------------------------------------------------------------------------------------------------
// RMSE of each estimate, by pool.

export function RmseByPool({ initial = 'all' as Scope }: { initial?: Scope }) {
    const [scope, setScope] = useState<Scope>(initial);
    const width = 1000;
    const rowHeight = 50;
    const left = 260;
    const right = 150;
    const top = 40;
    const height = top + NAMED_POOLS.length * rowHeight + 44;
    const rows = NAMED_POOLS.map(id => pool(id));
    const values = rows.flatMap(p => ESTIMATORS.map(e => p[scope][e].rmse));
    const low = Math.floor(Math.min(...values) * 100) / 100 - 0.005;
    const high = Math.ceil(Math.max(...values) * 100) / 100;
    const x = (v: number) => left + ((v - low) / (high - low)) * (width - left - right);
    return (
        <div className="note-chart">
            <div className="toolbar">
                <Switch label={i18n.t('Country')} value={scope} options={scopeOptions()} onChange={setScope} />
                <Legend />
            </div>
            <svg viewBox={`0 0 ${width} ${height}`} className="note-svg" role="img" aria-label={i18n.t('RMSE of each estimate of next-year skill, by model pool')}>
                {ticks(low, high, 5).map(t => (
                    <g key={t}>
                        <line className="grid" x1={x(t)} x2={x(t)} y1={top} y2={height - 36} />
                        <text className="axis" x={x(t)} y={height - 12} textAnchor="middle">{fmt(t)}</text>
                    </g>
                ))}
                {rows.map((p, i) => {
                    const cy = top + i * rowHeight + rowHeight / 2;
                    const d = difference(p.id, scope, 'holdout');
                    return (
                        <g key={p.id}>
                            <text className="label" x={left - 14} y={cy} dy="0.35em" textAnchor="end">
                                {i18n.t(POOL_NAMES[p.id])}
                            </text>
                            <line className="span" x1={x(Math.min(...ESTIMATORS.map(e => p[scope][e].rmse)))} x2={x(Math.max(...ESTIMATORS.map(e => p[scope][e].rmse)))} y1={cy} y2={cy} />
                            {ESTIMATORS.map(e => <Marker key={e} estimator={e} x={x(p[scope][e].rmse)} y={cy} />)}
                            <text className="value" x={width - right + 14} y={cy} dy="0.35em">{fmt(d.value, true)}</text>
                        </g>
                    );
                })}
                <text className="axis" x={width - right + 14} y={20}>{i18n.t('corrected − holdout')}</text>
            </svg>
        </div>
    );
}

// ---------------------------------------------------------------------------------------------------------------
// By pool size: RMSE of each estimate, and the optimism against chap's estimate of it.

/** Where a panel names its lines: at the fourth pool size, clear of the title and of the steep end. */
const LABEL_AT = 3;

function SizePanel({ title, lines, fromZero = false, labelled = false, children }: {
    title: string;
    fromZero?: boolean;
    /** Name each line at its end, for a panel the legend above does not cover. */
    labelled?: boolean;
    lines: { key: string; values: number[]; className: string; estimator?: Estimator; label: string; below?: boolean }[];
    children?: ReactNode;
}) {
    const sizes = RESULTS.bySize.map(s => s.k);
    const width = 480;
    const height = 300;
    const left = 64;
    const right = 14;
    const top = 30;
    const bottom = 48;
    const values = lines.flatMap(l => l.values);
    const low = fromZero ? Math.min(0, ...values) : Math.min(...values) - 0.1 * (Math.max(...values) - Math.min(...values));
    const high = Math.max(...values) + 0.05 * (Math.max(...values) - low);
    const x = (i: number) => left + (i / (sizes.length - 1)) * (width - left - right);
    const y = (v: number) => top + ((high - v) / (high - low)) * (height - top - bottom);
    return (
        <svg viewBox={`0 0 ${width} ${height}`} className="note-svg" role="img" aria-label={title}>
            <text className="panel-title" x={left} y={18}>{title}</text>
            {ticks(low, high, 4).map(t => (
                <g key={t}>
                    <line className="grid" x1={left} x2={width - right} y1={y(t)} y2={y(t)} />
                    <text className="axis" x={left - 8} y={y(t)} dy="0.35em" textAnchor="end">{fmt(t)}</text>
                </g>
            ))}
            {sizes.map((k, i) => <text key={k} className="axis" x={x(i)} y={height - 22} textAnchor="middle">{k}</text>)}
            <text className="axis" x={(left + width) / 2} y={height - 2} textAnchor="middle">{i18n.t('models in the pool')}</text>
            {lines.map(l => (
                <g key={l.key}>
                    <path className={l.className} d={l.values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join('')} />
                    {l.estimator && l.values.map((v, i) => <Marker key={i} estimator={l.estimator!} x={x(i)} y={y(v)} size={6} />)}
                    {labelled && (
                        <text className="value" x={x(LABEL_AT) + (l.below ? 12 : -10)} y={y(l.values[LABEL_AT]) + (l.below ? 30 : -14)} textAnchor={l.below ? 'start' : 'end'}>{l.label}</text>
                    )}
                </g>
            ))}
            {children}
        </svg>
    );
}

export function BySize() {
    const sizes = RESULTS.bySize;
    return (
        <div className="note-chart">
            <Legend />
            <div className="note-panels">
                <SizePanel title={i18n.t('RMSE of next-year skill')}
                    lines={ESTIMATORS.map(e => ({ key: e, values: sizes.map(s => s[e]), className: `line-estimate line-${e}`, estimator: e, label: i18n.t(ESTIMATOR_NAMES[e]) }))} />
                <SizePanel title={i18n.t('Optimism and chap-core’s estimate of it')} fromZero labelled
                    lines={[
                        { key: 'optimism', values: sizes.map(s => s.optimism), className: 'line-truth', label: i18n.t('Optimism') },
                        { key: 'estimate', values: sizes.map(s => s.estimate), className: 'line-estimate line-corrected', estimator: 'corrected', label: i18n.t('chap-core’s estimate'), below: true },
                    ]}
                />
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------------------------------------------
// Where the optimism comes from: drift and selection, by country, with chap's estimate.

export function Decomposition() {
    const [poolId, setPoolId] = useState('full_dar_grid');
    const rows = COUNTRIES.map(c => RESULTS.decomposition.find(d => d.pool === poolId && d.country === c)!);
    const parts = [
        { key: 'drift', label: i18n.t('Drift: next year is harder for every model'), className: 'bar-drift' },
        { key: 'selection', label: i18n.t('Selection: the pick was lucky'), className: 'bar-selection' },
        { key: 'estimate', label: i18n.t('chap-core’s estimate of the selection bias'), className: 'bar-estimate' },
    ] as const;
    const width = 1000;
    const groupWidth = 300;
    const barWidth = 70;
    const top = 16;
    const left = 70;
    const bottom = 46;
    const height = 330;
    const values = rows.flatMap(r => [r.drift, r.selection, r.estimate, r.optimism]);
    const low = Math.min(0, ...values) - 0.004;
    const high = Math.max(...values) + 0.006;
    const y = (v: number) => top + ((high - v) / (high - low)) * (height - top - bottom);
    return (
        <div className="note-chart">
            <div className="toolbar">
                <Switch label={i18n.t('Model pool')} value={poolId} options={poolOptions()} onChange={setPoolId} />
            </div>
            <svg viewBox={`0 0 ${width} ${height}`} className="note-svg" role="img"
                aria-label={i18n.t('The optimism of the two-year score split into drift and selection, with chap-core’s estimate, by country')}>
                {ticks(low, high, 4).map(t => (
                    <g key={t}>
                        <line className="grid" x1={left} x2={width} y1={y(t)} y2={y(t)} />
                        <text className="axis" x={left - 8} y={y(t)} dy="0.35em" textAnchor="end">{fmt(t)}</text>
                    </g>
                ))}
                <line className="zero" x1={left} x2={width} y1={y(0)} y2={y(0)} />
                {rows.map((row, g) => {
                    const gx = left + 20 + g * groupWidth;
                    return (
                        <g key={row.country}>
                            {parts.map((part, i) => {
                                const v = row[part.key];
                                const bx = gx + i * (barWidth + 10);
                                return (
                                    <g key={part.key}>
                                        <rect className={part.className} x={bx} width={barWidth} y={Math.min(y(v), y(0))} height={Math.max(2, Math.abs(y(v) - y(0)))} rx={3} />
                                        <text className="bar-value" x={bx + barWidth / 2} y={v >= 0 ? y(v) - 6 : y(v) + 18} textAnchor="middle">{fmt(v)}</text>
                                    </g>
                                );
                            })}
                            <text className="label" x={gx + (3 * barWidth + 20) / 2} y={height - 12} textAnchor="middle">
                                {i18n.t(COUNTRY_NAMES[row.country])}
                            </text>
                        </g>
                    );
                })}
            </svg>
            <div className="note-legend">
                {parts.map(part => (
                    <span key={part.key} className="note-legend-item">
                        <svg viewBox="0 0 18 18" width={18} height={18} aria-hidden="true"><rect className={part.className} width={18} height={18} rx={3} /></svg>
                        {part.label}
                    </span>
                ))}
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------------------------------------------
// The deep AR grid: skill by dropout and peak learning rate, with the 7 models for comparison.

export function GridTable() {
    const seven = RESULTS.sevenModels;
    const best = (c: Country) => Math.max(...RESULTS.grid.map(g => g.skill[c]));
    return (
        <table className="note-table">
            <thead>
                <tr>
                    <th>{i18n.t('Dropout')}</th>
                    <th>{i18n.t('Peak learning rate')}</th>
                    {COUNTRIES.map(c => <th key={c}>{i18n.t(COUNTRY_NAMES[c])}</th>)}
                </tr>
            </thead>
            <tbody>
                {RESULTS.gridSummary.map(row => (
                    <tr key={`${row.dropout}-${row.peakLearningRate}`}>
                        <td>{row.dropout}</td>
                        <td>{row.peakLearningRate}</td>
                        {COUNTRIES.map(c => (
                            <td key={c} className={row[c].mean < 0 ? 'off' : undefined}>
                                {fmt(row[c].mean, true)}{' '}
                                <span className="range">{i18n.t('({{low}} to {{high}})', { low: fmt(row[c].low, true), high: fmt(row[c].high, true) })}</span>
                            </td>
                        ))}
                    </tr>
                ))}
                <tr className="note-table-rule">
                    <td colSpan={2}>{i18n.t('Best grid configuration')}</td>
                    {COUNTRIES.map(c => <td key={c}>{fmt(best(c), true)}</td>)}
                </tr>
                <tr>
                    <td colSpan={2}>{i18n.t('Best of the 7 models')}</td>
                    {COUNTRIES.map(c => <td key={c}>{fmt(Math.max(...seven.map(m => m.skill[c])), true)}</td>)}
                </tr>
            </tbody>
        </table>
    );
}
