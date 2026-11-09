import { describe, expect, it } from 'vitest';
import { parseSlide, slideHref } from '../router';
import { reuseSlides, type Slide } from '../types';

describe('router', () => {
    it('parses the slide number from the hash', () => {
        expect(parseSlide('#/3')).toBe(2);
        expect(parseSlide('')).toBe(0);
        expect(parseSlide('#/-2')).toBe(0);
        expect(parseSlide('#/x')).toBe(0);
        expect(parseSlide(slideHref(4))).toBe(4);
    });
});

describe('reuseSlides', () => {
    it('moves slides into a part of the new presentation and turns a title into a divider', () => {
        const slides: Slide[] = [
            { title: 'Old title', kind: 'title', content: () => null },
            { title: 'Old content', part: 2, content: () => null },
        ];
        const reused = reuseSlides(slides, 0);
        expect(reused.map(slide => [slide.part, slide.kind])).toEqual([[0, 'section'], [0, undefined]]);
    });
});
