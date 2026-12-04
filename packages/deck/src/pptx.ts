import PptxGenJS from 'pptxgenjs';

/** One exported slide: a picture of the page (a data URL), its title and its speaker notes. */
export interface PptxSlide {
    image: string;
    title: string;
    notes: string;
}

/**
 * A PowerPoint file (16:9) with one picture per slide, filling the slide, and the slide's text in its speaker notes.
 * Pictures keep the slides exactly as they look in the deck (charts, layout, colours); PowerPoint, Keynote and Google
 * Slides (File, Import slides) all open it. Used in the browser (the export page) and by `pnpm export`.
 */
export const buildPptx = (slides: PptxSlide[], { title }: { title: string }) => {
    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';
    pptx.title = title;
    for (const item of slides) {
        const slide = pptx.addSlide();
        slide.addImage({ data: item.image, x: 0, y: 0, w: '100%', h: '100%', altText: item.title });
        if (item.notes) slide.addNotes(item.notes);
    }
    return pptx;
};
