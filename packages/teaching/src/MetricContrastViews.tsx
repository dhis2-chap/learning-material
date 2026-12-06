import './teaching.css';
import './metrics.css';
import './metric-contrast.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ResultPlot, type HighChartsData } from '@chap-blocks/ui';
import { i18n, rich } from '@learning-material/deck';
import {
    axisTicks,
    explainContrast,
    forecastLabel,
    groupContrast,
    isLogMetric,
    headlineValue,
    metricName,
    sharesByOrgUnit,
    type MetricContrast,
    type ContrastGroupBy,
    type ForecastQuantiles,
    type MetricContrastEntry,
    type ModelContrast,
    type ModelContrastEntry,
} from './metricContrast';

const percent = (share: number | null, digits = 1) => (share === null ? '–' : `${(share * 100).toFixed(digits)}%`);
const signedPercent = (share: number | null) => (share === null ? '–' : `${share >= 0 ? '+' : '−'}${Math.abs(share * 100).toFixed(1)}%`);
const number = (value: number | null) =>
    value === null || !Number.isFinite(value) ? '–' : Math.abs(value) >= 100 ? Math.round(value).toLocaleString('en') : value.toPrecision(3);

/** Which metric weighs a forecast more, as a class: metric A (blue), metric B (magenta) or about the same (gray). */
const sideOf = (difference: number | null, threshold: number) =>
    difference === null || Math.abs(difference) < threshold ? 'same' : difference > 0 ? 'b' : 'a';

const Legend = ({ metricA, metricB }: { metricA: string; metricB: string }) => (
    <div className="mc-legend">
        <span><i className="mc-swatch mc-a" aria-hidden="true" />{i18n.t('{{metric}} weighs it more', { metric: metricName(metricA) })}</span>
        <span><i className="mc-swatch mc-b" aria-hidden="true" />{i18n.t('{{metric}} weighs it more', { metric: metricName(metricB) })}</span>
        <span><i className="mc-swatch mc-same" aria-hidden="true" />{i18n.t('About the same')}</span>
    </div>
);

const ForecastCard = ({ entry, metricA, metricB }: { entry: MetricContrastEntry; metricA: string; metricB: string }) => (
    <div className="mc-card">
        <strong>{forecastLabel(entry)}</strong>
        <dl>
            <dt>{i18n.t('Observed')}</dt>
            <dd>{number(entry.observed)}</dd>
            <dt>{metricName(metricA)}</dt>
            <dd>{i18n.t('{{value}} · {{share}} of total', { value: number(entry.valueA), share: percent(entry.shareA, 2) })}</dd>
            <dt>{metricName(metricB)}</dt>
            <dd>{i18n.t('{{value}} · {{share}} of total', { value: number(entry.valueB), share: percent(entry.shareB, 2) })}</dd>
        </dl>
    </div>
);

/** Labels for the given dots, skipping a dot whose label would sit on top of an earlier one. */
const labelsWithoutOverlap = <T,>(items: T[], position: (item: T) => [number, number], gap = 13) =>
    items.reduce<{ entry: T; x: number; y: number }[]>((placed, entry) => {
        const [x, y] = position(entry);
        return placed.some(label => Math.abs(label.y - y) < gap && Math.abs(label.x - x) < 90) ? placed : [...placed, { entry, x, y }];
    }, []);

/** A forecast picked out on the scatter plot: which metric weighs it most, and its number in the list next to it. */
export interface ScatterHighlight {
    side: 'a' | 'b';
    number: number;
}

/** One dot on the scatter plot: a forecast, or a group of forecasts such as an org unit or a period. */
export interface ScatterPoint {
    key: string;
    /** Short text next to the dot when it is labelled. */
    label: string;
    shareA: number;
    shareB: number;
    shareDifference: number;
}

const forecastPoint = (entry: MetricContrastEntry): ScatterPoint => ({
    key: forecastLabel(entry),
    label: `${entry.orgUnit} ${entry.period}`,
    shareA: entry.shareA!,
    shareB: entry.shareB!,
    shareDifference: entry.shareDifference ?? 0,
});

/**
 * Every forecast (or group) as a dot: its share of metric A across, its share of metric B up. On the diagonal both
 * metrics weigh it the same; far from it, one metric cares about it much more than the other. Square-root axes, so the
 * many small shares do not pile up in the corner. With `highlight`, only those dots are coloured and numbered.
 */
const ShareScatterPlot = ({ points, metricA, metricB, shownKey, onHover, highlight, labelled = 5 }: {
    points: ScatterPoint[];
    metricA: string;
    metricB: string;
    shownKey?: string;
    onHover?: (key: string) => void;
    highlight?: Map<string, ScatterHighlight>;
    labelled?: number;
}) => {
    const size = 420;
    const pad = 44;
    const max = Math.max(...points.map(point => Math.max(point.shareA, point.shareB)), 1e-9);
    const threshold = 0.15 / Math.max(points.length, 1);
    const scale = (share: number) => pad + (Math.sqrt(Math.max(0, share)) / Math.sqrt(max)) * (size - 2 * pad);
    const ticks = [0, 0.25, 0.5, 1].map(f => f * f * max);
    const position = (point: ScatterPoint): [number, number] => [scale(point.shareA), size - scale(point.shareB)];
    const classOf = (point: ScatterPoint) => {
        if (!highlight) return `mc-${sideOf(point.shareDifference, threshold)}`;
        const picked = highlight.get(point.key);
        return picked ? `mc-${picked.side} mc-picked` : 'mc-faded';
    };
    // Highlighted dots are drawn last, so they sit on top of the gray ones.
    const ordered = highlight ? [...points].sort((a, b) => Number(highlight.has(a.key)) - Number(highlight.has(b.key))) : points;
    return (
        <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={i18n.t('Share of {{metricA}} against share of {{metricB}}', { metricA: metricName(metricA), metricB: metricName(metricB) })}>
            {ticks.map(tick => (
                <g key={tick} className="mc-grid">
                    <line x1={scale(tick)} x2={scale(tick)} y1={pad} y2={size - pad} />
                    <line x1={pad} x2={size - pad} y1={size - scale(tick)} y2={size - scale(tick)} />
                    <text x={scale(tick)} y={size - pad + 16} textAnchor="middle">{percent(tick)}</text>
                    <text x={pad - 6} y={size - scale(tick) + 4} textAnchor="end">{percent(tick)}</text>
                </g>
            ))}
            <line className="mc-diagonal" x1={pad} y1={size - pad} x2={size - pad} y2={pad} />
            <text className="mc-axis" x={size / 2} y={size - 6} textAnchor="middle">{i18n.t('Share of {{metric}}', { metric: metricName(metricA) })}</text>
            <text className="mc-axis" transform={`translate(12 ${size / 2}) rotate(-90)`} textAnchor="middle">{i18n.t('Share of {{metric}}', { metric: metricName(metricB) })}</text>
            {ordered.map(point => {
                const [cx, cy] = position(point);
                const big = point.key === shownKey || highlight?.has(point.key);
                return (
                    <circle
                        key={point.key}
                        className={`mc-dot ${classOf(point)}${point.key === shownKey ? ' mc-active' : ''}`}
                        cx={cx}
                        cy={cy}
                        r={big ? 6 : 4}
                        onMouseEnter={() => onHover?.(point.key)}
                    >
                        <title>{`${point.key}: ${metricName(metricA)} ${percent(point.shareA, 2)}, ${metricName(metricB)} ${percent(point.shareB, 2)}`}</title>
                    </circle>
                );
            })}
            {highlight
                ? labelsWithoutOverlap(ordered.filter(point => highlight.has(point.key)), position, 10).map(({ entry, x, y }) => (
                    <text key={`label-${entry.key}`} className="mc-label mc-number" x={x + 9} y={y + 4}>
                        {highlight.get(entry.key)!.number}
                    </text>
                ))
                : labelsWithoutOverlap(points.slice(0, labelled), position).map(({ entry, x, y }) => (
                    <text key={`label-${entry.key}`} className="mc-label" x={x + 8} y={y + 4}>
                        {entry.label}
                    </text>
                ))}
        </svg>
    );
};

/** The scatter plot with a card for the dot under the pointer. */
export const ShareScatter = ({ contrast, labelled = 5 }: { contrast: MetricContrast; labelled?: number }) => {
    const [hovered, setHovered] = useState<MetricContrastEntry | null>(null);
    const shown = hovered ?? contrast.entries[0];
    return (
        <div className="mc-scatter">
            <ShareScatterPlot
                points={contrast.entries.filter(entry => entry.shareA !== null && entry.shareB !== null).map(forecastPoint)}
                metricA={contrast.metricA}
                metricB={contrast.metricB}
                shownKey={shown ? forecastLabel(shown) : undefined}
                onHover={key => setHovered(contrast.entries.find(entry => forecastLabel(entry) === key) ?? null)}
                labelled={labelled}
            />
            <div className="mc-side">
                <Legend metricA={contrast.metricA} metricB={contrast.metricB} />
                {shown && <ForecastCard entry={shown} metricA={contrast.metricA} metricB={contrast.metricB} />}
                <ContrastFactors contrast={contrast} />
                <p className="muted">
                    {i18n.t('{{forecasts}} forecasts. Hover a dot to see it. Recomputed from these rows: {{metricA}} {{valueA}}, {{metricB}} {{valueB}}.', {
                        forecasts: contrast.nForecasts,
                        metricA: metricName(contrast.metricA),
                        valueA: number(headlineValue(contrast.metricA, contrast.entries.map(e => e.valueA))),
                        metricB: metricName(contrast.metricB),
                        valueB: number(headlineValue(contrast.metricB, contrast.entries.map(e => e.valueB))),
                    })}
                </p>
            </div>
        </div>
    );
};

/** Paired bars: how much of each metric's total one row carries. */
const PairedBars = ({ shareA, shareB, max }: { shareA: number | null; shareB: number | null; max: number }) => (
    <div className="mc-bars">
        <div className="mc-bar mc-a" style={{ width: `${((shareA ?? 0) / max) * 100}%` }} title={percent(shareA, 2)} />
        <div className="mc-bar mc-b" style={{ width: `${((shareB ?? 0) / max) * 100}%` }} title={percent(shareB, 2)} />
    </div>
);

/** The forecasts whose shares differ most between the two metrics, as paired bars. */
export const TopDifferences = ({ contrast, count = 8 }: { contrast: MetricContrast; count?: number }) => {
    const rows = contrast.entries.slice(0, count);
    const max = Math.max(...rows.flatMap(row => [row.shareA ?? 0, row.shareB ?? 0]), 1e-9);
    return (
        <div className="mc-table">
            <Legend metricA={contrast.metricA} metricB={contrast.metricB} />
            <div className="mc-row mc-head">
                <span>{i18n.t('Forecast')}</span>
                <span>{i18n.t('Observed')}</span>
                <span>{metricName(contrast.metricA)} / {metricName(contrast.metricB)}</span>
                <span>{i18n.t('Share of total')}</span>
                <span>{i18n.t('Difference')}</span>
            </div>
            {rows.map(row => (
                <div className="mc-row" key={forecastLabel(row)}>
                    <span>{forecastLabel(row)}</span>
                    <span>{number(row.observed)}</span>
                    <span>{number(row.valueA)} / {number(row.valueB)}</span>
                    <PairedBars shareA={row.shareA} shareB={row.shareB} max={max} />
                    <span>{signedPercent(row.shareDifference)}</span>
                </div>
            ))}
        </div>
    );
};

/** Each org unit's part of both totals: where in the country each metric looks. */
export const ShareByOrgUnit = ({ contrast }: { contrast: MetricContrast }) => {
    const rows = sharesByOrgUnit(contrast.entries);
    const max = Math.max(...rows.flatMap(row => [row.shareA, row.shareB]), 1e-9);
    return (
        <div className="mc-table">
            <Legend metricA={contrast.metricA} metricB={contrast.metricB} />
            {rows.map(row => (
                <div className="mc-row mc-orgunit" key={row.orgUnit}>
                    <span>{row.orgUnit}</span>
                    <PairedBars shareA={row.shareA} shareB={row.shareB} max={max} />
                    <span>{percent(row.shareA)} / {percent(row.shareB)}</span>
                </div>
            ))}
        </div>
    );
};

/** A bar from the middle: left when the gap favours the other model, right when it favours the first. */
const DivergingBar = ({ share, max, side }: { share: number | null; max: number; side: 'a' | 'b' }) => {
    const width = (Math.abs(share ?? 0) / max) * 50;
    const left = (share ?? 0) >= 0 ? 50 : 50 - width;
    return (
        <div className="mc-diverging">
            <div className="mc-axis-line" />
            <div className={`mc-bar mc-${side}`} style={{ left: `${left}%`, width: `${width}%` }} title={signedPercent(share)} />
        </div>
    );
};

const ModelVerdict = ({ metric, meanGap, names }: { metric: string; meanGap: number; names: [string, string] }) => {
    const winner = meanGap > 0 ? names[0] : meanGap < 0 ? names[1] : null;
    return (
        <div className="mc-verdict">
            <span className="muted">{metricName(metric)}</span>
            <strong>{winner ? i18n.t('prefers {{model}}', { model: winner }) : i18n.t('sees a tie')}</strong>
        </div>
    );
};

/**
 * Two models judged by two metrics: which model each metric prefers, and the forecasts that pull the metrics towards
 * different verdicts. A bar to the right means that forecast speaks for the first model, to the left for the other.
 */
export const ModelContrastView = ({ contrast, names, count = 8 }: { contrast: ModelContrast; names: [string, string]; count?: number }) => {
    const rows: ModelContrastEntry[] = contrast.entries.slice(0, count);
    const max = Math.max(...rows.flatMap(row => [Math.abs(row.shareA ?? 0), Math.abs(row.shareB ?? 0)]), 1e-9);
    return (
        <div className="mc-models">
            <div className="mc-verdicts">
                <ModelVerdict metric={contrast.metricA} meanGap={contrast.meanGapA} names={names} />
                <ModelVerdict metric={contrast.metricB} meanGap={contrast.meanGapB} names={names} />
            </div>
            <div className="mc-table">
                <div className="mc-legend">
                    <span><i className="mc-swatch mc-a" aria-hidden="true" />{metricName(contrast.metricA)}</span>
                    <span><i className="mc-swatch mc-b" aria-hidden="true" />{metricName(contrast.metricB)}</span>
                    <span className="muted">{i18n.t('← speaks for {{other}} · speaks for {{first}} →', { other: names[1], first: names[0] })}</span>
                </div>
                <div className="mc-row mc-model-row mc-head">
                    <span>{i18n.t('Forecast')}</span>
                    <span>{i18n.t('Observed')}</span>
                    <span>{i18n.t('{{metric}} (first / other)', { metric: metricName(contrast.metricA) })}</span>
                    <span>{i18n.t('Share of the gap')}</span>
                </div>
                {rows.map(row => (
                    <div className="mc-row mc-model-row" key={forecastLabel(row)}>
                        <span>{forecastLabel(row)}</span>
                        <span>{number(row.observed)}</span>
                        <span>{number(row.valueA)} / {number(row.otherValueA)}</span>
                        <div className="mc-diverging-pair">
                            <DivergingBar share={row.shareA} max={max} side="a" />
                            <DivergingBar share={row.shareB} max={max} side="b" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const PAIR_PLOT = { width: 460, left: 128, right: 30, rowHeight: 46, top: 8, axis: 26 };

/**
 * Two models' forecasts for one org unit and period on one axis, drawn like ScaleComparison: the 10–90% and 25–75%
 * bands, the middle line, the miss from the middle line to the real value, and the real value as an orange dot.
 */
export const ForecastPairPlot = ({ rows, observed, log, upTo = 0 }: {
    rows: { name: string; note?: string; forecast: ForecastQuantiles; observed?: number | null }[]; observed?: number | null; log: boolean;
    /** The largest value the axis must reach, to put several plots on one axis. */
    upTo?: number;
}) => {
    const transform = log ? Math.log1p : (value: number) => value;
    const observedOf = (row: (typeof rows)[number]) => (row.observed !== undefined ? row.observed : observed ?? null);
    const highest = Math.max(...rows.map(row => Math.max(row.forecast.q90, observedOf(row) ?? 0)), upTo, 1);
    const ticks = axisTicks(highest, log);
    const max = transform(ticks[ticks.length - 1]);
    // Rows with a note under the label need a wider label column.
    const left = rows.some(row => row.note) ? 205 : PAIR_PLOT.left;
    const plotWidth = PAIR_PLOT.width - left - PAIR_PLOT.right;
    const xOf = (value: number) => left + (transform(Math.max(0, value)) / max) * plotWidth;
    const axisY = PAIR_PLOT.top + rows.length * PAIR_PLOT.rowHeight;
    return (
        <svg className="scale-plot" viewBox={`0 0 ${PAIR_PLOT.width} ${axisY + PAIR_PLOT.axis}`} role="img"
            aria-label={log ? i18n.t("Both models' forecasts and the real value, on the log scale") : i18n.t("Both models' forecasts and the real value, in cases")}>
            {rows.map((row, index) => {
                const y = PAIR_PLOT.top + index * PAIR_PLOT.rowHeight + PAIR_PLOT.rowHeight / 2;
                const { forecast } = row;
                const real = observedOf(row);
                return (
                    <g key={row.name}>
                        <text x={0} y={row.note ? y : y + 5} className="scale-tick">{row.name}</text>
                        {row.note && <text x={0} y={y + 15} className="scale-tick mc-row-note">{row.note}</text>}
                        <rect x={xOf(forecast.q10)} y={y - 14} width={xOf(forecast.q90) - xOf(forecast.q10)} height={28} className="band-light" />
                        <rect x={xOf(forecast.q25)} y={y - 14} width={xOf(forecast.q75) - xOf(forecast.q25)} height={28} className="band-dark" />
                        {real !== null && <line x1={xOf(forecast.q50)} x2={xOf(real)} y1={y + 20} y2={y + 20} className="miss-line" />}
                        <line x1={xOf(forecast.q50)} x2={xOf(forecast.q50)} y1={y - 16} y2={y + 16} className="median-line" />
                        {real !== null && <circle cx={xOf(real)} cy={y} r={7} className="observed-dot" />}
                    </g>
                );
            })}
            <line x1={left} x2={PAIR_PLOT.width - PAIR_PLOT.right} y1={axisY} y2={axisY} className="scale-axis" />
            {ticks.map(tick => (
                <text key={tick} x={xOf(tick)} y={axisY + 18} className="scale-tick" textAnchor="middle">{tick.toLocaleString('en')}</text>
            ))}
        </svg>
    );
};

/** A model name short enough for the plot's row labels. */
const shortName = (name: string) => {
    const plain = name.replace(/^\d+:\s*/, '');
    return plain.length > 18 ? `${plain.slice(0, 17)}…` : plain;
};

/**
 * The forecasts where two metrics judge two models most differently, one card each: both models' forecasts and the
 * real value in cases and on the log scale, with each model's score under the scale its metric uses.
 */
export const ModelForecastCards = ({ contrast, names, count = 4 }: { contrast: ModelContrast; names: [string, string]; count?: number }) => {
    const scales = [...new Set([isLogMetric(contrast.metricA), isLogMetric(contrast.metricB)])].sort();
    const cards = contrast.entries.filter(entry => entry.forecast && entry.otherForecast).slice(0, count);
    return (
        <div className="stack">
            {cards.map(entry => {
                const rows = [
                    { name: shortName(names[0]), forecast: entry.forecast! },
                    { name: shortName(names[1]), forecast: entry.otherForecast! },
                ];
                const scores = (log: boolean) =>
                    [
                        { metric: contrast.metricA, values: [entry.valueA, entry.otherValueA] },
                        { metric: contrast.metricB, values: [entry.valueB, entry.otherValueB] },
                    ].filter(score => isLogMetric(score.metric) === log);
                return (
                    <div key={forecastLabel(entry)} className="card mc-forecast-card">
                        <h3>{rich(i18n.t('{{forecast}} <muted>· observed {{observed}}</muted>', { forecast: forecastLabel(entry), observed: number(entry.observed) }), { muted: <span className="muted" /> })}</h3>
                        <div className={`cards cards-${scales.length}`}>
                            {scales.map(log => (
                                <div key={String(log)}>
                                    <p className="muted">{log ? i18n.t('Log scale: log(1 + cases)') : i18n.t('Normal scale: cases')}</p>
                                    <ForecastPairPlot rows={rows} observed={entry.observed} log={log} />
                                    <p className="scale-scores">
                                        {scores(log).map(score => (
                                            <span key={score.metric}>
                                                {rich(i18n.t('{{metric}}: {{first}} <strong>{{firstScore}}</strong>, {{other}} <strong>{{otherScore}}</strong>', {
                                                    metric: metricName(score.metric),
                                                    first: rows[0].name,
                                                    firstScore: number(score.values[0]),
                                                    other: rows[1].name,
                                                    otherScore: number(score.values[1]),
                                                }))}
                                            </span>
                                        ))}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            })}
            <BandLegend miss />
        </div>
    );
};

/** The colour keys of the legends, for `rich`. */
const KEYS = {
    light: <span className="key key-light" />,
    dark: <span className="key key-dark" />,
    median: <span className="key key-median" />,
    observed: <span className="key key-observed" />,
    miss: <span className="key key-miss" />,
};

/** `miss` adds the red line of ForecastPairPlot; SeriesBandPlot does not draw it. */
const BandLegend = ({ miss = false }: { miss?: boolean }) => (
    <p className="legend-line">
        {miss
            ? rich(i18n.t('<light/> 10–90% <dark/> 25–75% <median/> middle line <observed/> real value <miss/> how far off.'), KEYS)
            : rich(i18n.t('<light/> 10–90% <dark/> 25–75% <median/> middle line <observed/> real value.'), KEYS)}
    </p>
);

/**
 * For one backtest, the forecasts each metric weighs most compared with the other one, drawn with their bands, middle
 * line and real value: what metric A cares about on the left, what metric B cares about on the right. Both panels
 * share one axis, in cases or on the log scale.
 */
export const MetricFavourites = ({ contrast, count = 4 }: { contrast: MetricContrast; count?: number }) => {
    // On the log scale when either metric is on log values; follows the metrics when they change.
    const logMetric = isLogMetric(contrast.metricA) || isLogMetric(contrast.metricB);
    const [log, setLog] = useState(logMetric);
    useEffect(() => setLog(logMetric), [logMetric]);
    const withBands = contrast.entries.filter(entry => entry.forecast && entry.shareDifference !== null);
    const sides = [
        { metric: contrast.metricA, rows: withBands.filter(entry => entry.shareDifference! < 0).slice(0, count) },
        { metric: contrast.metricB, rows: withBands.filter(entry => entry.shareDifference! > 0).slice(0, count) },
    ];
    const upTo = Math.max(...sides.flatMap(side => side.rows.map(entry => Math.max(entry.forecast!.q90, entry.observed ?? 0))), 1);
    const highlight = new Map<string, ScatterHighlight>(
        sides.flatMap((side, index) => side.rows.map((entry, rank) => [forecastLabel(entry), { side: index === 0 ? 'a' : 'b', number: rank + 1 }] as const)),
    );
    const toRow = (entry: MetricContrastEntry) => ({
        name: `${highlight.get(forecastLabel(entry))!.number}  ${entry.orgUnit} ${entry.period} +${entry.horizonDistance}`,
        note: `${metricName(contrast.metricA)} ${percent(entry.shareA, 2)} · ${metricName(contrast.metricB)} ${percent(entry.shareB, 2)}`,
        forecast: entry.forecast!,
        observed: entry.observed,
    });
    return (
        <div className="stack">
            <div className="mc-tabs">
                <button className={!log ? 'active' : ''} onClick={() => setLog(false)}>{i18n.t('Cases')}</button>
                <button className={log ? 'active' : ''} onClick={() => setLog(true)}>{i18n.t('Log scale')}</button>
            </div>
            <div className="mc-favourites">
                <div className="mc-favourites-scatter">
                    <ShareScatterPlot points={withBands.map(forecastPoint)} metricA={contrast.metricA} metricB={contrast.metricB} highlight={highlight} />
                </div>
                <div className="mc-favourites-panels">
                    {sides.map((side, index) => (
                        <div key={index === 0 ? 'a' : 'b'} className="card">
                            <h3><i className={`mc-swatch mc-${index === 0 ? 'a' : 'b'}`} aria-hidden="true" />{i18n.t('Weighed most by {{metric}}', { metric: metricName(side.metric) })}</h3>
                            {side.rows.length ? <ForecastPairPlot rows={side.rows.map(toRow)} log={log} upTo={upTo} /> : <p className="muted">{i18n.t('None.')}</p>}
                        </div>
                    ))}
                </div>
            </div>
            <p className="muted">
                {i18n.t('Each row is one forecast (org unit, period, periods ahead) with its share of each metric’s total. The numbers match the dots.')}
            </p>
            <BandLegend miss />
        </div>
    );
};

const SERIES_PLOT = { width: 360, height: 110, left: 40, right: 6, top: 6, bottom: 22 };

/**
 * A small chart of forecasts side by side: one column per period (an org unit over time) or per org unit (one period
 * across the country). Each column has the 10–90% band, the 25–75% band, the middle line and the real value.
 */
export const SeriesBandPlot = ({ columns, log, upTo = 0, line = false }: {
    columns: { label: string; forecast?: ForecastQuantiles; observed: number | null }[];
    log: boolean;
    upTo?: number;
    /** Join the real values with a line, as in an evaluation plot of one org unit over time. */
    line?: boolean;
}) => {
    const transform = log ? Math.log1p : (value: number) => value;
    const highest = Math.max(...columns.map(column => Math.max(column.forecast?.q90 ?? 0, column.observed ?? 0)), upTo, 1);
    const ticks = axisTicks(highest, log);
    const max = transform(ticks[ticks.length - 1]);
    const { width, height, left, right, top, bottom } = SERIES_PLOT;
    const plotHeight = height - top - bottom;
    const yOf = (value: number) => top + plotHeight - (transform(Math.max(0, value)) / max) * plotHeight;
    const step = (width - left - right) / Math.max(columns.length, 1);
    const xOf = (index: number) => left + step * (index + 0.5);
    const barWidth = Math.min(step * 0.7, 18);
    const shownTicks = ticks.length > 3 ? [ticks[0], ticks[Math.floor(ticks.length / 2)], ticks[ticks.length - 1]] : ticks;
    const labelEvery = Math.ceil(columns.length / 5);
    const observedPath = columns
        .map((column, index) => (column.observed === null ? null : `${xOf(index)},${yOf(column.observed)}`))
        .filter(Boolean)
        .join(' ');
    return (
        <svg className="mc-series" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={i18n.t('Forecasts and real values')}>
            {shownTicks.map(tick => (
                <g key={tick} className="mc-grid">
                    <line x1={left} x2={width - right} y1={yOf(tick)} y2={yOf(tick)} />
                    <text x={left - 4} y={yOf(tick) + 3} textAnchor="end">{tick.toLocaleString('en')}</text>
                </g>
            ))}
            {line && <polyline points={observedPath} className="mc-observed-line" />}
            {columns.map((column, index) => {
                const x = xOf(index);
                const { forecast } = column;
                return (
                    <g key={column.label}>
                        {forecast && (
                            <>
                                <rect x={x - barWidth / 2} y={yOf(forecast.q90)} width={barWidth} height={yOf(forecast.q10) - yOf(forecast.q90)} className="band-light" />
                                <rect x={x - barWidth / 2} y={yOf(forecast.q75)} width={barWidth} height={yOf(forecast.q25) - yOf(forecast.q75)} className="band-dark" />
                                <line x1={x - barWidth / 2 - 1} x2={x + barWidth / 2 + 1} y1={yOf(forecast.q50)} y2={yOf(forecast.q50)} className="median-line" />
                            </>
                        )}
                        {column.observed !== null && <circle cx={x} cy={yOf(column.observed)} r={forecast || !line ? 3.5 : 2.5} className="observed-dot" />}
                        {index % labelEvery === 0 && <text x={x} y={height - 6} textAnchor="middle" className="mc-series-label">{column.label}</text>}
                        <title>
                            {forecast
                                ? i18n.t('{{period}}: observed {{observed}}, middle {{middle}}, 10–90% {{low}}–{{high}}', {
                                    period: column.label,
                                    observed: number(column.observed),
                                    middle: number(forecast.q50),
                                    low: number(forecast.q10),
                                    high: number(forecast.q90),
                                })
                                : i18n.t('{{period}}: observed {{observed}}', { period: column.label, observed: number(column.observed) })}
                        </title>
                    </g>
                );
            })}
        </svg>
    );
};

/** The Modeling App's evaluation plot of one forecast window: real values over the backtest, the window's forecasts. */
const WindowPlot = ({ columns }: { columns: { label: string; forecast?: ForecastQuantiles; observed: number | null }[] }) => {
    const data: HighChartsData = {
        periods: columns.map(column => column.label),
        realValues: columns.map(column => column.observed),
        averages: columns.map(column => (column.forecast ? [column.forecast.q50] : null)),
        ranges: columns.map(column => (column.forecast ? [column.forecast.q10, column.forecast.q90] : null)),
        midranges: columns.map(column => (column.forecast ? [column.forecast.q25, column.forecast.q75] : null)),
    };
    // Inside the deck's fit-to-screen zoom, Chrome draws Highcharts' fixed-size SVG narrower than its box. A viewBox
    // makes the chart scale to the box it was sized for.
    const box = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const timer = window.setTimeout(() => {
            const svg = box.current?.querySelector('svg.highcharts-root');
            const width = svg?.getAttribute('width');
            const height = svg?.getAttribute('height');
            if (!svg || !width || !height) return;
            svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
            svg.setAttribute('preserveAspectRatio', 'none');
        }, 0);
        return () => window.clearTimeout(timer);
    }, [columns]);
    return (
        <div className="mc-result-plot" ref={box}>
            <ResultPlot data={data} modelName="" />
        </div>
    );
};

/** What the dots and the small charts of GroupFavourites are, for each way of grouping. */
const groupNote = (by: ContrastGroupBy, horizon: number) => {
    switch (by) {
        case 'orgUnit':
            return i18n.t('One dot per org unit: its forecasts’ total share of each metric, over all horizons. Its forecasts over time, {{horizon}} ahead. The numbers match the dots.', { horizon });
        case 'period':
            return i18n.t('One dot per period: its forecasts’ total share of each metric, over all horizons. Its forecasts across org units, fewest cases first, {{horizon}} ahead. The numbers match the dots.', { horizon });
        case 'split':
            return i18n.t('One dot per forecast window (one org unit, one split): its forecasts’ total share of each metric. Its forecasts with the org unit’s real values over the whole backtest, each on its own scale. The numbers match the dots.');
    }
};

/**
 * The same view as MetricFavourites for groups of forecasts: one dot per org unit (or period) with its total share of
 * each metric, the groups each metric weighs most compared with the other highlighted, and for each a small chart of
 * its forecasts at one horizon.
 */
export const GroupFavourites = ({ contrast, by, count = 3 }: { contrast: MetricContrast; by: ContrastGroupBy; count?: number }) => {
    // On the log scale when either metric is on log values; follows the metrics when they change.
    const logMetric = isLogMetric(contrast.metricA) || isLogMetric(contrast.metricB);
    const [log, setLog] = useState(logMetric);
    useEffect(() => setLog(logMetric), [logMetric]);
    const horizons = [...new Set(contrast.entries.map(entry => entry.horizonDistance))].sort((a, b) => a - b);
    const [horizon, setHorizon] = useState(horizons[0] ?? 1);
    const groups = useMemo(() => groupContrast(contrast.entries, by), [contrast, by]);
    const sides = [
        { metric: contrast.metricA, groups: groups.filter(group => group.shareDifference < 0).slice(0, count) },
        { metric: contrast.metricB, groups: groups.filter(group => group.shareDifference > 0).slice(0, count) },
    ];
    const highlight = new Map<string, ScatterHighlight>(
        sides.flatMap((side, index) => side.groups.map((group, rank) => [group.key, { side: index === 0 ? 'a' : 'b', number: rank + 1 }] as const)),
    );
    // For a forecast window: every period of its org unit, the window's forecasts at their periods, like an evaluation plot.
    const observedAt = useMemo(() => {
        const map = new Map<string, number | null>();
        for (const entry of contrast.entries) map.set(`${entry.orgUnit} ${entry.period}`, entry.observed);
        return map;
    }, [contrast]);
    const periods = useMemo(() => [...new Set(contrast.entries.map(entry => entry.period))].sort(), [contrast]);
    const windowColumns = (entries: MetricContrastEntry[]) => {
        const forecastAt = new Map(entries.map(entry => [entry.period, entry.forecast ?? undefined]));
        const orgUnit = entries[0].orgUnit;
        return periods.map(period => ({ label: period, forecast: forecastAt.get(period), observed: observedAt.get(`${orgUnit} ${period}`) ?? null }));
    };
    const columnsOf = (entries: MetricContrastEntry[]) =>
        by === 'split' ? windowColumns(entries) : entries
            .filter(entry => entry.horizonDistance === horizon && entry.forecast)
            .sort((a, b) => (by === 'orgUnit' ? a.period.localeCompare(b.period) : (a.observed ?? 0) - (b.observed ?? 0)))
            .map(entry => ({ label: by === 'orgUnit' ? entry.period : entry.orgUnit, forecast: entry.forecast!, observed: entry.observed }));
    const upTo = Math.max(
        ...sides.flatMap(side => side.groups.flatMap(group => columnsOf(group.entries).map(column => Math.max(column.forecast?.q90 ?? 0, column.observed ?? 0)))),
        1,
    );
    return (
        <div className="stack">
            <div className="mc-controls-row">
                {by !== 'split' && (
                    <div className="mc-tabs">
                        <button className={!log ? 'active' : ''} onClick={() => setLog(false)}>{i18n.t('Cases')}</button>
                        <button className={log ? 'active' : ''} onClick={() => setLog(true)}>{i18n.t('Log scale')}</button>
                    </div>
                )}
                <div className="mc-tabs">
                    {by !== 'split' && horizons.map(h => (
                        <button key={h} className={horizon === h ? 'active' : ''} onClick={() => setHorizon(h)}>{i18n.t('{{horizon}} ahead', { horizon: h })}</button>
                    ))}
                </div>
            </div>
            <div className="mc-favourites mc-favourites-3">
                <div className="mc-favourites-scatter">
                    <ShareScatterPlot
                        points={groups.map(group => ({ ...group, label: group.key }))}
                        metricA={contrast.metricA}
                        metricB={contrast.metricB}
                        highlight={highlight}
                    />
                </div>
                <>
                    {sides.map((side, index) => (
                        <div key={index === 0 ? 'a' : 'b'} className="card mc-group-panel">
                            <h3><i className={`mc-swatch mc-${index === 0 ? 'a' : 'b'}`} aria-hidden="true" />{i18n.t('Weighed most by {{metric}}', { metric: metricName(side.metric) })}</h3>
                            {side.groups.length ? side.groups.map((group, rank) => (
                                <div key={group.key} className="mc-group">
                                    <div className="mc-group-name">
                                        <strong>
                                            {by === 'split'
                                                ? i18n.t('{{number}}  {{orgUnit}}, from {{split}}', { number: rank + 1, orgUnit: group.key.slice(0, group.key.indexOf(' ')), split: group.key.slice(group.key.indexOf(' ') + 1) })
                                                : `${rank + 1}  ${group.key}`}
                                        </strong>
                                        <span className="muted">
                                            {metricName(contrast.metricA)} {percent(group.shareA)} · {metricName(contrast.metricB)} {percent(group.shareB)}
                                        </span>
                                    </div>
                                    {by === 'split'
                                        ? <WindowPlot columns={columnsOf(group.entries)} />
                                        : <SeriesBandPlot columns={columnsOf(group.entries)} log={log} upTo={upTo} />}
                                </div>
                            )) : <p className="muted">{i18n.t('None.')}</p>}
                        </div>
                    ))}
                </>
            </div>
            <p className="muted">{groupNote(by, horizon)}</p>
            {by === 'split'
                ? <p className="legend-line">{i18n.t('Orange: real values. Blue line: middle of the forecast. Bands: 50% and 80% intervals, as in the Modeling App.')}</p>
                : <BandLegend />}
        </div>
    );
};

/**
 * Which properties of a forecast make one metric weigh it more than the other: one bar per factor, from a linear
 * regression of log(share of B / share of A). A bar to the right: the more of the factor, the more metric B weighs the
 * forecast compared with metric A; to the left, the more metric A does. Length: the change for one standard deviation.
 */
export const ContrastFactors = ({ contrast }: { contrast: MetricContrast }) => {
    const result = useMemo(() => explainContrast(contrast), [contrast]);
    if (!result) return <p className="muted">{i18n.t('Too few forecasts with both shares above 0 to say what drives the difference.')}</p>;
    const max = Math.max(...result.effects.map(item => Math.abs(item.effect)), 1e-9);
    return (
        <div className="mc-factors">
            <h3>{i18n.t('What drives the difference')}</h3>
            <div className="mc-factor-head muted">
                <span />
                <span>{i18n.t('← {{metric}} weighs it more', { metric: metricName(contrast.metricA) })}</span>
                <span>{i18n.t('{{metric}} weighs it more →', { metric: metricName(contrast.metricB) })}</span>
            </div>
            {result.effects.map(({ factor, effect }) => {
                const width = (Math.abs(effect) / max) * 50;
                return (
                    <div className="mc-factor" key={factor.id} title={i18n.t('{{effect}} per standard deviation', { effect: `${effect >= 0 ? '+' : ''}${effect.toFixed(2)}` })}>
                        <span>{i18n.t(factor.name)}</span>
                        <div className="mc-diverging mc-factor-bar">
                            <div className="mc-axis-line" />
                            <div className={`mc-bar mc-${effect >= 0 ? 'b' : 'a'}`} style={{ left: `${effect >= 0 ? 50 : 50 - width}%`, width: `${width}%` }} />
                        </div>
                        <span className="mc-factor-value">{effect >= 0 ? '+' : '−'}{Math.abs(effect).toFixed(2)}</span>
                    </div>
                );
            })}
            <p className="muted">
                {rich(i18n.t(
                    'The more of a factor, the more the side its bar points to weighs a forecast. Together they explain <strong>{{share}}%</strong> of the difference ({{forecasts}} forecasts, linear model). Bars: change in log(share of {{metricB}} / share of {{metricA}}) for one standard deviation more.',
                    { share: Math.round(result.r2 * 100), forecasts: result.n, metricB: metricName(contrast.metricB), metricA: metricName(contrast.metricA) },
                ))}
            </p>
        </div>
    );
};
