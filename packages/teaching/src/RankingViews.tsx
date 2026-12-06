import './teaching.css';
import './metrics.css';
import './ranking.css';
import { useMemo, useState } from 'react';
import { getPeriodNameFromId } from '@chap-blocks/ui';
import type { DistrictSeries } from '@learning-material/data';
import { i18n } from '@learning-material/deck';
import { BASELINES, baselineById, type BaselineId } from './baselines';
import { INCIDENCE_PER, meanCorrelation, rankForecasts, type DistrictForecast } from './ranking';

export * from './ranking';

const RANKING_HORIZON = 6;
const cases = (value: number) => Math.round(value).toLocaleString('en');
const incidence = (value: number) => value.toFixed(1);
const score = (value: number) => (Number.isFinite(value) ? value.toFixed(2) : i18n.t('not defined'));
const shortName = (name: string) => name.replace(/ district$/, '');

const SLOPE = { width: 560, rowHeight: 27, top: 24, left: 190, right: 190 };

/** The districts in forecast order on the left and in real order on the right, one line per district. */
const RankSlope = ({ districts }: { districts: DistrictForecast[] }) => {
    const byForecast = [...districts].sort((a, b) => b.forecastIncidence - a.forecastIncidence);
    const byObserved = [...districts].sort((a, b) => b.observedIncidence - a.observedIncidence);
    const height = SLOPE.top + districts.length * SLOPE.rowHeight;
    const yOf = (index: number) => SLOPE.top + index * SLOPE.rowHeight + SLOPE.rowHeight / 2;
    const xLeft = SLOPE.left;
    const xRight = SLOPE.width - SLOPE.right;
    return (
        <svg className="rank-slope" viewBox={`0 0 ${SLOPE.width} ${height}`} role="img" aria-label={i18n.t('Districts ordered by forecast and by real cases')}>
            <text x={xLeft} y={13} className="rank-head" textAnchor="end">{i18n.t('Forecast order')}</text>
            <text x={xRight} y={13} className="rank-head">{i18n.t('Real order')}</text>
            {byForecast.map((district, index) => {
                const real = byObserved.findIndex(item => item.id === district.id);
                const moved = Math.abs(real - index);
                return (
                    <g key={district.id}>
                        <line x1={xLeft + 8} x2={xRight - 8} y1={yOf(index)} y2={yOf(real)} className={moved === 0 ? 'rank-line rank-same' : moved === 1 ? 'rank-line rank-near' : 'rank-line rank-far'} />
                        <text x={xLeft} y={yOf(index) + 5} className="rank-label" textAnchor="end">
                            <title>{i18n.t('{{district}}: {{cases}} cases forecast, {{people}} people', { district: district.name, cases: cases(district.forecast), people: cases(district.population) })}</title>
                            {index + 1}. {shortName(district.name)} <tspan className="rank-value">{incidence(district.forecastIncidence)}</tspan>
                        </text>
                    </g>
                );
            })}
            {byObserved.map((district, index) => (
                <text key={district.id} x={xRight} y={yOf(index) + 5} className="rank-label">
                    <title>{i18n.t('{{district}}: {{cases}} cases, {{people}} people', { district: district.name, cases: cases(district.observed), people: cases(district.population) })}</title>
                    {index + 1}. {shortName(district.name)} <tspan className="rank-value">{incidence(district.observedIncidence)}</tspan>
                </text>
            ))}
        </svg>
    );
};

/**
 * The org unit ranking metric on a region of districts: one forecast per district from the last month seen, and for
 * each month ahead, how well the forecast puts the districts in the right order.
 */
export const OrgUnitRankingDemo = ({ districts, initialLastSeen = '202403', initialHorizon = 2 }: {
    districts: DistrictSeries[]; initialLastSeen?: string; initialHorizon?: number;
}) => {
    const origins = useMemo(() => {
        const cases = districts[0]?.cases ?? [];
        return cases.slice(12, Math.max(12, cases.length - RANKING_HORIZON)).map(point => point.period);
    }, [districts]);
    const [baseline, setBaseline] = useState<BaselineId>('seasonal_median');
    const [chosen, setChosen] = useState(initialLastSeen);
    const [horizon, setHorizon] = useState(initialHorizon);
    const lastSeen = origins.includes(chosen) ? chosen : origins[origins.length - 1];
    const months = useMemo(
        () => (lastSeen ? rankForecasts(districts, baselineById(baseline).forecast, lastSeen, RANKING_HORIZON) : []),
        [districts, baseline, lastSeen],
    );
    const month = months[Math.min(horizon, months.length) - 1];
    if (districts.length < 2 || !month) return <p className="muted">{i18n.t('A ranking needs at least two org units with enough history.')}</p>;
    return (
        <div className="stack ranking">
            <div className="toolbar">
                <label className="ranking-pick">
                    {i18n.t('Last month seen')}
                    <select value={lastSeen} onChange={event => setChosen(event.target.value)}>
                        {origins.map(period => <option key={period} value={period}>{getPeriodNameFromId(period)}</option>)}
                    </select>
                </label>
                <div className="chips" role="radiogroup" aria-label={i18n.t('Baseline')}>
                    {BASELINES.map(item => (
                        <button key={item.id} type="button" role="radio" aria-checked={item.id === baseline}
                            className={item.id === baseline ? 'chip chip-on' : 'chip'} onClick={() => setBaseline(item.id)}>
                            {i18n.t(item.name)}
                        </button>
                    ))}
                </div>
            </div>
            <div className="split split-wide">
                <div className="split-main">
                    <div className="segmented" role="radiogroup" aria-label={i18n.t('Months ahead')}>
                        {months.map(item => (
                            <button key={item.period} type="button" role="radio" aria-checked={item.horizon === month.horizon}
                                className={item.horizon === month.horizon ? 'segment segment-on' : 'segment'} onClick={() => setHorizon(item.horizon)}>
                                {getPeriodNameFromId(item.period, 'short').split(' ')[0]}
                            </button>
                        ))}
                    </div>
                    <div className="chart">
                        <RankSlope districts={month.districts} />
                    </div>
                </div>
                <div className="metric-column">
                    <div className="metric">
                        <span className="metric-value">{score(month.correlation)}</span>
                        <span className="metric-label">
                            {i18n.t('Ranking in {{month}}, {{count}} months ahead', {
                                month: getPeriodNameFromId(month.period),
                                count: month.horizon,
                                defaultValue: 'Ranking in {{month}}, {{count}} month ahead',
                                defaultValue_plural: 'Ranking in {{month}}, {{count}} months ahead',
                            })}
                        </span>
                    </div>
                    <div className="metric">
                        <span className="metric-value">{score(meanCorrelation(months))}</span>
                        <span className="metric-label">{i18n.t('Org unit ranking: the average over the {{months}} months', { months: months.length })}</span>
                    </div>
                    <p className="muted">
                        {i18n.t('Ranked by cases per {{people}} people, so a big district does not top the list just by being big. 1: the right order. 0: no better than random. Only the order counts, not how close the numbers are.', { people: cases(INCIDENCE_PER) })}
                    </p>
                </div>
            </div>
        </div>
    );
};
