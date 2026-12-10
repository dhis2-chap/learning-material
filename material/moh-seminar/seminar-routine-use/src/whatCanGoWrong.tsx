import { useMemo } from 'react';
import { MonitoringChart } from '@chap-blocks/ui/charts';
import { nextMonths, SYNTHETIC_DISTRICT } from '@learning-material/data';
import { Heading, i18n, N_, Points, rich, type Slide } from '@learning-material/deck';
import { sampleSteps } from '@learning-material/teaching';
import { chap } from './chap-data';
import { LineChart } from './lineChart';

// The slides on what can go wrong once a model predicts, and on monitoring. Data (see custom-data in
// presentation.yaml):
// - Late reporting: the bundled synthetic district (Green Valley), its last month cut to INCOMPLETE_SHARE of its cases;
//   the forecasts are seasonal shift persistence as chap-core makes them (`sampleSteps` in packages/teaching).
// - Pipeline change: an invented coverage series, a ratio until predicting starts and a percentage after.
// - Monitoring: prediction setup 2 on Chap Core master (`monitoring` in chap-data.ts), in chap-blocks' MonitoringChart.
// - Later drop: two provinces of Chap's simulated weekly dengue (`twoProvinces`), merged MERGE_AT weeks in: adapted.

const hide = (hidden: boolean) => ({ className: hidden ? 'line-chart-hidden' : undefined, 'aria-hidden': hidden || undefined });

// Late reporting -------------------------------------------------------------------------------------------------

/** Share of the last month's cases reported when the forecast is made. */
const INCOMPLETE_SHARE = 0.3;
const MONTHS_SHOWN = 15;
const HORIZONS = [1, 2, 3];

const forecastFrom = (training: { period: string; value: number }[]) => {
    const steps = HORIZONS.map(horizon => sampleSteps(training, horizon));
    if (steps.some(step => !step)) return null;
    return {
        low: steps.map(step => step!.band.low),
        median: steps.map(step => step!.band.median),
        high: steps.map(step => step!.band.high),
    };
};

const LateReporting = ({ step }: { step: number }) => {
    const view = useMemo(() => {
        const cases = SYNTHETIC_DISTRICT.cases;
        const last = cases[cases.length - 1];
        const incomplete = [...cases.slice(0, -1), { ...last, value: Math.round(last.value * INCOMPLETE_SHARE) }];
        const complete = forecastFrom(cases);
        const cut = forecastFrom(incomplete);
        if (!complete || !cut) return null;
        const shown = cases.slice(-MONTHS_SHOWN);
        const labels = [...shown.map(item => item.period), ...nextMonths(last.period, HORIZONS.length)].map(period => `${period.slice(4, 6)}/${period.slice(2, 4)}`);
        return { last, incompleteValue: incomplete[incomplete.length - 1].value, shown, labels, complete, cut };
    }, []);
    if (!view) return null;
    const { shown, labels, complete, cut, last, incompleteValue } = view;
    const lastIndex = shown.length - 1;
    const values = shown.map((item, index) => (step >= 1 && index === lastIndex ? incompleteValue : item.value));
    return (
        <LineChart
            label={i18n.t('Monthly cases, and a forecast three months ahead made with the last month complete and with it only partly reported')}
            labels={labels}
            labelEvery={3}
            lines={[{ values: [...values, ...HORIZONS.map(() => null)], className: 'line-chart-reported' }]}
            bands={step >= 1
                ? [{ start: shown.length, ...complete, className: 'line-chart-faint' }, { start: shown.length, ...cut }]
                : [{ start: shown.length, ...complete }]}
            rings={step >= 1 ? [{ index: lastIndex, value: last.value, className: 'line-chart-later' }] : []}
            marker={{ index: shown.length, label: i18n.t('Forecast') }}
            height={290}
        />
    );
};

export const lateReporting: Slide = {
    title: N_('Cases reported late'),
    part: 1,
    steps: 2,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t('Cases reported late')} lede={i18n.t('When a forecast is made, the last period is often not fully reported yet.')} />
            <LateReporting step={step} />
            <Points
                step={step}
                items={[
                    <>{rich(i18n.t('<strong>With complete data</strong>, the forecast follows the season from the last month’s cases.'))}</>,
                    <>{rich(i18n.t('<strong>With only {{share}} of the last month reported</strong> (the ring is what came in later), the same model forecasts far too low for every month ahead.', { share: `${Math.round(INCOMPLETE_SHARE * 100)}%` }))}</>,
                    <>{rich(i18n.t('<strong>What to do:</strong> check how complete the last period is before each run, and wait until it is complete.'))}</>,
                ]}
            />
            <p className="wrong-source">{i18n.t('Made-up monthly cases of a district. The forecast is seasonal shift persistence, which starts from the last month’s cases.')}</p>
        </>
    ),
};

// Pipeline change -------------------------------------------------------------------------------------------------

const PIPELINE_MONTHS = nextMonths('202012', 60);
/** Index of the first month predicted with the model: from here the pipeline gives percentages. */
const PRODUCTION_AT = 48;
const COVERAGE = PIPELINE_MONTHS.map((_, index) => {
    const ratio = Math.min(0.85, 0.42 + index * 0.005 + 0.03 * Math.sin((index / 12) * 2 * Math.PI));
    return index >= PRODUCTION_AT ? Math.round(ratio * 100) : Math.round(ratio * 100) / 100;
});

export const pipelineChange: Slide = {
    title: N_('A change in the data pipeline'),
    part: 1,
    steps: 2,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t('A change in the data pipeline')} lede={i18n.t('Coverage of an intervention, such as bed nets, used as a covariate.')} />
            <LineChart
                label={i18n.t('Coverage of an intervention by month: a ratio up to when predicting starts, a percentage after')}
                labels={PIPELINE_MONTHS.map(period => `${period.slice(4, 6)}/${period.slice(2, 4)}`)}
                labelEvery={6}
                lines={[{ values: COVERAGE, className: 'line-chart-second' }]}
                marker={{ index: PRODUCTION_AT, label: i18n.t('Predicting starts') }}
                height={260}
            />
            <Points
                step={step}
                items={[
                    <>{rich(i18n.t('<strong>In the data the model was trained and evaluated on,</strong> coverage is a ratio: 0.62.'))}</>,
                    <>{rich(i18n.t('<strong>When predicting starts,</strong> the pipeline gives a percentage: 62. The run still succeeds: the values are numbers, just 100 times larger than any the model has seen.'))}</>,
                    <>{rich(i18n.t('<strong>What to do:</strong> check the data for a prediction against the data of the evaluation: units, ranges, org units and periods.'))}</>,
                ]}
            />
            <p className="wrong-source">{i18n.t('Made-up coverage, to show the change.')}</p>
        </>
    ),
};

// Monitoring --------------------------------------------------------------------------------------------------------

const percent = (value: number) => value.toLocaleString(undefined, { style: 'percent', maximumFractionDigits: 0, signDisplay: 'exceptZero' });
/** A share without its sign, for text that already says better or worse. */
const share = (value: number) => value.toLocaleString(undefined, { style: 'percent', maximumFractionDigits: 0 });

export const monitorFirst: Slide = {
    title: N_('Monitor before you act on the forecasts'),
    part: 2,
    steps: 2,
    content: ({ step }) => {
        const { monitoring, baselineCheck } = chap.data;
        return (
            <>
                <Heading
                    title={i18n.t('Monitor before you act on the forecasts')}
                    lede={i18n.t('Many problems, such as late reporting or a changed pipeline, show up in the first runs. Let the prediction setup run for a while before anyone acts on its forecasts.')}
                />
                <div className="split split-wide">
                    <div>
                        <MonitoringChart monitoring={monitoring} metricName={baselineCheck.metric.name} baselineName={baselineCheck.baseline} formatValue={percent} height={300} />
                        <p className="wrong-source">{i18n.t('Monitoring in the Modeling App, for the prediction setup on Chap’s demo server (simulated weekly dengue).')}</p>
                    </div>
                    <Points
                        step={step}
                        items={[
                            <>{rich(i18n.t('<strong>Grey:</strong> how the model did against {{baseline}} in each split of its evaluation.', { baseline: baselineCheck.baseline }))}</>,
                            <>{rich(i18n.t('<strong>Blue:</strong> each prediction run, scored as its cases come in. Here {{runs}} runs, {{low}} to {{high}} better than the baseline, against {{evaluation}} in the evaluation: a few runs are not enough to tell a difference.', {
                                runs: monitoring.points.filter(point => point.source === 'prediction').length,
                                low: share(Math.min(...monitoring.points.filter(point => point.source === 'prediction').map(point => point.value ?? 0))),
                                high: share(Math.max(...monitoring.points.filter(point => point.source === 'prediction').map(point => point.value ?? 0))),
                                evaluation: share(monitoring.evaluationValue ?? 0),
                            }))}</>,
                            <>{rich(i18n.t('<strong>Worse than the baseline, or far below the evaluation?</strong> Find out why before the forecasts are used.'))}</>,
                        ]}
                    />
                </div>
            </>
        );
    },
};

// Later drop ------------------------------------------------------------------------------------------------------

/** Weeks into the two-year series when the two provinces merge. */
const MERGE_AT = 78;

const merged = () => {
    const { periods, a, b } = chap.data.twoProvinces;
    return {
        labels: periods.map(period => period.replace('W', ' W')),
        a: a.map((value, index) => (index >= MERGE_AT ? null : value)),
        b: b.map((value, index) => (index >= MERGE_AT && value != null ? value + (a[index] ?? 0) : value)),
        /** Province B's own cases after the merge, to show how much it grew. */
        bOwn: b.map((value, index) => (index >= MERGE_AT ? value : null)),
    };
};

export const laterDrop: Slide = {
    title: N_('Performance can drop later'),
    part: 2,
    steps: 2,
    content: ({ step }) => {
        const series = merged();
        return (
            <>
                <Heading title={i18n.t('Performance can drop later')} lede={i18n.t('A model that did well for months can start to do worse.')} />
                <LineChart
                    label={i18n.t('Weekly cases in two provinces that are merged: one stops reporting, the other reports the cases of both')}
                    labels={series.labels}
                    labelEvery={13}
                    lines={[{ values: series.bOwn, className: 'line-chart-ghost' }, { values: series.a, className: 'line-chart-reported' }, { values: series.b, className: 'line-chart-second' }]}
                    marker={{ index: MERGE_AT, label: i18n.t('The org units are merged') }}
                    height={250}
                />
                <p className="wrong-legend">
                    <span className="wrong-legend-a">{i18n.t('Province A')}</span>
                    <span className="wrong-legend-b">{i18n.t('Province B')}</span>
                    <span className="wrong-legend-ghost">{i18n.t('Province B without the merge')}</span>
                </p>
                <Points
                    step={step}
                    items={[
                        <>{rich(i18n.t('<strong>The target data changes:</strong> here two provinces are merged. One stops reporting, the other suddenly reports the cases of both, and a model trained on the old pattern is wrong for it.'))}</>,
                        <>{rich(i18n.t('<strong>Other changes:</strong> a new case definition, more testing, or a new reporting form.'))}</>,
                        <>{rich(i18n.t('<strong>Or the model is not flexible enough</strong> to learn a pattern that changes slowly. Monitoring shows the drop, so keep following it.'))}</>,
                    ]}
                />
                <p className="wrong-source">{i18n.t('Chap’s simulated weekly dengue for two provinces of Laos, merged as an example.')}</p>
            </>
        );
    },
};
