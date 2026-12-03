import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Presentation } from '@learning-material/deck';
import { fakeBrowser } from './browser';

// chap-blocks' map component loads a map library the test runner cannot read. No slide here draws a map.
vi.mock('../../../../../vendor/chap-blocks/packages/ui/src/components/maps/MapItem', () => ({ default: () => null, MapContext: {} }));

// The Modeling App's forecast chart and the quiz block (which reads saved answers) need a real browser; every other
// slide is rendered here at each of its steps, so a view that throws on the saved data, or prints a missing number,
// fails the build.
const NEEDS_BROWSER = ['The latest forecast', 'The forecast and the thresholds', 'Quick check: is a signal raised?', 'Quick check: overlapping bands'];

let presentation: Presentation;
beforeAll(async () => {
    fakeBrowser();
    ({ presentation } = await import('../slides'));
});

describe('the slides on the saved Chap data', () => {
    it('render at every step without a missing number', () => {
        const slides = presentation.slides.filter(slide => !NEEDS_BROWSER.includes(slide.title));
        expect(slides.length).toBe(presentation.slides.length - NEEDS_BROWSER.length);
        for (const slide of slides) {
            for (let step = 0; step <= (slide.steps ?? 0); step += 1) {
                const html = renderToStaticMarkup(<>{slide.content({ step })}</>);
                expect(html.length, slide.title).toBeGreaterThan(0);
                expect(html, slide.title).not.toMatch(/NaN|undefined/);
            }
        }
    });
});
