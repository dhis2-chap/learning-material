// The slide library: stand-alone slides any presentation can put in its deck with `reuseSlides([...], part)`.
// A library slide takes nothing from the presentation but its saved Chap data (`ChapDataProvider`), so it shows the
// presentation's own snapshot. Each view imports its CSS itself: with `sideEffects` set, a CSS import here is dropped.

import type { Slide } from '@learning-material/deck';
import type { ChapSharedData } from '@learning-material/data';
import { alertsRaised, backtestAgainstActual, latestForecast, modelsByCrps } from './ChapSlides';

export { alertsRaised, backtestAgainstActual, latestForecast, modelsByCrps };

/** Every library slide with its import name and the Chap requests it reads, for the catalogue and the checks. */
export const LIBRARY: { name: string; slide: Slide; needs: (keyof ChapSharedData)[] }[] = [
    { name: 'latestForecast', slide: latestForecast, needs: ['forecast'] },
    { name: 'backtestAgainstActual', slide: backtestAgainstActual, needs: ['evaluation'] },
    { name: 'modelsByCrps', slide: modelsByCrps, needs: ['models', 'setup'] },
    { name: 'alertsRaised', slide: alertsRaised, needs: ['alerts', 'setup'] },
];
