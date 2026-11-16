import { describe, expect, it } from 'vitest';
import { parseSlide, parseStep, slideHref, stepBack, stepForward } from '../router';
import { importName, reuseCode } from '../ReuseSlide';
import { liveQuestions, reuseSlides, takeSlides, type Presentation, type Slide } from '../types';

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

describe('taking slides from another presentation', () => {
    const question = { id: 'q1', question: 'Which?' };
    const from: Presentation = {
        slug: 'old', label: 'Old', title: 'Old', parts: ['A'],
        slides: [
            { title: 'Start', kind: 'title', content: () => null },
            { title: 'Poll', part: 0, live: [question], content: () => null },
            { title: 'End', part: 0, content: () => null },
        ],
    };

    it('takes slides by title, in the order asked, into a part of this presentation', () => {
        expect(takeSlides(from, ['End', 'Start'], 2).map(slide => [slide.title, slide.part, slide.kind])).toEqual([['End', 2, undefined], ['Start', 2, 'section']]);
    });

    it('fails on a title that is not there, naming the ones that are', () => {
        expect(() => takeSlides(from, ['Missing'], 0)).toThrow('Old (old) has no slide "Missing". Its slides: "Start", "Poll", "End"');
    });

    it('brings the live questions of a taken slide, each once', () => {
        const into: Presentation = { slug: 'new', label: 'New', title: 'New', parts: ['A'], live: [question], slides: takeSlides(from, ['Poll'], 0) };
        expect(liveQuestions(into)).toEqual([question]);
        expect(liveQuestions({ ...into, live: undefined })).toEqual([question]);
    });
});

describe('the reuse code', () => {
    it('imports a presentation under its slug in camel case and quotes the title', () => {
        expect(importName('metrics-together')).toBe('metricsTogether');
        expect(importName('session-1')).toBe('session1');
        const code = reuseCode({ slug: 'session-1', label: 'Session 1', title: 'S', parts: [], slides: [] }, { title: "What's a model?", content: () => null });
        expect(code).toContain(`import { presentation as session1 } from '@learning-material/session-1/slides';`);
        expect(code).toContain(`...takeSlides(session1, ['What\\'s a model?'], 0),`);
    });
});
