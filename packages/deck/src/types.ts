import type { ReactNode } from 'react';
import type { LiveQuestion } from './Live';

export interface Slide {
    /** Short title for the browser tab, the slide list and the next/previous buttons. */
    title: string;
    /** Index into `Presentation.parts`; title slides have none. */
    part?: number;
    /** `title` and `section` slides are centred dividers; `content` is the default. */
    kind?: 'title' | 'section' | 'content';
    /**
     * How many times the arrow key reveals something more before moving to the next slide. The deck renders
     * `content` with the current `step` (0 to `steps`); pass it to `Points` or `Reveal` to show items one by one.
     */
    steps?: number;
    /**
     * Live questions this slide shows (`LivePoll`). They travel with the slide when another presentation takes it,
     * and the phone page lists them with `Presentation.live`.
     */
    live?: LiveQuestion[];
    /**
     * For a slide that is a list to read through, such as the answers at the end of a practice set: it is shown at
     * full size and scrolls, where other slides are shrunk to fit the window.
     */
    scroll?: boolean;
    content: (state: SlideState) => ReactNode;
}

export interface SlideState {
    /** The reveal step the deck is at, 0 at first. Always 0 for slides without `steps`. */
    step: number;
}

export interface Presentation {
    /** Folder name under `material/<collection>/`; the site serves it at `/<collection>/<slug>/` and `/<slug>/`. */
    slug: string;
    /** Shown next to the logo, e.g. `Session 1`. */
    label: string;
    title: string;
    parts: string[];
    slides: Slide[];
    /** Questions the room answers from their phones (`LivePoll` slides). The page behind the QR code lists these. */
    live?: LiveQuestion[];
    /** False hides the thumbs and the comment button under the slides, e.g. on a page for trainers. */
    feedback?: boolean;
}

/** Slides from another presentation, renumbered into `part` of this one. Use it to recap or extend a previous session. */
export const reuseSlides = (slides: Slide[], part: number | undefined): Slide[] =>
    slides.map(slide => ({ ...slide, part, kind: slide.kind === 'title' ? 'section' : slide.kind }));

/**
 * The slides of another presentation with these titles, in the order given, renumbered into `part` of this one:
 * `...takeSlides(session1, ['Three baselines', 'Take home'], 1)`. Fails when a title is not there, so a renamed slide
 * breaks the build instead of quietly dropping out.
 */
export const takeSlides = (from: Presentation, titles: string[], part: number | undefined): Slide[] =>
    reuseSlides(titles.map(title => {
        const slide = from.slides.find(item => item.title === title);
        if (!slide) throw new Error(`${from.label} (${from.slug}) has no slide "${title}". Its slides: ${from.slides.map(item => `"${item.title}"`).join(', ')}`);
        return slide;
    }), part);

/** Every live question of a presentation: its own `live` list, then those its slides carry, each once. */
export const liveQuestions = (presentation: Presentation): LiveQuestion[] => {
    const all = [...(presentation.live ?? []), ...presentation.slides.flatMap(slide => slide.live ?? [])];
    return all.filter((question, index) => all.findIndex(item => item.id === question.id) === index);
};
