import { defineChapData, readChapData, toPresentationDataset } from '@learning-material/data';
import saved from './data/chap.json';

// What this presentation takes from Chap Core, one named request per thing a slide shows, cut down to what the slide
// uses. `pnpm snapshot __COLLECTION__/__SLUG__` runs them (master by default) and saves the results to data/chap.json.
// Material shares prediction setup 2 on master ("Weekly simulated dengue"): dataset 5, backtest 4. Its cases are simulated.
export const requests = defineChapData({
    // The data switch's default and what useDataset() / useCaseSeries() read: one province of dataset 5.
    dataset: async chap => {
        const dataset = toPresentationDataset(await chap.datasets.getDatasetV1CrudDatasetsDatasetIdGet(5));
        const [province] = dataset.orgUnits;
        return { ...dataset, orgUnits: [province], observations: dataset.observations.filter(row => row.orgUnit === province.id) };
    },
});

/** What the requests above returned, typed by them: `chap.data.dataset`. */
export const chap = readChapData<typeof requests>(saved);
