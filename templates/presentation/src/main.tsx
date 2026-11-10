import { renderPresentation } from '@learning-material/deck';
import { DataSourceButton, DataSourceProvider } from '@learning-material/data';
import { CHAP_SNAPSHOT } from '@learning-material/data/snapshot';
import { presentation } from './slides';

// Slides show data saved from Chap Core master (`pnpm snapshot --setup 2`): read it with `useChapSnapshot()`
// (setup, backtests, predictions, alerts) or `useDataset()` / `useCaseSeries()`. The data switch in the top bar
// lets a presenter load a live dataset from Chap instead.
renderPresentation(presentation, {
    wrap: deck => <DataSourceProvider snapshot={CHAP_SNAPSHOT}>{deck}</DataSourceProvider>,
    actions: <DataSourceButton />,
});
