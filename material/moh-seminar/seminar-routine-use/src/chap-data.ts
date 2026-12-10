import { CHAP_ORG_UNIT, CHAP_REQUESTS, CHAP_SETUP, comparePeriodIds, defineChapData, readChapData, toPresentationDataset } from '@learning-material/data';
import saved from './data/chap.json';

// What this presentation takes from Chap Core. CHAP_REQUESTS is the shared dataset (prediction setup 2 on master,
// one province: its dataset, backtests, latest forecast and alerts; the cases are simulated), which the slide library
// reads. `pnpm new` copied the shared snapshot from packages/data into data/chap.json, so this presentation has its
// own copy: later changes to the shared one do not change it. Add a named request per extra thing a slide shows, cut
// down to what the slide uses (recipes: AGENTS.md, "Chap data"), then run `pnpm snapshot moh-seminar/seminar-routine-use`.
export const requests = defineChapData({
    ...CHAP_REQUESTS,

    /**
     * The baseline check of the slide 'From an evaluation to a prediction setup' (`BaselineCheck` from chap-blocks): how
     * the prediction setup's own evaluation compares with the default baseline model, on the specification it belongs
     * to, picked as the Modeling App's decision support setup does (`getSelectedReference` in chap-frontend).
     */
    baselineCheck: async chap => {
        const setup = await chap.predictionSetups.getPredictionSetupV1CrudPredictionSetupsPredictionSetupIdGet(CHAP_SETUP);
        const specifications = await chap.backtests.getBacktestSpecificationsV1CrudBacktestSpecificationsGet();
        for (const { id } of specifications) {
            const specification = await chap.backtests.getBacktestSpecificationV1CrudBacktestSpecificationsSpecificationIdGet(id);
            const run = specification.backtests.find(backtest => backtest.id === setup.backtestId);
            if (!run) continue;
            const references = specification.baselines ?? [];
            const scored = references.filter(reference => reference.status === 'done');
            const baseline = scored.find(reference => reference.configuredModel.modelTemplate.name === specification.defaultBaselineModel) ?? scored[0];
            const metric = specification.metrics?.find(item => item.isSelected && item.comparisonOp) ?? specification.metrics?.find(item => item.comparisonOp);
            if (!baseline || !metric) throw new Error(`Specification ${id} has no scored baseline or no metric with a comparison`);
            const value = run.comparisons?.find(comparison => comparison.configuredModelId === baseline.configuredModel.id)?.values[metric.id];
            return {
                specificationId: id,
                model: run.configuredModel?.name ?? run.modelId,
                baseline: baseline.configuredModel.modelTemplate.displayName || baseline.configuredModel.name,
                metric: { id: metric.id, name: metric.displayName, comparisonOp: metric.comparisonOp ?? null },
                improvement: typeof value === 'number' && Number.isFinite(value) ? value : null,
            };
        }
        throw new Error(`No backtest specification holds backtest ${setup.backtestId}`);
    },

    /** The monitoring of the prediction setup, on the metric of the baseline check, for 'Monitor before you act on the forecasts'. */
    monitoring: async chap => {
        const metric = 'crps_log1p';
        const monitoring = await chap.predictionSetups.getPredictionSetupMonitoringV1CrudPredictionSetupsPredictionSetupIdMonitoringGet(CHAP_SETUP, metric);
        return monitoring;
    },

    /**
     * Weekly cases of the setup's province and of the province most like it in size, for the last two years: the
     * slide 'Performance can drop later' merges them (adapted data, see presentation.yaml).
     */
    twoProvinces: async chap => {
        const setup = await chap.predictionSetups.getPredictionSetupV1CrudPredictionSetupsPredictionSetupIdGet(CHAP_SETUP);
        const backtest = await chap.backtests.getBacktestInfoV1CrudBacktestsBacktestIdGet(setup.backtestId);
        const dataset = toPresentationDataset(await chap.datasets.getDatasetV1CrudDatasetsDatasetIdGet(backtest.datasetId));
        const cases = dataset.observations.filter(row => row.featureName === 'disease_cases' && row.value != null);
        const periods = [...new Set(cases.map(row => row.period))].sort(comparePeriodIds).slice(-104);
        const seriesOf = (orgUnit: string) => periods.map(period => cases.find(row => row.orgUnit === orgUnit && row.period === period)?.value ?? null);
        const total = (orgUnit: string) => seriesOf(orgUnit).reduce<number>((sum, value) => sum + (value ?? 0), 0);
        const own = total(CHAP_ORG_UNIT);
        const other = dataset.orgUnits
            .map(unit => unit.id)
            .filter(id => id !== CHAP_ORG_UNIT)
            .map(id => ({ id, difference: Math.abs(total(id) - own) }))
            .sort((a, b) => a.difference - b.difference)[0]?.id;
        if (!other) throw new Error('The dataset has only one org unit');
        return { periods, a: seriesOf(CHAP_ORG_UNIT), b: seriesOf(other) };
    },
});

/** What the requests above returned, typed by them: `chap.data.dataset`. Fails until `pnpm snapshot` has saved them. */
export const chap = readChapData(saved, requests);
