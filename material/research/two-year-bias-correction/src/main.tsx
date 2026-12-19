import { renderPresentation } from '@learning-material/deck';
import { presentation } from './slides';

// A research note: its slides draw the study's published results (src/data/results.json, exported by the study's
// code at the commit in presentation.yaml), not Chap data, so there is no data provider and no data switch.
renderPresentation(presentation);
