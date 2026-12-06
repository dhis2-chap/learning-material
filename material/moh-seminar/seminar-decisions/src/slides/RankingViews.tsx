import './views.css';
import './ranking.css';
import { useMemo, useState } from 'react';
import { i18n } from '@learning-material/deck';
import { chap } from '../chap-data';
import { closeBelowCut, INCIDENCE_PER, rankOrgUnits, type ForecastRow, type Measure } from '../decisions';
import { longWeek } from './periods';
import { provinceName } from './provinces';

// The latest forecast of the deck's snapshot for every org unit of the prediction setup (`ranking` in chap-data.ts),
// ranked for one week. Chap knows the org units by id only; the rows show the province names in provinces.ts.

const { periods, orgUnits } = chap.data.ranking;

export const rowsFor = (week: number): ForecastRow[] =>
    orgUnits.map(unit => ({ id: unit.id, population: unit.population, ...unit.weeks[week] }));

const TOPS = [3, 5, 8];
const ROW = 21;
const PLOT = { width: 760, left: 210, right: 70, top: 6 };

const people = INCIDENCE_PER.toLocaleString('en');
const shown = (value: number) => value.toFixed(value >= 10 ? 0 : 1);

/**
 * The org units in the order of their median forecast, with a line under the first few: the ones a limited resource
 * would go to. `bands` adds the 80% band to every row and marks the org units below the line that could belong above.
 */
export const RankingDemo = ({ initialMeasure = 'incidence', initialBands = false }: { initialMeasure?: Measure; initialBands?: boolean }) => {
    const [week, setWeek] = useState(0);
    const [measure, setMeasure] = useState<Measure>(initialMeasure);
    const [top, setTop] = useState(5);
    const [bands, setBands] = useState(initialBands);
    const ranked = useMemo(() => rankOrgUnits(rowsFor(week), measure), [week, measure]);
    const byCases = useMemo(() => rankOrgUnits(rowsFor(week), 'cases'), [week]);
    const byIncidence = useMemo(() => rankOrgUnits(rowsFor(week), 'incidence'), [week]);
    if (ranked.length < 2) {
        return (
            <p className="muted">
                {measure === 'incidence' ? i18n.t('A ranking needs at least two org units with a population.') : i18n.t('A ranking needs at least two org units.')}
            </p>
        );
    }

    const close = bands ? closeBelowCut(ranked, top) : [];
    const cut = ranked[Math.min(top, ranked.length) - 1];
    const max = Math.max(...ranked.map(row => (bands ? row.shown.high : row.shown.median))) * 1.04 || 1;
    const plotWidth = PLOT.width - PLOT.left - PLOT.right;
    const x = (value: number) => PLOT.left + (value / max) * plotWidth;
    const height = PLOT.top + ranked.length * ROW + 6;
    // The org unit with most people: where it stands by cases and by cases per person.
    const largest = [...orgUnits].filter(unit => unit.population).sort((a, b) => (b.population ?? 0) - (a.population ?? 0))[0];
    const rankOf = (list: typeof ranked, id?: string) => list.find(row => row.id === id)?.rank;
    return (
        <div className="stack decision-view rank-view">
            <div className="toolbar">
                <label className="decision-pick">
                    {i18n.t('Week')}
                    <select value={week} onChange={event => setWeek(Number(event.target.value))}>
                        {periods.map((period, index) => (
                            <option key={period} value={index}>
                                {i18n.t('{{week}}, {{count}} weeks ahead', {
                                    week: longWeek(period),
                                    count: index + 1,
                                    defaultValue: '{{week}}, {{count}} week ahead',
                                    defaultValue_plural: '{{week}}, {{count}} weeks ahead',
                                })}
                            </option>
                        ))}
                    </select>
                </label>
                <div className="segmented" role="radiogroup" aria-label={i18n.t('Rank by')}>
                    {([['cases', i18n.t('Cases')], ['incidence', i18n.t('Cases per {{people}} people', { people })]] as const).map(([id, label]) => (
                        <button key={id} type="button" role="radio" aria-checked={measure === id}
                            className={measure === id ? 'segment segment-on' : 'segment'} onClick={() => setMeasure(id)}>
                            {label}
                        </button>
                    ))}
                </div>
                <span className="decision-pick">
                    {i18n.t('Enough for')}
                    <span className="segmented" role="radiogroup" aria-label={i18n.t('How many org units the resource covers')}>
                        {TOPS.map(count => (
                            <button key={count} type="button" role="radio" aria-checked={top === count}
                                className={top === count ? 'segment segment-on' : 'segment'} onClick={() => setTop(count)}>
                                {count}
                            </button>
                        ))}
                    </span>
                </span>
                <label className="rank-check">
                    <input type="checkbox" checked={bands} onChange={event => setBands(event.target.checked)} />
                    {i18n.t('Show the 80% band')}
                </label>
            </div>
            <div className="split split-wide">
                <div className="split-main">
                    <svg className="rank-svg" viewBox={`0 0 ${PLOT.width} ${height}`} role="img"
                        aria-label={measure === 'cases'
                            ? i18n.t('The org units ranked by median forecast cases in {{week}}', { week: longWeek(periods[week]) })
                            : i18n.t('The org units ranked by median forecast cases per {{people}} people in {{week}}', { people, week: longWeek(periods[week]) })}>
                        {bands && cut && <line className="rank-cut-median" x1={x(cut.shown.median)} x2={x(cut.shown.median)} y1={PLOT.top} y2={height - 6} />}
                        {ranked.map((row, index) => {
                            const y = PLOT.top + index * ROW;
                            const inside = index < top;
                            const isClose = close.some(item => item.id === row.id);
                            return (
                                <g key={row.id} className={[inside ? 'rank-in' : 'rank-out', isClose ? 'rank-close' : ''].join(' ')}>
                                    <text x={34} y={y + 15} textAnchor="end">{row.rank}.</text>
                                    <text x={44} y={y + 15}>{provinceName(row.id)}</text>
                                    <rect className="rank-bar" x={PLOT.left} y={y + 4} width={Math.max(1, x(row.shown.median) - PLOT.left)} height={ROW - 9} />
                                    {bands && (
                                        <line className="rank-band" x1={x(row.shown.low)} x2={x(row.shown.high)} y1={y + ROW / 2} y2={y + ROW / 2} />
                                    )}
                                    <text className="rank-value" x={(bands ? x(row.shown.high) : x(row.shown.median)) + 8} y={y + 15}>{shown(row.shown.median)}</text>
                                </g>
                            );
                        })}
                        {top < ranked.length && (
                            <line className="rank-cut" x1={0} x2={PLOT.width} y1={PLOT.top + top * ROW} y2={PLOT.top + top * ROW} />
                        )}
                    </svg>
                    <p className="legend-line">
                        <span>
                            <span className="key key-bar" />
                            {' '}
                            {measure === 'incidence' ? i18n.t('median forecast, cases per {{people}} people', { people }) : i18n.t('median forecast, cases')}
                        </span>
                        {bands && <span><span className="key key-band" /> {i18n.t('80% band')}</span>}
                        {bands && <span><span className="key key-close" /> {i18n.t('band reaches above number {{top}}’s median', { top })}</span>}
                    </p>
                </div>
                <div className="metric-column">
                    {bands ? (
                        <div className="metric">
                            <span className="metric-value">{i18n.t('{{close}} of {{below}}', { close: close.length, below: ranked.length - Math.min(top, ranked.length) })}</span>
                            <span className="metric-label">{i18n.t('org units below the line have a band that reaches above number {{top}}’s median', { top })}</span>
                        </div>
                    ) : (
                        <div className="metric">
                            <span className="metric-value">{rankOf(byCases, largest?.id)} → {rankOf(byIncidence, largest?.id)}</span>
                            <span className="metric-label">{i18n.t('the org unit with most people: its place by cases, then by cases per {{people}} people', { people })}</span>
                        </div>
                    )}
                    <div className="metric">
                        <span className="metric-label">{i18n.t('Above the red line')}</span>
                        <p>{i18n.t('The {{units}} org units a resource that is enough for {{top}} would go to.', { units: Math.min(top, ranked.length), top })}</p>
                    </div>
                    <p className="muted">{i18n.t('The org units are the provinces of Laos. The case numbers are simulated.')}</p>
                </div>
            </div>
        </div>
    );
};
