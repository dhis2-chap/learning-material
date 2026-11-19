import type { ChapClient } from '@chap-blocks/api';
import { casesAround, CHAP_ORG_UNIT, CHAP_QUANTILES, CHAP_REQUESTS, CHAP_SETUP, comparePeriodIds, defineChapData, readChapData } from '@learning-material/data';
import saved from './data/chap.json';
import type { PlotData, PlotWeek } from './plots';

// What this presentation takes from Chap Core. CHAP_REQUESTS is the shared dataset (prediction setup 2 on master,
// one province: its dataset, backtests, latest forecast and alerts; the cases are simulated), which the slide library
// reads. `pnpm new` copied the shared snapshot from packages/data into data/chap.json, so this presentation has its
// own copy: later changes to the shared one do not change it. Add a named request per extra thing a slide shows, cut
// down to what the slide uses (recipes: AGENTS.md, "Chap data"), then run `pnpm snapshot presentations/session-2-practice`.

const PACKAGE = 'configurable_baseline_model';
/**
 * The configured models of the configurable baseline model that have a backtest on the setup's dataset and are drawn
 * here: seasonal shift persistence as it is (`baseline`), with its band half and twice as wide (`narrow`, `wide`),
 * with no band (`point`) and with every forecast shifted up (`biased_over`).
 */
export const VARIANTS = ['baseline', 'narrow', 'wide', 'point', 'biased_over'] as const;
export type Variant = (typeof VARIANTS)[number];
/** The three provinces of 'One model in three provinces', called A, B and C on the slides: Chap knows them by id only. */
export const PROVINCES = ['FRmrFTE63D0', 'rO2RVJWHpCe', 'vBWtCmNNnCG'] as const;
const WEEKS_BEFORE = 12;
const round = (value: number) => Number(value.toFixed(1));

/**
 * The evaluation plots of the practice set, all at the last split of the setup's own backtest:
 * `variants`, the configured models above for the shared province; `provinces`, the setup's model for three
 * provinces picked to show a good plot, a missed peak inside the band and a forecast that is too high; and
 * `baselineInC`, seasonal shift persistence for the last of the three, to compare with.
 */
const practicePlots = async (chap: ChapClient) => {
    const setup = await chap.predictionSetups.getPredictionSetupV1CrudPredictionSetupsPredictionSetupIdGet(CHAP_SETUP);
    const own = await chap.backtests.getBacktestInfoV1CrudBacktestsBacktestIdGet(setup.backtestId);
    const splitPeriod = [...(own.splitPeriods ?? [])].sort(comparePeriodIds).at(-1);
    if (!splitPeriod) throw new Error(`practicePlots: backtest ${own.id} has no split periods`);
    const all = await chap.backtests.getBacktestsV1CrudBacktestsGet(null, own.datasetId);
    const actual = await chap.backtests.getActualCasesAliasV1AnalyticsActualCasesBacktestIdGet(own.id, [CHAP_ORG_UNIT, ...PROVINCES]);

    const plots = async (backtestId: number, model: string, orgUnits: string[]): Promise<PlotData[]> => {
        const entries = await chap.backtests.getEvaluationEntriesV1AnalyticsEvaluationEntryGet(backtestId, CHAP_QUANTILES, splitPeriod, orgUnits);
        return orgUnits.map(orgUnit => {
            const cases = casesAround(actual.data.filter(item => item.ou === orgUnit), splitPeriod, WEEKS_BEFORE);
            const reported = new Map(cases.map(item => [item.pe, item.value]));
            const periods = [...new Set(entries.filter(entry => entry.orgUnit === orgUnit).map(entry => entry.period))].sort(comparePeriodIds);
            const weeks = periods.map((period): PlotWeek => {
                const quantile = (q: number) => {
                    const found = entries.find(entry => entry.orgUnit === orgUnit && entry.period === period && entry.quantile === q);
                    if (!found) throw new Error(`practicePlots: ${model}, ${orgUnit}, ${period} has no ${q} quantile`);
                    return round(found.value);
                };
                return [period, quantile(0.1), quantile(0.25), quantile(0.5), quantile(0.75), quantile(0.9), reported.get(period) ?? null];
            });
            if (weeks.length === 0) throw new Error(`practicePlots: ${model} has no forecast for ${orgUnit} at ${splitPeriod}`);
            return {
                model,
                orgUnit,
                splitPeriod,
                before: cases.filter(item => comparePeriodIds(item.pe, splitPeriod) < 0).flatMap(item => (item.value == null ? [] : [[item.pe, item.value] as [string, number]])),
                weeks,
            };
        });
    };
    const variant = async (name: Variant, orgUnits: string[]) => {
        const found = all.filter(item => item.configuredModel?.name === `${PACKAGE}:${name}`).sort((a, b) => b.id - a.id)[0];
        if (!found) throw new Error(`practicePlots: no backtest of ${PACKAGE}:${name} on dataset ${own.datasetId}`);
        return plots(found.id, `${PACKAGE}:${name}`, orgUnits);
    };

    const variants: PlotData[] = [];
    for (const name of VARIANTS) variants.push(...(await variant(name, [CHAP_ORG_UNIT])));
    return {
        splitPeriod,
        /** How much the backtest's scores are an average over. */
        backtest: { orgUnits: own.orgUnits?.length ?? 0, splits: own.splitPeriods?.length ?? 0 },
        variants,
        provinces: await plots(own.id, own.configuredModel?.name ?? own.modelId, [...PROVINCES]),
        baselineInC: (await variant('baseline', [PROVINCES[2]]))[0],
    };
};

export const requests = defineChapData({
    ...CHAP_REQUESTS,
    practicePlots,
});

/** What the requests above returned, typed by them: `chap.data.dataset`. Fails until `pnpm snapshot` has saved them. */
export const chap = readChapData(saved, requests);
