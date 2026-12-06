import './teaching.css';
import { useMemo } from 'react';
import { ResultPlot, getPeriodNameFromId } from '@chap-blocks/ui';
import {
    BACKTEST_HORIZON,
    TEST_YEARS,
    backtest,
    coverage80,
    meanAbsoluteError,
    meanBandWidth,
    toResultPlotData,
    type TestYear,
} from './backtest';
import { BASELINES, baselineById, type Baseline, type BaselineId } from './baselines';
import { nextMonths, type CaseSeries } from '@learning-material/data';
import { useChoices } from './store';
import { i18n, N_ } from '@learning-material/deck';

const percent = (share: number) => `${Math.round(share * 100)}%`;
const testYearOf = (year: string) => TEST_YEARS.find(item => item.year === year) ?? TEST_YEARS[0];

const score = (data: CaseSeries, baseline: Baseline, testYear: TestYear) => {
    const points = backtest(data.cases, baseline.forecast, testYear.splits, BACKTEST_HORIZON);
    return { baseline, points, mae: meanAbsoluteError(points), coverage: coverage80(points), width: meanBandWidth(points) };
};

/** About 8 in 10 real values inside the 10–90% band; the same rule on every slide. */
const isHonest = (coverage: number) => coverage >= 0.65 && coverage <= 0.95;

const coverageVerdict = (coverage: number) => {
    if (coverage < 0.65) return i18n.t('Too sure of itself: the real value fell outside the band too often.');
    if (coverage > 0.95) return i18n.t('Catches almost everything. Check that the band is not uselessly wide.');
    return i18n.t('About right: roughly 8 in 10 real values fell inside.');
};

export const YearToggle = () => {
    const [{ testYear }, update] = useChoices();
    return (
        <div className="segmented" role="radiogroup" aria-label={i18n.t('Test year')}>
            {TEST_YEARS.map(item => (
                <button
                    key={item.year}
                    type="button"
                    role="radio"
                    aria-checked={item.year === testYear}
                    className={item.year === testYear ? 'segment segment-on' : 'segment'}
                    onClick={() => update({ testYear: item.year })}
                >
                    {i18n.t(item.label)}
                </button>
            ))}
        </div>
    );
};

export const BaselineChips = () => {
    const [{ baseline }, update] = useChoices();
    return (
        <div className="chips" role="radiogroup" aria-label={i18n.t('Baseline model')}>
            {BASELINES.map(item => (
                <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={item.id === baseline}
                    className={item.id === baseline ? 'chip chip-on' : 'chip'}
                    onClick={() => update({ baseline: item.id })}
                >
                    {i18n.t(item.name)}
                </button>
            ))}
        </div>
    );
};

/** Four rounds of "pretend it is this month": what the model sees, and which months it must forecast. Give `year` to fix it. */
export const BacktestTimeline = ({ year: fixedYear }: { year?: string } = {}) => {
    const [{ testYear }] = useChoices();
    const year = testYearOf(fixedYear ?? testYear);
    const months = nextMonths(`${Number(year.year) - 1}12`, 12);
    return (
        <div className="timeline">
            {!fixedYear && <YearToggle />}
            {year.splits.map((split, round) => {
                const start = months.indexOf(split);
                const lastSeen = start > 0 ? months[start - 1] : `${Number(year.year) - 1}12`;
                return (
                    <div key={split} className="timeline-row">
                        <span className="timeline-label">{i18n.t('Round {{round}}', { round: round + 1 })}</span>
                        <span className="timeline-history" title={i18n.t('Data the model may use')}>{i18n.t('Jan 2020 – {{lastSeen}}', { lastSeen: getPeriodNameFromId(lastSeen, 'short') })}</span>
                        {months.map((month, index) => (
                            <span
                                key={month}
                                className={
                                    index < start
                                        ? 'cell cell-seen'
                                        : index < start + BACKTEST_HORIZON
                                            ? 'cell cell-test'
                                            : 'cell cell-future'
                                }
                                title={getPeriodNameFromId(month)}
                            >
                                {getPeriodNameFromId(month, 'short').slice(0, 3)}
                            </span>
                        ))}
                    </div>
                );
            })}
            <p className="legend">
                <span className="cell cell-seen" /> {i18n.t('the model may use it')}
                <span className="cell cell-test" /> {i18n.t('hidden, forecast, then compared')}
                <span className="cell cell-future" /> {i18n.t('not used in this round')}
            </p>
        </div>
    );
};

/**
 * One baseline, one test year: the chart, and three numbers in plain words.
 * Give `year` and/or `baseline` to fix them for a presented slide; only the others can be switched.
 */
export const BacktestView = ({ data, year: fixedYear, baseline: fixedBaseline }: { data: CaseSeries; year?: string; baseline?: BaselineId }) => {
    const [choices] = useChoices();
    const selected = fixedBaseline ?? choices.baseline;
    const year = testYearOf(fixedYear ?? choices.testYear);
    const result = useMemo(() => score(data, baselineById(selected), year), [data, selected, year]);
    const window = data.cases.filter(point => point.period >= `${Number(year.year) - 1}01` && point.period <= `${year.year}12`);
    return (
        <div className="stack">
            {!(fixedYear && fixedBaseline) && (
                <div className="toolbar">
                    {!fixedYear && <YearToggle />}
                    {!fixedBaseline && <BaselineChips />}
                </div>
            )}
            <div className="split split-wide">
                <div className="chart">
                    <ResultPlot data={toResultPlotData(window, result.points)} modelName={i18n.t(result.baseline.name)} />
                </div>
                <div className="metric-column">
                    <div className="metric">
                        <span className="metric-value">{Math.round(result.mae)}</span>
                        <span className="metric-label">{i18n.t('cases off, on average')}</span>
                        <p>{i18n.t('The blue line missed the orange line by about {{cases}} cases a month. Lower is better.', { cases: Math.round(result.mae) })}</p>
                    </div>
                    <div className="metric">
                        <span className="metric-value">{percent(result.coverage)}</span>
                        <span className="metric-label">{i18n.t('inside the light band')}</span>
                        <div className="gauge" aria-hidden="true">
                            <span className="gauge-fill" style={{ width: percent(result.coverage) }} />
                            <span className="gauge-target" />
                        </div>
                        <p>{coverageVerdict(result.coverage)} {i18n.t('Aim for about 80%.')}</p>
                    </div>
                    <div className="metric">
                        <span className="metric-value">±{Math.round(result.width / 2)}</span>
                        <span className="metric-label">{i18n.t('cases, half the band width')}</span>
                        <p>{i18n.t('A narrow band is only good if the real values still land inside it.')}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

const Bar = ({ value, max, best }: { value: number; max: number; best: boolean }) => (
    <span className="bar-cell">
        <span className={best ? 'bar bar-best' : 'bar'} style={{ width: `${(value / max) * 100}%` }} />
        <span className="bar-value">{Math.round(value)}{best && ' ★'}</span>
    </span>
);

/** Every baseline in both test years, so the room can see that the ranking depends on the year. `fixed`: rows cannot be picked. */
export const Scoreboard = ({ data, fixed = false }: { data: CaseSeries; fixed?: boolean }) => {
    const [{ baseline: chosen }, update] = useChoices();
    const selected = fixed ? null : chosen;
    const scores = useMemo(
        () => TEST_YEARS.map(year => ({ year, results: BASELINES.map(baseline => score(data, baseline, year)) })),
        [data],
    );
    const maxError = Math.max(...scores.flatMap(({ results }) => results.map(result => result.mae)));
    return (
        <div className="scoreboard-wrap">
            <table className={fixed ? 'scoreboard scoreboard-fixed' : 'scoreboard'}>
                <thead>
                    <tr>
                        <th scope="col" rowSpan={2}>{i18n.t('Baseline')}</th>
                        {scores.map(({ year }) => <th key={year.year} scope="colgroup" colSpan={2}>{i18n.t(year.label)}</th>)}
                    </tr>
                    <tr>
                        {scores.map(({ year }) => [
                            <th key={`${year.year}-mae`} scope="col">{i18n.t('Cases off')}</th>,
                            <th key={`${year.year}-coverage`} scope="col">{i18n.t('Inside band')}</th>,
                        ])}
                    </tr>
                </thead>
                <tbody>
                    {BASELINES.map((baseline, row) => (
                        <tr key={baseline.id} aria-current={baseline.id === selected ? 'true' : undefined} onClick={fixed ? undefined : () => update({ baseline: baseline.id })}>
                            <th scope="row">{i18n.t(baseline.name)}</th>
                            {scores.map(({ year, results }) => {
                                const result = results[row];
                                const best = result.mae === Math.min(...results.map(item => item.mae));
                                return [
                                    <td key={`${year.year}-mae`}><Bar value={result.mae} max={maxError} best={best} /></td>,
                                    <td key={`${year.year}-coverage`} className={isHonest(result.coverage) ? 'ok' : 'off'}>
                                        {percent(result.coverage)}
                                    </td>,
                                ];
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
            <p className="muted">
                {i18n.t('★ smallest error in that year. Inside band is green between 65% and 95%, close to the 80% target. Each year is 12 forecast months: 4 rounds × 3 months ahead.')}
            </p>
        </div>
    );
};

const QUADRANTS = [
    { id: 'good', title: N_('Close and honest'), text: N_('Small error, and about 8 in 10 values inside the band. What we want.') },
    { id: 'overconfident', title: N_('Close, but too sure'), text: N_('Usually near, but the band is too narrow: surprises are not flagged.') },
    { id: 'vague', title: N_('Honest, but vague'), text: N_('The band catches the truth because it is very wide. Hard to act on.') },
    { id: 'poor', title: N_('Neither'), text: N_('Far off and too sure of itself.') },
] as const;

/** Close: error within 1.5× the best baseline that year. Honest: see `isHonest`. */
const quadrantOf = (mae: number, best: number, coverage: number) => {
    const close = mae <= best * 1.5;
    const honest = isHonest(coverage);
    if (close) return honest ? 'good' : 'overconfident';
    return honest ? 'vague' : 'poor';
};

/** Both numbers together: where each baseline lands for the chosen year. Give `year` to fix it. */
export const Quadrant = ({ data, year: fixedYear }: { data: CaseSeries; year?: string }) => {
    const [{ testYear }] = useChoices();
    const year = testYearOf(fixedYear ?? testYear);
    const results = useMemo(() => BASELINES.map(baseline => score(data, baseline, year)), [data, year]);
    const best = Math.min(...results.map(result => result.mae));
    return (
        <div className="stack">
            {!fixedYear && <YearToggle />}
            <div className="quadrant">
                {QUADRANTS.map((quadrant) => {
                    const members = results.filter(result => quadrantOf(result.mae, best, result.coverage) === quadrant.id);
                    return (
                        <div key={quadrant.id} className={`quadrant-cell quadrant-${quadrant.id}`}>
                            <h3>{i18n.t(quadrant.title)}</h3>
                            <p>{i18n.t(quadrant.text)}</p>
                            {members.length === 0 && quadrant.id === 'good' && (
                                <p className="quadrant-empty">{i18n.t('No baseline this year. This is the gap a better model has to fill.')}</p>
                            )}
                            <ul>
                                {members.map(result => (
                                    <li key={result.baseline.id}>
                                        <strong>{i18n.t(result.baseline.name)}</strong>
                                        <span>{i18n.t('{{casesOff}} off · {{inside}} inside', { casesOff: Math.round(result.mae), inside: percent(result.coverage) })}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    );
                })}
            </div>
            <p className="muted">
                {i18n.t('Close: error at most 1.5 times the best baseline that year. Honest: between 65% and 95% of real values inside the band.')}
            </p>
        </div>
    );
};
