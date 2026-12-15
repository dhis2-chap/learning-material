import { describe, expect, it } from 'vitest';
import {
    everyStepFromUrl,
    answersFromUrl,
    exportFileName,
    exportModeFromUrl,
    exportPages,
    exportQuery,
    freezeMediaQueries,
    isSizeQuery,
    pageBreaks,
    pageNotes,
} from '../exporting';
import { buildPptx } from '../pptx';
import type { Slide } from '../types';
import { stillTime } from '../VideoStill';

const slide = (title: string, steps?: number): Slide => ({ title, steps, content: () => null });

describe('export pages', () => {
    const slides = [slide('Title'), slide('Three points', 2), slide('End', 0)];

    it('is one page per slide, at its last step so every point shows', () => {
        expect(exportPages({ slides }).map(page => [page.index, page.step])).toEqual([[0, 0], [1, 2], [2, 0]]);
    });

    it('is one page per reveal step with every step', () => {
        expect(exportPages({ slides }, true).map(page => [page.slide.title, page.step])).toEqual([
            ['Title', 0], ['Three points', 0], ['Three points', 1], ['Three points', 2], ['End', 0],
        ]);
    });
});

describe('export URL', () => {
    it('tells the export page from the frame with the slides, and from the deck', () => {
        expect(exportModeFromUrl('')).toBeNull();
        expect(exportModeFromUrl('?live=LIVE-ABC&view=deck')).toBeNull();
        expect(exportModeFromUrl('?export')).toBe('shell');
        expect(exportModeFromUrl(exportQuery())).toBe('shell');
        expect(exportModeFromUrl(exportQuery({ frame: true }))).toBe('frame');
        expect(everyStepFromUrl(exportQuery({ frame: true }))).toBe(false);
        expect(everyStepFromUrl(exportQuery({ frame: true, everyStep: true }))).toBe(true);
        expect(exportQuery({ frame: true, lang: 'fr' })).toBe('?export=frame&lang=fr');
        expect(exportQuery({ lang: 'en' })).toBe('?export');
        expect(answersFromUrl(exportQuery({ frame: true }))).toBe(false);
        expect(answersFromUrl(exportQuery({ frame: true, answers: true, lang: 'fr' }))).toBe(true);
    });

    it('names the file after the slug', () => {
        expect(exportFileName('session-1', 'pdf')).toBe('session-1.pdf');
        expect(exportFileName('session-1', 'pptx', true)).toBe('session-1-every-step.pptx');
        expect(exportFileName('session-1', 'pdf', false, 'fr')).toBe('session-1-fr.pdf');
        expect(exportFileName('quiz', 'pdf', false, 'fr', true)).toBe('quiz-fr-answers.pdf');
    });
});

describe('pageNotes', () => {
    it('is the title, then the text line by line, without empty lines or the title twice', () => {
        expect(pageNotes('Take home', 'Take home\n\n  Read the   band.\n\n\nBeat the baseline. ')).toBe('Take home\nRead the band.\nBeat the baseline.');
        expect(pageNotes('Divider', '')).toBe('Divider');
    });
});

describe('freezeMediaQueries', () => {
    const media = (mediaText: string, cssRules: unknown[] = []) => ({ media: { mediaText }, cssRules });

    it('fixes queries about the window size to whether they match now, and leaves print and other queries alone', () => {
        const narrow = media('(max-width: 1100px)');
        const wide = media('(min-width: 761px)');
        const print = media('print');
        const motion = media('(prefers-reduced-motion: reduce)');
        const nested = media('(max-width: 760px)');
        const supports = { conditionText: '(display: grid)', cssRules: [nested] };
        const sheet = { cssRules: [{ selectorText: '.slide' }, narrow, wide, print, motion, supports] };
        const frozen = freezeMediaQueries([sheet], query => query === '(min-width: 761px)');
        expect(frozen).toBe(3);
        expect([narrow, wide, print, motion, nested].map(rule => rule.media.mediaText)).toEqual(['not all', 'all', 'print', '(prefers-reduced-motion: reduce)', 'not all']);
    });

    it('skips a style sheet it may not read', () => {
        const foreign = { get cssRules(): never { throw new Error('SecurityError'); } };
        expect(freezeMediaQueries([foreign], () => true)).toBe(0);
    });

    it('knows which queries are about the size', () => {
        expect(isSizeQuery('(min-width: 1500px) and (min-height: 1000px)')).toBe(true);
        expect(isSizeQuery('(orientation: portrait)')).toBe(true);
        expect(isSizeQuery('print and (max-width: 600px)')).toBe(false);
        expect(isSizeQuery('(prefers-color-scheme: dark)')).toBe(false);
    });
});

describe('stillTime', () => {
    it('is a second before the end, where a recording holds its result', () => {
        expect(stillTime(30)).toBe(29);
        expect(stillTime(0.6)).toBe(0);
        expect(stillTime(Number.NaN)).toBe(0);
        expect(stillTime(Number.POSITIVE_INFINITY)).toBe(0);
    });
});

describe('buildPptx', () => {
    // A 1 × 1 white JPEG.
    const pixel = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

    it('makes a 16:9 file with a picture per slide and the slide text in the notes', async () => {
        const pptx = buildPptx([
            { image: pixel, title: 'One', notes: 'One\nFirst point' },
            { image: pixel, title: 'Two', notes: 'Two' },
        ], { title: 'Session 1 · Models' });
        const zip = (await pptx.write({ outputType: 'nodebuffer' })) as Buffer;
        const names = zip.toString('latin1');
        expect(zip.subarray(0, 2).toString()).toBe('PK');
        expect(names).toContain('ppt/slides/slide2.xml');
        expect(names).not.toContain('ppt/slides/slide3.xml');
        expect(names).toContain('ppt/notesSlides/notesSlide2.xml');
        expect(pptx.layout).toBe('LAYOUT_WIDE');
    });
});

describe('pageBreaks', () => {
    it('is one page when it fits', () => {
        expect(pageBreaks(500, 648, [])).toEqual([[0, 500]]);
    });

    it('ends a page before a line that would be cut, and goes on from there', () => {
        // Lines of 30 px every 40 px: the one at 640–670 would cross 648.
        const lines = Array.from({ length: 30 }, (_, index) => [index * 40, index * 40 + 30] as [number, number]);
        expect(pageBreaks(1200, 648, lines)).toEqual([[0, 640], [640, 1200]]);
    });

    it('never leaves a page less than half full: a block almost as tall as a page is cut, between its lines', () => {
        const card: [number, number] = [10, 640];
        const lines: [number, number][] = [[20, 40], [600, 620], [630, 660]];
        const slices = pageBreaks(1400, 648, [card, ...lines, [700, 1340]]);
        expect(slices[0]).toEqual([0, 630]);
        expect(slices.every(([start, end], index) => index === slices.length - 1 || end - start >= 324)).toBe(true);
        expect(slices.at(-1)?.[1]).toBe(1400);
    });
});
