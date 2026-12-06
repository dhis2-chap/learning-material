import './teaching.css';
import './metrics.css';
import './outbreak.css';
import { useMemo, useState } from 'react';
import { UncertaintyAreaChart, getPeriodNameFromId, type PredictionOrgUnitSeries } from '@chap-blocks/ui';
import { OutbreakMetricsTable } from '@chap-blocks/ui/tables';
import type { CaseSeries } from '@learning-material/data';
import { i18n, rich } from '@learning-material/deck';
import { BASELINES, baselineById, type BaselineId } from './baselines';
import {
    LEVEL, OUTBREAK_HORIZON, OUTBREAK_METRIC_CATALOG, STD_MULTIPLIER, confusion, forecastOrigins, outbreakForecast, outbreakMetricsRow, type OutbreakCell,
} from './outbreak';

export * from './outbreak';

/* The colour the modeling app gives the only level of a one-level policy: red (`alertLevelDisplay.ts`), as a band. */
const ALERT_BAND = '#fce2e2';

/** Months of real cases shown before the forecast, so the room sees what the model saw. */
const HISTORY_SHOWN = 6;

const toSeries = (data: CaseSeries, lastSeen: string, cells: OutbreakCell[]): PredictionOrgUnitSeries => {
    const index = data.cases.findIndex(point => point.period === lastSeen);
    const seen = data.cases.slice(Math.max(0, index - HISTORY_SHOWN + 1), index + 1);
    return {
        targetId: 'disease_cases',
        orgUnitId: data.id,
        orgUnitName: data.name,
        points: cells.map(cell => ({ period: cell.period, periodLabel: getPeriodNameFromId(cell.period), quantiles: cell.forecast })),
        actualCases: [...seen, ...cells.map(cell => ({ period: cell.period, value: cell.observed }))],
    };
};

/**
 * One forecast, six months ahead from the last month seen, judged for outbreaks with the modeling app's own blocks:
 * the forecast chart with the threshold and the alerted months, and the outbreak metrics table. Pick a baseline to
 * see one that warns, one that is a step behind and one that never warns.
 */
export const OutbreakMetricsDemo = ({ data, initialLastSeen = '202403' }: { data: CaseSeries; initialLastSeen?: string }) => {
    const origins = useMemo(() => forecastOrigins(data.cases), [data]);
    const [baseline, setBaseline] = useState<BaselineId>('seasonal_shift_persistence');
    const [chosen, setChosen] = useState(initialLastSeen);
    const lastSeen = origins.includes(chosen) ? chosen : origins[origins.length - 1];
    const cells = useMemo(
        () => (lastSeen ? outbreakForecast(data.cases, baselineById(baseline).forecast, lastSeen) : []),
        [data, baseline, lastSeen],
    );
    if (!lastSeen || cells.length < 2) return <p className="muted">{i18n.t('This dataset has too few earlier years to set an outbreak threshold.')}</p>;
    const counts = confusion(cells);
    // The level is English in the data; the table shows it, and finds its threshold, by the translated name.
    const level = i18n.t(LEVEL);
    const row = outbreakMetricsRow(counts);
    const metrics = OUTBREAK_METRIC_CATALOG.map(metric => ({ ...metric, displayName: i18n.t(metric.displayName), description: i18n.t(metric.description) }));
    const series = toSeries(data, lastSeen, cells);
    const maxY = Math.ceil(Math.max(...series.actualCases!.map(point => point.value ?? 0), ...cells.flatMap(cell => [cell.threshold, cell.forecast.quantile_high])) * 1.05);
    return (
        <div className="stack outbreak-metrics">
            <div className="toolbar">
                <label className="outbreak-pick">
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
            <div className="chart outbreak-chart">
                <UncertaintyAreaChart
                    series={series}
                    predictionTargetName={i18n.t('Cases')}
                    endemicThresholds={cells.map(cell => ({ period: cell.period, value: cell.threshold }))}
                    alertPeriods={cells.filter(cell => cell.alert).map(cell => ({ period: cell.period, label: level, color: ALERT_BAND }))}
                    outbreakProbability={50}
                    maxY={maxY}
                    variant="tile"
                    chartHeight={185}
                />
            </div>
            <p className="legend-line outbreak-legend">
                <span><span className="key key-observed" /> {i18n.t('real cases')}</span>
                <span><span className="key key-median" /> {i18n.t('forecast (50% signal line)')}</span>
                <span><span className="key outbreak-key-threshold" /> {i18n.t('threshold: average of earlier years + {{sd}} SD', { sd: STD_MULTIPLIER })}</span>
                <span><span className="key outbreak-key-alert" /> {i18n.t('alert: half the forecast above')}</span>
                <span className="outbreak-counts">
                    {rich(i18n.t('<strong>{{warned}} of {{outbreaks}}</strong> outbreak months warned of, <strong>{{count}}</strong> false alarms', {
                        warned: counts.tp,
                        outbreaks: counts.tp + counts.fn,
                        count: counts.fp,
                        defaultValue: '<strong>{{warned}} of {{outbreaks}}</strong> outbreak months warned of, <strong>{{count}}</strong> false alarm',
                        defaultValue_plural: '<strong>{{warned}} of {{outbreaks}}</strong> outbreak months warned of, <strong>{{count}}</strong> false alarms',
                    }))}
                </span>
            </p>
            <OutbreakMetricsTable
                row={{ ...row, levels: row.levels.map(item => ({ ...item, level: i18n.t(item.level) })) }}
                metrics={metrics}
                thresholds={{ [level]: i18n.t('Mean + {{sd}} SD, 50% above, {{months}} months ahead', { sd: STD_MULTIPLIER, months: OUTBREAK_HORIZON }) }}
            />
        </div>
    );
};
