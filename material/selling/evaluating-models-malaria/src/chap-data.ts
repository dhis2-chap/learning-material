import { CHAP_ORG_UNIT, CHAP_REQUESTS, CHAP_SETUP, comparePeriodIds, defineChapData, readChapData } from '@learning-material/data';
import saved from './data/chap.json';

// What this presentation takes from Chap Core. CHAP_REQUESTS is the shared dataset (prediction setup 2 on master,
// one province: its dataset, backtests, latest forecast and alerts; the cases are simulated), which the slide library
// reads. `pnpm new` copied the shared snapshot from packages/data into data/chap.json, so this presentation has its
// own copy: later changes to the shared one do not change it. Add a named request per extra thing a slide shows, cut
// down to what the slide uses (recipes: AGENTS.md, "Chap data"), then run `pnpm snapshot selling/evaluating-models-malaria`.
/** How many evenly spread quantiles stand for a forecast's samples on 'What a model gives Chap'. */
const SAMPLE_COUNT = 40;
const SAMPLE_LEVELS = Array.from({ length: SAMPLE_COUNT }, (_, index) => (index + 0.5) / SAMPLE_COUNT);

export const requests = defineChapData({
    ...CHAP_REQUESTS,

    /**
     * The latest forecast of the setup (the same one as `forecast`) for the province, as SAMPLE_LEVELS evenly spread
     * quantiles per week: the API gives quantiles of a forecast's samples, not the samples, so the slide 'What a model
     * gives Chap' draws these as the dots that stand for the samples.
     */
    forecastSamples: async chap => {
        const own = (await chap.predictions.getPredictionsV1CrudPredictionsGet()).filter(item => item.predictionSetupId === CHAP_SETUP);
        if (!own.length) throw new Error(`Prediction setup ${CHAP_SETUP} has no predictions on this server`);
        const prediction = own.reduce((latest, item) => (item.id > latest.id ? item : latest));
        const entries = (await chap.predictions.getPredictionEntriesV1AnalyticsPredictionEntryPredictionIdGet(prediction.id, SAMPLE_LEVELS))
            .filter(entry => entry.orgUnit === CHAP_ORG_UNIT);
        const periods = [...new Set(entries.map(entry => entry.period))].sort(comparePeriodIds);
        return {
            predictionId: prediction.id,
            weeks: periods.map(period => ({
                period,
                values: entries
                    .filter(entry => entry.period === period)
                    .sort((a, b) => a.quantile - b.quantile)
                    .map(entry => Math.round(entry.value * 100) / 100),
            })),
        };
    },
});

/** What the requests above returned, typed by them: `chap.data.dataset`. Fails until `pnpm snapshot` has saved them. */
export const chap = readChapData(saved, requests);
