import { renderPresentation } from '@learning-material/deck';
import { presentation } from './slides';

// No data switch: the questions name the numbers of the saved Chap data (src/chap-data.ts) and of Session 2's slides,
// so the slides do not change source.
renderPresentation(presentation);
