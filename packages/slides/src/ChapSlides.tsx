import './slides.css';
import { useMemo, type ReactNode } from 'react';
import type { BacktestRead } from '@chap-blocks/api';
import { buildPredictionSeries, ComparisonPlot, plotResultsToViewData, UncertaintyAreaChart } from '@chap-blocks/ui';
import { useChapData, type ChapSharedData } from '@learning-material/data';
import { Heading, Note, type Slide } from '@learning-material/deck';

/**
 * Slides that show the Chap data of the presentation they are in (`useChapData()`, the names in `CHAP_REQUESTS`).
 * Put one in a presentation with `reuseSlides([latestForecast], part)`; it then shows that presentation's own
 * snapshot. The charts are the Chap Modeling App's own blocks.
 */

/** Renders `children` with the named parts of the snapshot, or says which request the presentation lacks. */
const WithChapData = <K extends keyof ChapSharedData>({ needs, children }: { needs: K[]; children: (data: Pick<ChapSharedData, K>) => ReactNode }) => {
    const data = useChapData();
    const missing = needs.filter(name => data[name] === undefined);
    if (missing.length) {
        return <Note>This presentation has not saved {missing.join(', ')} from Chap. Add CHAP_REQUESTS to its src/chap-data.ts and run pnpm snapshot.</Note>;
    }
    return <>{children(data as Pick<ChapSharedData, K>)}</>;
};

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

const ForecastChart = ({ forecast }: Pick<ChapSharedData, 'forecast'>) => {
    const series = useMemo(
        () => buildPredictionSeries(forecast.entries, new Map(), 'disease_cases', forecast.actualCases)[0],
        [forecast],
    );
    return series ? <div className="chap-slide-chart"><UncertaintyAreaChart series={series} predictionTargetName="Cases" chartHeight={400} /></div> : null;
};

export const latestForecast: Slide = {
    title: 'The latest forecast',
    content: () => (
        <WithChapData needs={['forecast']}>
            {({ forecast }) => (
                <>
                    <Heading
                        title="The latest forecast"
                        lede={`Made on ${day(forecast.prediction.created)} by the prediction setup's model, for the next ${forecast.prediction.periods} weeks in one province.`}
                    />
                    <ForecastChart forecast={forecast} />
                    <Note>Orange is what was reported. Blue is the median forecast, with the 50% and 80% prediction intervals around it. The case numbers are simulated.</Note>
                </>
            )}
        </WithChapData>
    ),
};

const BacktestChart = ({ evaluation }: Pick<ChapSharedData, 'evaluation'>) => {
    const orgUnit = useMemo(() => {
        const backtest = { id: evaluation.backtest.id, modelId: evaluation.backtest.modelId, name: evaluation.backtest.model, dataset: {} } as unknown as BacktestRead;
        const [split] = plotResultsToViewData([{ evaluationEntries: evaluation.entries, actualCases: evaluation.actualCases, splitPeriods: [evaluation.splitPeriod], evaluation: backtest }]);
        return split?.evaluation[0];
    }, [evaluation]);
    return orgUnit ? <div className="chap-slide-chart"><ComparisonPlot orgUnitsData={orgUnit} nameLabel="Backtest" /></div> : null;
};

export const backtestAgainstActual: Slide = {
    title: 'A backtest forecast against what happened',
    content: () => (
        <WithChapData needs={['evaluation']}>
            {({ evaluation }) => (
                <>
                    <Heading
                        title="A backtest forecast against what happened"
                        lede={`The prediction setup's model forecast from ${evaluation.splitPeriod}, using only the case data before it. What was reported is drawn on top.`}
                    />
                    <BacktestChart evaluation={evaluation} />
                    <Note>The case numbers are simulated.</Note>
                </>
            )}
        </WithChapData>
    ),
};

const decimals = (value: number | null) => (value === null ? '–' : value.toFixed(2));

export const modelsByCrps: Slide = {
    title: 'Models compared on CRPS',
    content: () => (
        <WithChapData needs={['models', 'setup']}>
            {({ models, setup }) => (
                <>
                    <Heading title="Models compared on CRPS" lede="Backtests on the same dataset. A lower CRPS is better." />
                    <table className="chap-table">
                        <thead>
                            <tr><th scope="col">Model</th><th scope="col">CRPS</th><th scope="col">Splits</th></tr>
                        </thead>
                        <tbody>
                            {models.map(row => (
                                <tr key={row.id} aria-current={row.model === setup.model ? 'true' : undefined}>
                                    <th scope="row">{row.model}</th>
                                    <td>{decimals(row.crps)}</td>
                                    <td>{row.splits ?? '–'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <Note>The highlighted row is the model the prediction setup uses.</Note>
                </>
            )}
        </WithChapData>
    ),
};

/** One row per week: an alert for the same week can come from several forecasts. */
const alertWeeks = (alerts: ChapSharedData['alerts']) => {
    const weeks = new Map<string, { week: string; level: string; forecasts: number }>();
    for (const alert of alerts) {
        const key = `${alert.timePeriod} ${alert.level}`;
        const row = weeks.get(key) ?? { week: alert.timePeriod, level: alert.level, forecasts: 0 };
        weeks.set(key, { ...row, forecasts: row.forecasts + 1 });
    }
    return [...weeks.values()];
};

export const alertsRaised: Slide = {
    title: 'Alerts raised for one province',
    content: () => (
        <WithChapData needs={['alerts', 'setup']}>
            {({ alerts, setup }) => (
                <>
                    <Heading title="Alerts raised for one province" lede={`By the prediction setup's alert policy, "${setup.alertPolicy ?? 'unnamed'}".`} />
                    <table className="chap-table">
                        <thead>
                            <tr><th scope="col">Week</th><th scope="col">Level</th><th scope="col">Forecasts that raised it</th></tr>
                        </thead>
                        <tbody>
                            {alertWeeks(alerts).map(row => (
                                <tr key={`${row.week}-${row.level}`}>
                                    <td>{row.week}</td>
                                    <td>{row.level}</td>
                                    <td>{row.forecasts}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <Note>Each forecast looks several weeks ahead, so more than one forecast can raise an alert for the same week. The case numbers are simulated.</Note>
                </>
            )}
        </WithChapData>
    ),
};
