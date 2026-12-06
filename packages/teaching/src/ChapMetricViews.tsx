import './teaching.css';
import './metrics.css';
import { useState } from 'react';
import type { ChapBacktestScores, ChapMetricId } from '@learning-material/data';
import { i18n, rich } from '@learning-material/deck';
import { bandWidthVariants, bestChapScores, formatChapScore, rankByChapScore, splitModelName } from './chapScores';
import { METRICS, metricById, skillRatio } from './metrics';

/** A configured model's name, as Chap gives it: the model template, with the configuration under it. */
export const ModelName = ({ name }: { name: string }) => {
    const { template, configuration } = splitModelName(name);
    return (
        <span className="model-name">
            {template}
            {configuration && <span className="metric-plain">{configuration}</span>}
        </span>
    );
};

const metricName = (id: ChapMetricId) => (id === 'crps' ? i18n.t('CRPS (cases)') : metricById(id).name);

/** Where the scores come from, under each table. */
export const ChapScoresSource = ({ backtests }: { backtests: ChapBacktestScores[] }) => {
    const first = backtests[0];
    if (!first) return null;
    const unit = first.periodType ?? 'period';
    const values = { periods: first.periods, splits: first.splits, orgUnits: first.orgUnits, dataset: first.dataset, unit };
    return (
        <p className="muted">
            {unit === 'week'
                ? i18n.t('Chap’s own scores. Each backtest forecast {{periods}} weeks ahead from {{splits}} points in time, for {{orgUnits}} org units in “{{dataset}}”. The cases are simulated.', values)
                : unit === 'month'
                    ? i18n.t('Chap’s own scores. Each backtest forecast {{periods}} months ahead from {{splits}} points in time, for {{orgUnits}} org units in “{{dataset}}”. The cases are simulated.', values)
                    : i18n.t('Chap’s own scores. Each backtest forecast {{periods}} {{unit}}s ahead from {{splits}} points in time, for {{orgUnits}} org units in “{{dataset}}”. The cases are simulated.', values)}
        </p>
    );
};

const Bar = ({ value, max, best, label }: { value: number; max: number; best: boolean; label: string }) => (
    <span className="bar-cell">
        <span className={best ? 'bar bar-best' : 'bar'} style={{ width: `${max > 0 ? (value / max) * 100 : 0}%` }} />
        <span className="bar-value">{label}{best && ' ★'}</span>
    </span>
);

/** One metric for every backtest on the dataset, best first. */
export const ChapMetricByModel = ({ backtests, metric: id }: { backtests: ChapBacktestScores[]; metric: ChapMetricId }) => {
    const ranked = rankByChapScore(backtests, id);
    const best = new Set(bestChapScores(ranked, id));
    const max = Math.max(...ranked.map(item => item.metrics[id] ?? 0), id === 'coverage_10_90' ? 1 : 0);
    return (
        <div className="scoreboard-wrap">
            <table className="scoreboard">
                <thead>
                    <tr>
                        <th scope="col">{i18n.t('Configured model')}</th>
                        <th scope="col">{metricName(id)}</th>
                    </tr>
                </thead>
                <tbody>
                    {ranked.map((item, row) => (
                        <tr key={item.id}>
                            <th scope="row"><ModelName name={item.model} /></th>
                            <td><Bar value={item.metrics[id] ?? 0} max={max} best={best.has(row)} label={formatChapScore(id, item.metrics[id])} /></td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <ChapScoresSource backtests={backtests} />
        </div>
    );
};

/** All six headline metrics for every backtest: do they agree on the best? */
export const ChapMetricsScoreboard = ({ backtests }: { backtests: ChapBacktestScores[] }) => {
    const best = METRICS.map(metric => new Set(bestChapScores(backtests, metric.id)));
    return (
        <div className="stack">
            <div className="scoreboard-wrap">
                <table className="scoreboard scoreboard-metrics">
                    <thead>
                        <tr>
                            <th scope="col">{i18n.t('Configured model')}</th>
                            {METRICS.map(metric => <th key={metric.id} scope="col">{metric.name}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {backtests.map((item, row) => (
                            <tr key={item.id}>
                                <th scope="row"><ModelName name={item.model} /></th>
                                {METRICS.map((metric, column) => (
                                    <td key={metric.id} className={best[column].has(row) ? 'cell-best' : undefined}>
                                        {formatChapScore(metric.id, item.metrics[metric.id])}{best[column].has(row) && ' ★'}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <p className="muted">{i18n.t('★ best in the column: the lowest score, or for coverage reaching Chap’s 80% target (or coming closest).')}</p>
            <ChapScoresSource backtests={backtests} />
        </div>
    );
};

const signedPercent = (share: number) => (Number.isFinite(share) ? `${share >= 0 ? '+' : '−'}${Math.abs(Math.round(share * 100))}%` : '–');

/** Chap's comparison with a reference: how much better or worse each configured model scores, on the error metrics. */
export const ChapSkillTable = ({ backtests, reference: initial }: { backtests: ChapBacktestScores[]; reference: string }) => {
    const [reference, setReference] = useState(initial);
    const errorMetrics = METRICS.filter(metric => metric.goal === 'lower');
    const referenceRow = backtests.find(item => item.model === reference) ?? backtests[0];
    return (
        <div className="stack">
            <div className="callout">
                <p><strong>{i18n.t('Compared with:')}</strong></p>
                <div className="chips" role="radiogroup" aria-label={i18n.t('Reference model')}>
                    {backtests.map(item => (
                        <button
                            key={item.id}
                            type="button"
                            role="radio"
                            aria-checked={item === referenceRow}
                            className={item === referenceRow ? 'chip chip-on' : 'chip'}
                            onClick={() => setReference(item.model)}
                        >
                            {item.model}
                        </button>
                    ))}
                </div>
            </div>
            <div className="scoreboard-wrap">
                <table className="scoreboard">
                    <thead>
                        <tr>
                            <th scope="col">{i18n.t('Configured model')}</th>
                            {errorMetrics.map(metric => <th key={metric.id} scope="col">{metric.name}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {backtests.map(item => (
                            <tr key={item.id} aria-current={item === referenceRow ? 'true' : undefined}>
                                <th scope="row"><ModelName name={item.model} /></th>
                                {errorMetrics.map(metric => {
                                    if (item === referenceRow) return <td key={metric.id} className="muted">{i18n.t('reference')}</td>;
                                    const skill = skillRatio(item.metrics[metric.id] ?? Number.NaN, referenceRow.metrics[metric.id] ?? Number.NaN);
                                    return <td key={metric.id} className={skill > 0 ? 'skill-better' : skill < 0 ? 'skill-worse' : undefined}>{signedPercent(skill)}</td>;
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <p className="muted">
                {i18n.t('+20% means a 20% smaller error than the reference; −50% means 50% larger. Coverage is not in the table: Chap compares it with its 80% target instead.')}
            </p>
        </div>
    );
};

const spreadLabel = (spread: number) => (spread === 0 ? i18n.t('None') : spread === 1 ? i18n.t('Normal') : i18n.t('{{spread}}× as wide', { spread }));

/**
 * The configurations of `configurable_baseline_model` that share one middle line and differ only in band width, with
 * the metrics given: which move with the band, and where each is best.
 */
export const ChapBandWidths = ({ backtests, metrics }: { backtests: ChapBacktestScores[]; metrics: ChapMetricId[] }) => {
    const variants = bandWidthVariants(backtests);
    const rows = variants.map(item => item.backtest);
    const best = metrics.map(id => new Set(bestChapScores(rows, id)));
    return (
        <div className="stack">
            <div className="scoreboard-wrap">
                <table className="scoreboard">
                    <thead>
                        <tr>
                            <th scope="col">{i18n.t('Configuration')}</th>
                            <th scope="col">{i18n.t('Band')}</th>
                            {metrics.map(id => <th key={id} scope="col">{metricName(id)}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {variants.map(({ backtest, spread }, row) => (
                            <tr key={backtest.id}>
                                <th scope="row"><ModelName name={backtest.model} /></th>
                                <td>{spreadLabel(spread)}</td>
                                {metrics.map((id, column) => (
                                    <td key={id} className={best[column].has(row) ? 'cell-best' : undefined}>
                                        {formatChapScore(id, backtest.metrics[id])}{best[column].has(row) && ' ★'}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <p className="muted">
                {rich(i18n.t('The same middle line in every row: only <code>spread_factor</code>, the width of the band, changes. ★ best in the column.'))}
            </p>
            <ChapScoresSource backtests={backtests} />
        </div>
    );
};
