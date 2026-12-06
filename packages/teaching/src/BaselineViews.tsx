import './teaching.css';
import { useMemo } from 'react';
import { UncertaintyAreaChart, getPeriodNameFromId, type PredictionOrgUnitSeries } from '@chap-blocks/ui';
import { BASELINES, baselineById, type Baseline, type BaselineId } from './baselines';
import { nextMonths, type CaseSeries } from '@learning-material/data';
import { useChoices } from './store';
import { i18n } from '@learning-material/deck';

const HISTORY_SHOWN = 36;
const HORIZON = 6;

/** A baseline trained on the whole history, forecasting the next six months. */
const forecastSeries = (baseline: Baseline, data: CaseSeries, history = HISTORY_SHOWN): PredictionOrgUnitSeries => {
    const future = nextMonths(data.cases[data.cases.length - 1].period, HORIZON);
    const forecasts = baseline.forecast(data.cases, future);
    return {
        targetId: 'disease_cases',
        orgUnitId: data.id,
        orgUnitName: data.name,
        points: future.map((period, index) => ({ period, periodLabel: getPeriodNameFromId(period), quantiles: forecasts[index] })),
        actualCases: data.cases.slice(-history),
    };
};

export const Uses = ({ baseline }: { baseline: Baseline }) => (
    <span className="uses">
        <span className={baseline.season ? 'use use-yes' : 'use use-no'}>{baseline.season ? '✓' : '✗'} {i18n.t('time of year')}</span>
        <span className={baseline.recent ? 'use use-yes' : 'use use-no'}>{baseline.recent ? '✓' : '✗'} {i18n.t('latest month')}</span>
    </span>
);

export const BaselineList = ({ selected, onSelect }: { selected: BaselineId; onSelect: (id: BaselineId) => void }) => (
    <div className="baseline-list" role="radiogroup" aria-label={i18n.t('Baseline model')}>
        {BASELINES.map((baseline, index) => (
            <button
                key={baseline.id}
                type="button"
                role="radio"
                aria-checked={baseline.id === selected}
                className={baseline.id === selected ? 'baseline-card baseline-card-on' : 'baseline-card'}
                onClick={() => onSelect(baseline.id)}
            >
                <span className="baseline-index">{index + 1}</span>
                <span>
                    <strong>{i18n.t(baseline.name)}</strong>
                    {index === 0 && <span className="badge">{i18n.t('Chap default')}</span>}
                    <span className="baseline-rule">{i18n.t(baseline.rule)}</span>
                </span>
            </button>
        ))}
    </div>
);

/** The four baselines, their rules and what they pay attention to, as a list to present (nothing to click). */
export const BaselineRules = () => (
    <ol className="baseline-list">
        {BASELINES.map((baseline, index) => (
            <li key={baseline.id} className="baseline-card baseline-card-static">
                <span className="baseline-index">{index + 1}</span>
                <span>
                    <strong>{i18n.t(baseline.name)}</strong>
                    {index === 0 && <span className="badge">{i18n.t('Chap default')}</span>}
                    <span className="baseline-rule">{i18n.t(baseline.rule)}</span>
                    <Uses baseline={baseline} />
                </span>
            </li>
        ))}
    </ol>
);

/** Pick one baseline and see its forecast, with its rule and what it pays attention to. */
export const BaselineExplorer = ({ data }: { data: CaseSeries }) => {
    const [{ baseline: selected }, update] = useChoices();
    const baseline = baselineById(selected);
    const series = useMemo(() => forecastSeries(baseline, data), [baseline, data]);
    return (
        <div className="split">
            <BaselineList selected={selected} onSelect={id => update({ baseline: id })} />
            <div className="split-main">
                <div className="chart">
                    <UncertaintyAreaChart series={series} predictionTargetName={i18n.t('Cases')} chartHeight={360} />
                </div>
                <div className="callout">
                    <Uses baseline={baseline} />
                    <p>{i18n.t(baseline.note)}</p>
                </div>
            </div>
        </div>
    );
};

/** All four forecasts at once, on the same scale. */
export const BaselineGrid = ({ data }: { data: CaseSeries }) => {
    const all = useMemo(() => BASELINES.map(baseline => ({ baseline, series: forecastSeries(baseline, data, 18) })), [data]);
    const maxY = useMemo(
        () =>
            Math.ceil(
                Math.max(
                    ...all.flatMap(({ series }) => [
                        ...series.points.map(point => point.quantiles.quantile_high),
                        ...(series.actualCases ?? []).map(point => point.value ?? 0),
                    ]),
                ) * 1.05,
            ),
        [all],
    );
    return (
        <div className="tile-grid">
            {all.map(({ baseline, series }) => (
                <article key={baseline.id} className="tile">
                    <header>
                        <h3>{i18n.t(baseline.name)}</h3>
                        <Uses baseline={baseline} />
                    </header>
                    <UncertaintyAreaChart variant="tile" series={series} predictionTargetName={i18n.t('Cases')} maxY={maxY} chartHeight={210} />
                </article>
            ))}
        </div>
    );
};
