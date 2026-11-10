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
}

/** Slides from another presentation, renumbered into `part` of this one. Use it to recap or extend a previous session. */
export const reuseSlides = (slides: Slide[], part: number | undefined): Slide[] =>
    slides.map(slide => ({ ...slide, part, kind: slide.kind === 'title' ? 'section' : slide.kind }));
