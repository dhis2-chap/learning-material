import { renderPresentation } from '@learning-material/deck';
import { DataSourceButton, DataSourceProvider } from '@learning-material/data';
import { chap } from './chap-data';
import { presentation } from './slides';

// Slides show data saved from Chap Core (src/chap-data.ts, `pnpm snapshot`). The data switch in the top bar lets a
// presenter load a live dataset from Chap instead.
renderPresentation(presentation, {
    wrap: deck => <DataSourceProvider fallback={chap.data.dataset}>{deck}</DataSourceProvider>,
    actions: <DataSourceButton />,
});
