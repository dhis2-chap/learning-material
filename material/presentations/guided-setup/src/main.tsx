import { renderPresentation } from '@learning-material/deck';
import { ChapDataProvider } from '@learning-material/data';
import { chap } from './chap-data';
import { presentation } from './slides';

// The slides show screen recordings, not charts. The Chap snapshot (src/chap-data.ts) is kept so library slides can be
// added later and show this presentation's own data.
renderPresentation(presentation, {
    wrap: deck => <ChapDataProvider data={chap.data}>{deck}</ChapDataProvider>,
});
