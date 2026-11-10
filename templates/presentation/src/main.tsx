import { renderPresentation } from '@learning-material/deck';
import { DataSourceButton, DataSourceProvider } from '@learning-material/data';
import { presentation } from './slides';

// Slides show data from a Chap Core server: save a dataset with `pnpm snapshot <collection>/<slug> --dataset <id>`,
// import the JSON and pass it as `fallback`, e.g. `<DataSourceProvider fallback={snapshot as PresentationDataset}>`.
// The data switch in the top bar lets a presenter load a live dataset from Chap instead.
renderPresentation(presentation, {
    wrap: deck => <DataSourceProvider>{deck}</DataSourceProvider>,
    actions: <DataSourceButton />,
});
