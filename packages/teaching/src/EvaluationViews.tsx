import './teaching.css';
import './evaluation.css';
import { useMemo, useState } from 'react';
import { ResultPlot, UncertaintyAreaChart, getPeriodNameFromId, type PredictionOrgUnitSeries } from '@chap-blocks/ui';
import { nextMonths, type CaseSeries } from '@learning-material/data';
import { BACKTEST_HORIZON, TEST_YEARS, backtest, coverage80, meanAbsoluteError, roundAxisMax, toResultPlotData, type BacktestPoint } from './backtest';
import { baselineById, type BaselineId } from './baselines';
import { BaselineList, Uses } from './BaselineViews';
import { explainForecast, type Explanation } from './explain';
import { useChoices } from './store';

const cases = (value: number) => Math.round(value).toLocaleString('en');
const monthName = (period: string) => getPeriodNameFromId(period);
const year = (period: string) => period.slice(0, 4);

const backtestFor = (data: CaseSeries, id: BaselineId, testYear: string) => {
    const test = TEST_YEARS.find(item => item.year === testYear) ?? TEST_YEARS[0];
    return backtest(data.cases, baselineById(id).forecast, test.splits, BACKTEST_HORIZON);
};

// ---------------------------------------------------------------------------------------------------------------
// How each rule arrives at its forecast, with the district's own numbers.

/** "Take the middle value", or with an even count, the point halfway between the two middle ones. */
const middleOf = (values: number[]) => {
    const sorted = [...values].sort((a, b) => a - b);
    if (sorted.length % 2) return 'Take the middle value.';
    const [low, high] = sorted.slice(sorted.length / 2 - 1, sorted.length / 2 + 1);
    return low === high ? 'Take the middle value.' : `Take the middle: halfway between ${cases(low)} and ${cases(high)}.`;
};

const Steps = ({ explanation, period }: { explanation: Explanation; period: string }) => {
    const { forecast } = explanation;
    const result = (
        <p className="worked-result">
            Forecast for {monthName(period)}: <strong>{cases(forecast.median)} cases</strong>
            <span className="muted"> · light band {cases(forecast.quantile_low)}–{cases(forecast.quantile_high)}</span>
        </p>
    );
    switch (explanation.kind) {
        case 'same-month':
            return (
                <>
                    <p>Look up the same month in every earlier year:</p>
                    <ul className="worked-values">
                        {explanation.inputs.map(point => (
                            <li key={point.period} className={point.value === forecast.median ? 'worked-middle' : undefined}>
                                <span>{year(point.period)}</span>
                                <strong>{cases(point.value)}</strong>
                            </li>
                        ))}
                    </ul>
                    <p>{middleOf(explanation.inputs.map(point => point.value))} The band is the spread of those years.</p>
                    {result}
                </>
            );
        case 'all-months':
            return (
                <>
                    <p>Put all <strong>{explanation.count}</strong> months seen in order, from quietest to busiest.</p>
                    <p>The middle one is <strong>{cases(explanation.median)}</strong>. That is the forecast for every month ahead: a flat line.</p>
                    {result}
                </>
            );
        case 'persist':
            return (
                <>
                    <p>
                        Start from the last month seen: <strong>{monthName(explanation.last.period)}, {cases(explanation.last.value)} cases</strong>.
                        Keep that as the middle of the forecast: a flat line from where we are.
                    </p>
                    <p>
                        For the band, look at every {explanation.monthsAhead === 1 ? 'pair of neighbouring months' : `pair of months ${explanation.monthsAhead} apart`} in the
                        past ({explanation.count} of them, at any time of year) and how much cases changed between them. The further ahead, the wider.
                    </p>
                    {result}
                </>
            );
        case 'shift':
            return (
                <>
                    <p>
                        Start from the last month seen: <strong>{monthName(explanation.last.period)}, {cases(explanation.last.value)} cases</strong>.
                    </p>
                    <p>In earlier years, how did cases change from {getPeriodNameFromId(explanation.changes[0].from.period).split(' ')[0]} to {monthName(period).split(' ')[0]}?</p>
                    <ul className="worked-values">
                        {explanation.changes.map(change => (
                            <li key={change.to.period}>
                                <span>{year(change.to.period)}</span>
                                <strong>×{change.ratio.toFixed(2)}</strong>
                            </li>
                        ))}
                    </ul>
                    <p>
                        The middle change is <strong>×{explanation.middleRatio.toFixed(2)}</strong>, so {cases(explanation.last.value)} ×{' '}
                        {explanation.middleRatio.toFixed(2)} ≈ {cases(forecast.median)}. The band comes from the smaller and larger changes.
                    </p>
                    {result}
                </>
            );
    }
};

/** Pick a rule and a month ahead: the calculation behind the forecast, step by step, beside the forecast chart. */
export const HowRulesPredict = ({ data }: { data: CaseSeries }) => {
    const [{ baseline: selected }, update] = useChoices();
    const months = useMemo(() => nextMonths(data.cases[data.cases.length - 1].period, 6), [data]);
    const [period, setPeriod] = useState(months[0]);
    const baseline = baselineById(selected);
    const explanation = useMemo(() => explainForecast(selected, data.cases, period), [selected, data, period]);
    const series = useMemo((): PredictionOrgUnitSeries => {
        const forecasts = baseline.forecast(data.cases, months);
        return {
            targetId: 'disease_cases',
            orgUnitId: data.id,
            orgUnitName: data.name,
            points: months.map((month, index) => ({ period: month, periodLabel: monthName(month), quantiles: forecasts[index] })),
            actualCases: data.cases.slice(-24),
        };
    }, [baseline, data, months]);
    const highlighted = useMemo(() => [period], [period]);
    return (
        <div className="split split-rules">
            <BaselineList selected={selected} onSelect={id => update({ baseline: id })} />
            <div className="split-main">
                <div className="segmented" role="radiogroup" aria-label="Month to forecast">
                    {months.map(month => (
                        <button
                            key={month}
                            type="button"
                            role="radio"
                            aria-checked={month === period}
                            className={month === period ? 'segment segment-on' : 'segment'}
                            onClick={() => setPeriod(month)}
                        >
                            {getPeriodNameFromId(month, 'short')}
                        </button>
                    ))}
                </div>
                <div className="worked">
                    <div className="chart">
                        <UncertaintyAreaChart series={series} predictionTargetName="Cases" chartHeight={340} highlightPeriods={highlighted} />
                    </div>
                    <div className="worked-steps">
                        <Uses baseline={baseline} />
                        {explanation ? <Steps explanation={explanation} period={period} /> : <p className="muted">No worked example for this month.</p>}
                    </div>
                </div>
            </div>
        </div>
    );
};

// ---------------------------------------------------------------------------------------------------------------
// The evaluation plot, with every line explained.

const PLOT_PARTS = [
    { swatch: 'swatch-observed', name: 'Actual values', text: 'What was really reported, month by month.' },
    { swatch: 'swatch-median', name: 'Median prediction', text: 'The middle forecast: the model’s best single guess, made before the month happened.' },
    { swatch: 'swatch-mid', name: '50% prediction interval', text: 'The dark band. The model expects half of the real values inside it.' },
    { swatch: 'swatch-wide', name: '80% prediction interval', text: 'The light band. The model expects about 8 in 10 real values inside it.' },
];

/** One backtest plot as Chap shows it, with a legend that says what each line and band means. */
export const ReadingEvaluationPlot = ({ data, baseline = 'seasonal_shift_persistence', testYear = '2025' }: {
    data: CaseSeries; baseline?: BaselineId; testYear?: string;
}) => {
    const points = useMemo(() => backtestFor(data, baseline, testYear), [data, baseline, testYear]);
    const window = data.cases.filter(point => point.period >= `${Number(testYear) - 1}01` && point.period <= `${testYear}12`);
    return (
        <div className="split split-wide">
            <div className="chart">
                <ResultPlot data={toResultPlotData(window, points)} modelName={baselineById(baseline).name} />
            </div>
            <ul className="plot-legend">
                {PLOT_PARTS.map(part => (
                    <li key={part.name}>
                        <span className={`swatch ${part.swatch}`} aria-hidden="true" />
                        <span>
                            <strong>{part.name}</strong>
                            <span>{part.text}</span>
                        </span>
                    </li>
                ))}
                <li className="plot-legend-note">
                    The blue only starts where the test starts. Every point was forecast 1 to 3 months ahead, using only data from before.
                </li>
            </ul>
        </div>
    );
};

// ---------------------------------------------------------------------------------------------------------------
// Good and bad evaluations side by side.

export const GALLERY: { baseline: BaselineId; testYear: string; title: string; text: string; good: boolean }[] = [
    { baseline: 'seasonal_shift_persistence', testYear: '2025', title: 'Close and honest', good: true, text: 'The blue follows the orange, and most orange points sit inside the band.' },
    { baseline: 'persistence', testYear: '2025', title: 'A step behind', good: false, text: 'It carries the last month forward: the blue is flat for the three months of each forecast, so it only rises after cases have risen.' },
    { baseline: 'global_median', testYear: '2025', title: 'Honest, but vague', good: false, text: 'The band catches the truth only because it is very wide. Hard to act on.' },
    { baseline: 'seasonal_median', testYear: '2024', title: 'Misses the outbreak', good: false, text: 'It expects a usual year, so it stays low while cases rise.' },
];

const toSeries = (data: CaseSeries, points: BacktestPoint[], testYear: string): PredictionOrgUnitSeries => ({
    targetId: 'disease_cases',
    orgUnitId: data.id,
    orgUnitName: data.name,
    points: points.map(point => ({ period: point.period, periodLabel: monthName(point.period), quantiles: point.forecast })),
    actualCases: data.cases.filter(point => point.period >= `${Number(testYear) - 1}07` && point.period <= `${testYear}12`),
});

/** Four backtests on one scale: one good, three that fail in different ways. */
/** One backtest as a chart with no title or verdict, for a question that asks people to judge it. */
export const BacktestChart = ({ data, baseline, testYear, chartHeight = 220 }: { data: CaseSeries; baseline: BaselineId; testYear: string; chartHeight?: number }) => {
    const { series, maxY } = useMemo(() => {
        const points = backtestFor(data, baseline, testYear);
        const shown = toSeries(data, points, testYear);
        const highest = Math.max(...points.map(point => point.forecast.quantile_high), ...(shown.actualCases ?? []).map(point => point.value ?? 0));
        return { series: shown, maxY: roundAxisMax(highest) };
    }, [data, baseline, testYear]);
    return <UncertaintyAreaChart variant="tile" series={series} predictionTargetName="Cases" maxY={maxY} chartHeight={chartHeight} />;
};

/**
 * The four examples of good and bad forecasts. With `step`, only the tiles up to that index show (the others keep their
 * space). `chartHeight` is each chart's height in pixels.
 */
export const BacktestGallery = ({ data, step, chartHeight = 150 }: { data: CaseSeries; step?: number; chartHeight?: number }) => {
    const tiles = useMemo(
        () => GALLERY.map(item => {
            const points = backtestFor(data, item.baseline, item.testYear);
            return { ...item, points, mae: meanAbsoluteError(points), coverage: coverage80(points), series: toSeries(data, points, item.testYear) };
        }),
        [data],
    );
    const maxY = roundAxisMax(
        Math.max(...tiles.flatMap(tile => [...tile.points.map(point => point.forecast.quantile_high), ...(tile.series.actualCases ?? []).map(point => point.value ?? 0)])),
    );
    return (
        <div className="tile-grid">
            {tiles.map((tile, index) => {
                const hidden = step !== undefined && index > step;
                return (
                <article
                    key={tile.title}
                    className={`tile gallery-tile ${tile.good ? 'gallery-good' : 'gallery-bad'}${hidden ? ' reveal-hidden' : ''}`}
                    aria-hidden={hidden || undefined}
                >
                    <header>
                        <h3>{tile.title}</h3>
                        <span className="muted">{baselineById(tile.baseline).name}, {tile.testYear}</span>
                    </header>
                    <UncertaintyAreaChart variant="tile" series={tile.series} predictionTargetName="Cases" maxY={maxY} chartHeight={chartHeight} />
                    <p>{tile.text}</p>
                    <p className="muted">{cases(tile.mae)} cases off on average · {Math.round(tile.coverage * 100)}% inside the light band</p>
                </article>
                );
            })}
        </div>
    );
};

