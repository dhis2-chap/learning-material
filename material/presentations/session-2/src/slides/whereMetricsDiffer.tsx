import './whereMetricsDiffer.css';
import { useMemo, useState } from 'react';
import { Heading, type Slide } from '@learning-material/deck';
import { contrastFromScores, GroupFavourites, MetricFavourites, metricName, type ForecastScores } from '@learning-material/teaching';
import { chap } from '../chap-data';

// Where two metrics differ, on one backtest: the forecasts, and the forecast windows (one org unit, one split), that
// each metric weighs most compared with the other. Every forecast's own MAE, RMSE, CRPS and CRPS on log values are
// saved with the presentation (`metricScores` in chap-data.ts, checked against Chap's aggregate metrics when saved).

/** The metrics saved per forecast, in the order the pickers list them. */
const METRICS = ['mae', 'rmse', 'crps', 'crps_log1p'] as const;
type MetricId = (typeof METRICS)[number];

/** The saved rows, unpacked; see `metricScores` in chap-data.ts for the order of the numbers in a row. */
const savedForecasts = (): ForecastScores[] => {
    const { orgUnits, splits, periods, forecasts } = chap.data.metricScores;
    return forecasts.map(([orgUnit, split, period, horizon, observed, q10, q25, q50, q75, q90, absoluteError, crps, crpsLog1p]) => ({
        orgUnit: orgUnits[orgUnit],
        splitPeriod: splits[split],
        period: periods[period],
        horizonDistance: horizon,
        observed,
        forecast: { q10, q25, q50, q75, q90 },
        values: { mae: absoluteError, rmse: absoluteError, crps, crps_log1p: crpsLog1p },
    }));
};

const Select = ({ label, value, onChange }: { label: string; value: MetricId; onChange: (value: MetricId) => void }) => (
    <label className="mc-select">
        <span>{label}</span>
        <select value={value} onChange={event => onChange(event.target.value as MetricId)}>
            {METRICS.map(id => <option key={id} value={id}>{metricName(id)}</option>)}
        </select>
    </label>
);

/** The metric pickers and one view of the chosen pair. */
const MetricPair = ({ view }: { view: 'forecasts' | 'windows' }) => {
    const forecasts = useMemo(savedForecasts, []);
    const [metricA, setMetricA] = useState<MetricId>('mae');
    const [metricB, setMetricB] = useState<MetricId>('rmse');
    const contrast = useMemo(() => contrastFromScores(forecasts, metricA, metricB), [forecasts, metricA, metricB]);
    const { backtest } = chap.data.metricScores;
    return (
        <div className="mc-explorer">
            <div className="mc-controls">
                <Select label="Metric A" value={metricA} onChange={setMetricA} />
                <Select label="Metric B" value={metricB} onChange={setMetricB} />
                <p className="mc-source">Backtest of {backtest.model}, {backtest.splits} splits, {forecasts.length.toLocaleString('en')} forecasts. Cases are simulated.</p>
            </div>
            {view === 'forecasts' && <MetricFavourites contrast={contrast} count={3} />}
            {view === 'windows' && <GroupFavourites contrast={contrast} by="split" count={2} />}
        </div>
    );
};

export const metricFavourites: Slide = {
    title: 'What each metric weighs most',
    part: 0,
    content: () => (
        <>
            <Heading
                title="What each metric weighs most"
                lede="The forecasts each metric weighs most compared with the other one, with their bands and the real value."
            />
            <MetricPair view="forecasts" />
        </>
    ),
};

export const windowFavourites: Slide = {
    title: 'Forecast windows each metric weighs most',
    part: 0,
    content: () => (
        <>
            <Heading
                title="Forecast windows each metric weighs most"
                lede="The same for each forecast window: one org unit, one split of the backtest, all its periods ahead together."
            />
            <MetricPair view="windows" />
        </>
    ),
};
