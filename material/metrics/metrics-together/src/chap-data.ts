import { METRIC_REQUESTS, defineChapData, readChapData } from '@learning-material/data';
import saved from './data/chap.json';

// What this presentation takes from Chap Core: Chap's own scores for every backtest on the shared dataset (simulated
// weekly dengue cases on master). After changing a request, run `pnpm snapshot metrics/metrics-together`.
export const requests = defineChapData({
    ...METRIC_REQUESTS,
});

/** What the requests above returned: `chap.data.backtestScores`. Fails until `pnpm snapshot` has saved them. */
export const chap = readChapData(saved, requests);
