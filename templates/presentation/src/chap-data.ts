import { defineChapData, readChapData, toPresentationDataset } from '@learning-material/data';
import saved from './data/chap.json';

// What this presentation takes from Chap Core, one named request per thing a slide shows, cut down to what the slide
// uses. `pnpm snapshot __COLLECTION__/__SLUG__` runs them (master by default) and saves the results to data/chap.json.
// Material shares prediction setup 2 on master ("Weekly simulated dengue"): dataset 5, backtest 4. Its cases are simulated.
const PROVINCE = 'XKGgynPS1WZ';

export const requests = defineChapData({
    // The data switch's default and what useDataset() / useCaseSeries() read: one province of dataset 5, the one with
    // most of setup 2's alerts. Drop features the slides do not use. More recipes: AGENTS.md, "Chap data".
    dataset: async chap => {
        const dataset = toPresentationDataset(await chap.datasets.getDatasetV1CrudDatasetsDatasetIdGet(5));
        return { ...dataset, orgUnits: dataset.orgUnits.filter(unit => unit.id === PROVINCE), observations: dataset.observations.filter(row => row.orgUnit === PROVINCE) };
    },
});

/** What the requests above returned, typed by them: `chap.data.dataset`. */
export const chap = readChapData<typeof requests>(saved);
