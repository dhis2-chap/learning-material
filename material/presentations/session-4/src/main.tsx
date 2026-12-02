import { renderPresentation } from '@learning-material/deck';
import { ChapDataProvider, DataSourceProvider } from '@learning-material/data';
import { chap } from './chap-data';
import { presentation } from './slides';

// Slides show this presentation's own Chap snapshot (src/chap-data.ts, `pnpm snapshot`): library slides read it
// through ChapDataProvider. No data switch: no slide reads a live dataset, and the results come from climate-demo-dev.
renderPresentation(presentation, {
    wrap: deck => (
        <ChapDataProvider data={chap.data}>
            <DataSourceProvider fallback={chap.data.dataset}>{deck}</DataSourceProvider>
        </ChapDataProvider>
    ),
});
