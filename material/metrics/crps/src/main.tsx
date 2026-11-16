import { renderPresentation } from '@learning-material/deck';
import { presentation } from './slides';

// The scores come from this presentation's own Chap snapshot (src/chap-data.ts, `pnpm snapshot`), read in slides.tsx.
renderPresentation(presentation);
