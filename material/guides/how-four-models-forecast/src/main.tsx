import { renderPresentation } from '@learning-material/deck';
import { ChapDataProvider, DataSourceButton, DataSourceProvider } from '@learning-material/data';
import { chap } from './chap-data';
import { presentation } from './slides';

// Slides show this presentation's own Chap snapshot (src/chap-data.ts, `pnpm snapshot`): library slides read it
// through ChapDataProvider. The data switch in the top bar lets a presenter load a live dataset from Chap instead.
renderPresentation(presentation, {
    wrap: deck => (
        <ChapDataProvider data={chap.data}>
            <DataSourceProvider fallback={chap.data.dataset}>{deck}</DataSourceProvider>
        </ChapDataProvider>
    ),
    actions: <DataSourceButton />,
});
