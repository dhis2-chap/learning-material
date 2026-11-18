import './winnerNextYear.css';
import './modelsAgainstBaseline.css';
import { Heading, type Slide } from '@learning-material/deck';
import { metricName } from '@learning-material/teaching';
import { BenchmarkTable, type BenchmarkTableRun } from '@chap-blocks/ui/tables';
import { OptimizationDirection, TargetBehavior, type MetricInfo } from '@chap-blocks/api';
import { chap } from '../chap-data';
import { skillRatio, targetDistance } from './compareMetrics.compute';

// What steps 4 to 6 of 'Current model selection flow in Chap' look like: the table from the Modeling App, with one row
// per configured model and one column per metric, first as scores and then compared with the baseline model. The rows
// are the backtests saved with this presentation (simulated cases); the comparisons follow chap-core's comparison
// operators, as on 'How Chap compares a metric with a baseline'.

const TITLE = 'Configured models compared with the baseline model';
/** `configurable_baseline_model:baseline` gives the same samples as Chap's built-in seasonal shift persistence. */
const BASELINE = 'configurable_baseline_model:baseline';
const BASELINE_NAME = 'Baseline model (seasonal shift persistence)';
/** The target of Chap's coverage_10_90, in percent. */
const COVERAGE_TARGET = 80;

const METRIC_IDS = ['crps', 'mae', 'coverage_10_90'];
const errorMetric = (id: string, sortOrder: number): MetricInfo => ({
    id,
    displayName: metricName(id),
    sortOrder,
    isSelected: true,
    optimizationDirection: OptimizationDirection.MINIMIZE,
    comparisonOp: 'skill_ratio',
});
/** Coverage is shown in percent; compared with the baseline it is in percentage points closer to the target. */
const coverageMetric = (compared: boolean): MetricInfo => ({
    id: 'coverage_10_90',
    displayName: 'Coverage 10-90',
    sortOrder: 2,
    isSelected: true,
    unit: compared ? 'points' : '%',
    target: COVERAGE_TARGET,
    targetBehavior: TargetBehavior.AT_LEAST,
    comparisonOp: 'target_distance',
});
const metricsFor = (compared: boolean) => [errorMetric('crps', 0), errorMetric('mae', 1), coverageMetric(compared)];
const SCORES = metricsFor(false);
const COMPARED = metricsFor(true);

const round = (value: number, digits: number) => Number(value.toFixed(digits));

/** The saved backtests that have all three metrics, with coverage in percent. */
const scored = chap.data.models.flatMap(item =>
    item.crps === null || item.mae === null || item.coverage_10_90 === null
        ? []
        : [{ id: item.id, model: item.model, crps: item.crps, mae: item.mae, coverage: item.coverage_10_90 * 100 }],
);
const baseline = scored.find(item => item.model === BASELINE);

const RUNS: BenchmarkTableRun[] = scored.map(item => ({
    id: item.id,
    name: item.model === BASELINE ? BASELINE_NAME : item.model,
    aggregateMetrics: { crps: round(item.crps, 2), mae: round(item.mae, 2), coverage_10_90: round(item.coverage, 1) },
    comparison: baseline && {
        crps: skillRatio(item.crps, baseline.crps),
        mae: skillRatio(item.mae, baseline.mae),
        coverage_10_90: round(targetDistance(item.coverage, baseline.coverage, COVERAGE_TARGET), 1),
    },
}));

const percent = (share: number) => `${Math.abs(share * 100).toFixed(0)}%`;

const ModelsAgainstBaseline = ({ step }: { step: number }) => {
    const compared = step >= 1 && baseline !== undefined;
    const best = [...scored].sort((a, b) => a.crps - b.crps)[0];
    const hidden = (at: number) => (step < at ? 'reveal-hidden' : undefined);
    return (
        <div className="wn-layout mab-layout">
            <div className="wn-table">
                <BenchmarkTable
                    key={compared ? 'compared' : 'scores'}
                    runs={RUNS}
                    metricIds={METRIC_IDS}
                    metrics={compared ? COMPARED : SCORES}
                    reference={compared ? { name: BASELINE_NAME, runId: baseline.id } : undefined}
                    showVersion={false}
                    initialSorting={[{ id: 'metric:crps', desc: false }]}
                />
                <p className="muted">Backtests on Chap, on the same dataset. The cases are simulated.</p>
            </div>
            <div className="wn-text wn-text-large">
                <p>One row per configured model, one column per metric. The best score in each column is in bold.</p>
                <p className={hidden(1)} aria-hidden={step < 1 || undefined}>
                    The same table, compared with the baseline model. Green is better than the baseline model, red is worse.
                </p>
                {baseline && best && (
                    <p className={`wn-summary ${hidden(2) ?? ''}`} aria-hidden={step < 2 || undefined}>
                        The top one on CRPS: <strong>{best.model}</strong>, {percent(skillRatio(best.crps, baseline.crps))} better than the baseline model.
                    </p>
                )}
            </div>
        </div>
    );
};

export const modelsAgainstBaseline: Slide = {
    title: TITLE,
    part: 1,
    steps: 2,
    content: ({ step }) => (
        <>
            {/* The title says "compared with the baseline model" only once the table is: that part comes with step 1, in colour. */}
            <Heading
                title={step >= 1 && baseline ? <>Configured models <span className="mab-added">compared with the baseline model</span></> : 'Configured models'}
                lede="The table you get in the Modeling App after evaluating every configured model."
            />
            <ModelsAgainstBaseline step={step} />
        </>
    ),
};
