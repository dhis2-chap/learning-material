import { readChapData } from './chapData';
import { CHAP_REQUESTS } from './chapRequests';
import saved from './data/chap.json';

/**
 * The shared Chap dataset as saved in this package (`pnpm snapshot data`). Only the slide library and tests read it
 * directly. A presentation keeps its own copy: it spreads `CHAP_REQUESTS` into its `src/chap-data.ts` and runs
 * `pnpm snapshot <collection>/<slug>`, so updating this file never changes material that is already made.
 */
export const CHAP_SHARED = readChapData(saved, CHAP_REQUESTS);
