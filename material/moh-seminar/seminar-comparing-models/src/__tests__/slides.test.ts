import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Presentation } from '@learning-material/deck';

// The slide list is built when the module loads: `takeSlides` throws there if a slide taken from Session 1 or 2 has
// been renamed or removed. The deck's blocks expect a browser when they are imported; the tests only read the slide
// list and render nothing, so stand-ins for the globals those imports touch are enough.
/** Stands in for `document`: every property and every call gives the same object back, so feature checks at import pass. */
const anything: unknown = new Proxy(function () {}, {
    get: (_target, key) => (key === Symbol.toPrimitive ? () => '' : anything),
    apply: () => anything,
    has: () => true,
});

// chap-blocks' map component loads a map library the test runner cannot read. No slide here draws a map.
vi.mock('../../../../../vendor/chap-blocks/packages/ui/src/components/maps/MapItem', () => ({ default: () => null, MapContext: {} }));

let presentation: Presentation;
beforeAll(async () => {
    const browser = globalThis as Record<string, unknown>;
    browser.Element ??= class {};
    browser.HTMLElement ??= class {};
    browser.localStorage ??= { getItem: () => null, setItem: () => undefined, removeItem: () => undefined };
    browser.sessionStorage ??= browser.localStorage;
    browser.document ??= anything;
    ({ presentation } = await import('../slides'));
});

describe('seminar-comparing-models', () => {
    it('builds its slide list, with the slides it takes from the webinar sessions', () => {
        expect(presentation.slides).toHaveLength(21);
    });

    it('has no two slides with the same title', () => {
        const titles = presentation.slides.map(slide => slide.title);
        expect(new Set(titles).size).toBe(titles.length);
    });

    it('takes no slide that needs a live join', () => {
        expect(presentation.slides.filter(slide => slide.live?.length)).toEqual([]);
    });

    it('puts every slide after the goals in one of its parts', () => {
        expect(presentation.slides.slice(2).every(slide => slide.part === 0 || slide.part === 1)).toBe(true);
    });
});
