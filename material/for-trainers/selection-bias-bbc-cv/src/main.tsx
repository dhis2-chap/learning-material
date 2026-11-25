import { renderPresentation } from '@learning-material/deck';
import { ChapDataProvider, DataSourceProvider } from '@learning-material/data';
import { chap } from './chap-data';
import { presentation } from './slides';

// Slides show this presentation's own Chap snapshot (src/chap-data.ts, `pnpm snapshot`): library slides read it
// through ChapDataProvider. These slides draw made-up scores (src/bbc.ts), so there is no data switch in the top bar.
renderPresentation(presentation, {
    wrap: deck => (
        <ChapDataProvider data={chap.data}>
            <DataSourceProvider fallback={chap.data.dataset}>{deck}</DataSourceProvider>
        </ChapDataProvider>
    ),
});
