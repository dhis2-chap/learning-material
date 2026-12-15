import type { Presentation, Slide } from './types';

/**
 * Export: every slide of a presentation drawn on its own 1280 × 720 page, to save as PDF (the browser's print) or
 * PowerPoint (which Google Slides imports). `?export` opens the export page: buttons, and a preview in a frame. The
 * frame is `?export=frame`, the slides alone; `pnpm export` opens that one in a headless browser. `&steps=all` gives a
 * page per reveal step, as the slide looks at each press of the arrow key, instead of one page per slide with
 * everything shown. `&answers` shows each quiz question with its right answer picked and explained, for a printed key.
 */
export const EXPORT_WIDTH = 1280;
export const EXPORT_HEIGHT = 720;

export type ExportMode = 'shell' | 'frame';

export const exportModeFromUrl = (search = window.location.search): ExportMode | null => {
    const params = new URLSearchParams(search);
    if (!params.has('export')) return null;
    return params.get('export') === 'frame' ? 'frame' : 'shell';
};

export const everyStepFromUrl = (search = window.location.search) => new URLSearchParams(search).get('steps') === 'all';

export const answersFromUrl = (search = window.location.search) => new URLSearchParams(search).has('answers');

/**
 * The query that opens the export page (`frame`: the slides alone), keeping nothing else of the current URL but the
 * language (`lang`, as in `?lang=fr`; none for English).
 */
export const exportQuery = ({ frame = false, everyStep = false, answers = false, lang }: { frame?: boolean; everyStep?: boolean; answers?: boolean; lang?: string } = {}) =>
    `?export${frame ? '=frame' : ''}${everyStep ? '&steps=all' : ''}${answers ? '&answers' : ''}${lang && lang !== 'en' ? `&lang=${lang}` : ''}`;

export interface ExportPage {
    /** Index of the slide in the presentation. */
    index: number;
    slide: Slide;
    /** The reveal step the page shows. */
    step: number;
}

/** One page per slide, at its last step so every point shows; with `everyStep`, one page per step of every slide. */
export const exportPages = (presentation: Pick<Presentation, 'slides'>, everyStep = false): ExportPage[] =>
    presentation.slides.flatMap((slide, index) => {
        const last = Math.max(0, slide.steps ?? 0);
        const steps = everyStep ? Array.from({ length: last + 1 }, (_, step) => step) : [last];
        return steps.map(step => ({ index, slide, step }));
    });

/**
 * The speaker notes of an exported slide: its title, then the text on it, one line per line of text, without the
 * empty lines and without the title again when the slide starts with it.
 */
export const pageNotes = (title: string, text: string) => {
    const lines = text.split('\n').map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (lines[0] === title) lines.shift();
    return [title, ...lines].join('\n');
};

/** A name for the saved file: the slug, with `-every-step` when it has a page per step and `-answers` when it shows them. */
export const exportFileName = (slug: string, extension: 'pdf' | 'pptx', everyStep = false, lang?: string, answers = false) =>
    `${slug}${lang && lang !== 'en' ? `-${lang}` : ''}${everyStep ? '-every-step' : ''}${answers ? '-answers' : ''}.${extension}`;

/** What the slides page reports once every page is drawn: `pnpm export` and the export page's buttons wait for it. */
export interface ExportSummary {
    /** The presentation's label and title, as the deck's top bar shows them. */
    title: string;
    /** `continued`: the second or later page of a slide too long for one; `overflow`: still cut off at the bottom. */
    pages: { title: string; notes: string; continued: boolean; overflow: boolean }[];
}

/** A media query about the size of the window, which the export fixes (`freezeMediaQueries`); not print or screen ones. */
export const isSizeQuery = (media: string) =>
    /\b(min-|max-)?(width|height|aspect-ratio|orientation)\b/.test(media) && !/\b(print|screen)\b/.test(media);

type RuleList = { cssRules: ArrayLike<CSSRule> };

/**
 * Fixes every media query about the window's size to what it is now, in the 1280 × 720 frame: on, or off. The browser
 * prints with the paper size of the print window (Letter or A4, about 800 pixels wide) for media queries, even when the
 * page asks for 1280 × 720, and the deck's narrow-screen rules would rearrange the slides on paper. With the queries
 * fixed, the printed pages are laid out as they are shown. Run it again when more styles arrive.
 */
export const freezeMediaQueries = (sheets: ArrayLike<RuleList>, matches: (media: string) => boolean) => {
    let frozen = 0;
    const visit = (list: RuleList) => {
        let rules: ArrayLike<CSSRule>;
        try {
            rules = list.cssRules;
        } catch {
            return; // a style sheet from another site cannot be read
        }
        for (const rule of Array.from(rules)) {
            if (!('cssRules' in rule)) continue;
            // An @media rule (an @import has a media list too, but no rules of its own).
            const media = (rule as Partial<CSSMediaRule>).media;
            if (media && isSizeQuery(media.mediaText)) {
                media.mediaText = matches(media.mediaText) ? 'all' : 'not all';
                frozen += 1;
            }
            visit(rule as unknown as RuleList);
        }
    };
    Array.from(sheets).forEach(visit);
    return frozen;
};

/**
 * Where a slide too long for one page is cut into pages: `[start, end]` of each, in pixels from the top of its
 * content. A page ends before anything that must not be cut (a line of text, a picture, a card: `blocks`, each its top
 * and bottom) would cross the edge. A page is never less than half full: what would make it so (a card almost as tall
 * as a page, starting near the top) is cut, between its own lines where it can be.
 */
export const pageBreaks = (total: number, room: number, blocks: [number, number][]): [number, number][] => {
    const whole = blocks.filter(([top, bottom]) => bottom - top <= room);
    const slices: [number, number][] = [];
    let start = 0;
    while (total - start > 1) {
        let end = start + room;
        if (end >= total) {
            slices.push([start, total]);
            break;
        }
        const shortest = start + room / 2;
        for (;;) {
            const crossing = whole.filter(([top, bottom]) => top < end - 0.5 && bottom > end + 0.5 && top >= shortest);
            if (!crossing.length) break;
            end = Math.min(...crossing.map(([top]) => top));
        }
        slices.push([start, end]);
        start = end;
    }
    return slices;
};
