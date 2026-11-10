import saved from '../snapshots/master-setup-2.json';
import type { ChapSnapshot } from './snapshot';

/**
 * The data new material uses: prediction setup 2 on Chap Core master ("Weekly simulated dengue (OCS temperature,
 * WorldPop)"), with its dataset, backtests, predictions and alerts. The case numbers in it are simulated.
 * Refresh with `pnpm snapshot --setup 2`. On its own import path so presentations that do not use it skip the 9 MB.
 */
export const CHAP_SNAPSHOT = saved as unknown as ChapSnapshot;
