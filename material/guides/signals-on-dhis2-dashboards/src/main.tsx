import { renderPresentation } from '@learning-material/deck';
import { presentation } from './slides';

// The slides show screen recordings and screenshots, not Chap data, so there is no data switch. (src/chap-data.ts and
// its snapshot are what `pnpm new` made.)
renderPresentation(presentation);
