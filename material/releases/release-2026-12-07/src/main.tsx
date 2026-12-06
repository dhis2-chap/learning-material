import { renderPresentation } from '@learning-material/deck';
import { ChapDataProvider } from '@learning-material/data';
import { chap } from './chap-data';
import { presentation } from './slides';

renderPresentation(presentation, {
    wrap: deck => <ChapDataProvider data={chap.data}>{deck}</ChapDataProvider>,
});
