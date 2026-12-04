import { renderPresentation } from '@learning-material/deck';
import { ChapDataProvider } from '@learning-material/data';
import { chap } from './chap-data';
import { presentation } from './slides';

// The slides of this presentation show the data in src/data/malawi-months.json (see series.ts), not Chap data, so
// there is no data switch in the top bar. The Chap snapshot (src/chap-data.ts) is kept for slides taken from the
// library later.
renderPresentation(presentation, {
    wrap: deck => <ChapDataProvider data={chap.data}>{deck}</ChapDataProvider>,
});
