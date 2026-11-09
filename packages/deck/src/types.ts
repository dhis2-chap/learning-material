import type { ReactNode } from 'react';

export interface Slide {
    /** Short title for the browser tab, the slide list and the next/previous buttons. */
    title: string;
    /** Index into `Presentation.parts`; title slides have none. */
    part?: number;
    /** `title` and `section` slides are centred dividers; `content` is the default. */
    kind?: 'title' | 'section' | 'content';
    /** Speaker notes. Not rendered on the slide; press N to show them. */
    notes?: string;
    content: () => ReactNode;
}

export interface Presentation {
    /** Folder name under `presentations/<collection>/`; the site serves it at `/<collection>/<slug>/` and `/<slug>/`. */
    slug: string;
    /** Shown next to the logo, e.g. `Session 1`. */
    label: string;
    title: string;
    parts: string[];
    slides: Slide[];
}

/** Slides from another presentation, renumbered into `part` of this one. Use it to recap or extend a previous session. */
export const reuseSlides = (slides: Slide[], part: number | undefined): Slide[] =>
    slides.map(slide => ({ ...slide, part, kind: slide.kind === 'title' ? 'section' : slide.kind }));
