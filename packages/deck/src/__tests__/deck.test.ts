import { describe, expect, it } from 'vitest';
import { parseSlide, parseStep, slideHref, stepBack, stepForward } from '../router';
import { reuseSlides, type Slide } from '../types';

describe('router', () => {
    it('parses the slide number from the hash', () => {
        expect(parseSlide('#/3')).toBe(2);
        expect(parseSlide('')).toBe(0);
        expect(parseSlide('#/-2')).toBe(0);
        expect(parseSlide('#/x')).toBe(0);
        expect(parseSlide(slideHref(4))).toBe(4);
    });

    it('parses the reveal step after the slide number', () => {
        expect(parseStep('#/3')).toBe(0);
        expect(parseStep('#/3/2')).toBe(2);
        expect(parseStep('#/3/x')).toBe(0);
        expect(slideHref(2, 2)).toBe('#/3/2');
        expect(parseSlide(slideHref(2, 2))).toBe(2);
    });

    it('walks through the steps of a slide before moving on, and back through the previous slide', () => {
        expect(stepForward(0, 0, 2, 5)).toEqual([0, 1]);
        expect(stepForward(0, 2, 2, 5)).toEqual([1, 0]);
        expect(stepForward(4, 0, 0, 5)).toBeNull();
        expect(stepBack(1, 2, 3)).toEqual([1, 1]);
        expect(stepBack(1, 0, 3)).toEqual([0, 3]);
        expect(stepBack(0, 0, 0)).toBeNull();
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
