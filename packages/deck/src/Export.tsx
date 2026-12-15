import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Exporting, PresentationSlug } from './context';
import {
    EXPORT_HEIGHT,
    EXPORT_WIDTH,
    exportFileName,
    exportPages,
    exportQuery,
    answersFromUrl,
    freezeMediaQueries,
    pageBreaks,
    pageNotes,
    type ExportPage,
    type ExportSummary,
} from './exporting';
import { exportTasksDone } from './exportTasks';
import { fitZoom } from './fit';
import { i18n, languageQuery } from './i18n';
import { rich } from './rich';
import type { Presentation } from './types';
import './export.css';

/** As in the deck: a slide is shrunk to fit its page down to half its size, and no further. */
const MIN_ZOOM = 0.5;
/**
 * A slide that would need more shrinking than that continues on the next pages, at this size; a slide that scrolls in
 * the deck (a long list to read through) at full size, as the deck shows it.
 */
const CONTINUED_ZOOM = 0.8;
/** How long the pages must stay unchanged before they count as drawn: charts animate in, data arrives. */
const QUIET_FOR = 800;
const WAIT_AT_MOST = 20_000;
/** However long anything takes (a picture that never loads, a server that never answers), the pages are saved then. */
const READY_AT_THE_LATEST = 45_000;
/** Enough to fit content whose height changes with its width (a chart that keeps its shape). */
const FIT_ATTEMPTS = 16;

/** Requests still under way, such as a dataset from Chap that the data switch loads: the pages wait for them. */
let requests = 0;
let tracking = false;
const trackRequests = () => {
    if (tracking) return;
    tracking = true;
    const fetch = window.fetch.bind(window);
    window.fetch = (...args: Parameters<typeof window.fetch>) => {
        requests += 1;
        return fetch(...args).finally(() => {
            requests -= 1;
        });
    };
};
const requestsDone = async () => {
    while (requests > 0) await new Promise(resolve => window.setTimeout(resolve, 100));
};
const sleep = (ms: number) => new Promise<void>(resolve => window.setTimeout(resolve, ms));

/** A new, empty presentation in Google Slides, to import the PowerPoint file into. */
const GOOGLE_SLIDES_NEW = 'https://docs.google.com/presentation/create';

/** Safari: html-to-image's first picture of a page can miss the images in it, so it is taken twice there. */
const isSafari = () => /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);

/** What the frame puts on its window for the export page and `pnpm export`. */
export interface ExportWindow {
    chapExport?: { ready: Promise<ExportSummary>; downloadPptx: () => Promise<void> };
}

const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));

/** Print as shown: media queries keep what they match in this 1280 × 720 frame (see `freezeMediaQueries`). */
const freeze = () => freezeMediaQueries(document.styleSheets, media => window.matchMedia(media).matches);

/** Resolves once nothing in `root` has changed for `quiet` ms, or after `limit` ms in any case. */
const settled = (root: HTMLElement, quiet: number, limit: number) =>
    new Promise<void>(resolve => {
        let timer = window.setTimeout(finish, quiet);
        const giveUp = window.setTimeout(finish, limit);
        const observer = new MutationObserver(() => {
            window.clearTimeout(timer);
            timer = window.setTimeout(finish, quiet);
        });
        observer.observe(root, { subtree: true, childList: true, attributes: true, characterData: true });
        function finish() {
            observer.disconnect();
            window.clearTimeout(timer);
            window.clearTimeout(giveUp);
            resolve();
        }
    });

const imagesLoaded = (root: HTMLElement) =>
    Promise.all(Array.from(root.querySelectorAll('img')).map(image => image.decode().catch(() => undefined)));

/** The height a page has for its content: inside its padding. */
const roomOf = (page: HTMLElement) => {
    const box = getComputedStyle(page);
    return page.clientHeight - parseFloat(box.paddingTop) - parseFloat(box.paddingBottom);
};

/**
 * Fits a page's content to the page, as the deck fits a slide to the window. A page that does not fit at `MIN_ZOOM` is
 * marked `data-overflow`: the frame then cuts it into several pages (`measureContinued`). Off for those pages.
 */
const useFitToPage = (enabled: boolean) => {
    const ref = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        const content = ref.current;
        const page = content?.closest<HTMLElement>('.export-page');
        if (!content || !page) return;
        // A page cut into several is not fitted, and is not cut off.
        if (!enabled) {
            delete page.dataset.overflow;
            return;
        }
        let frame = 0;
        const fit = () => {
            const { overflow } = fitZoom(content, roomOf(page), MIN_ZOOM, FIT_ATTEMPTS);
            if (overflow) page.dataset.overflow = 'true';
            else delete page.dataset.overflow;
        };
        const schedule = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(fit);
        };
        fit();
        const observer = new ResizeObserver(schedule);
        for (const child of Array.from(content.children)) observer.observe(child);
        const mutations = new MutationObserver(schedule);
        mutations.observe(content, { childList: true, subtree: true });
        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
            mutations.disconnect();
        };
    }, [enabled]);
    return ref;
};

/** One page of a slide that runs over several: the part of its content from `start` to `end`, at `zoom`. */
interface Slice {
    zoom: number;
    start: number;
    end: number;
    part: number;
}

const pageKey = (page: ExportPage) => `${page.index}:${page.step}`;

const Page = ({ page, slice, number, count, label }: { page: ExportPage; slice?: Slice; number: number; count: number; label: string }) => {
    const ref = useFitToPage(!slice);
    const kind = page.slide.kind ?? 'content';
    const slideTitle = i18n.t(page.slide.title);
    const title = slice && slice.part > 0 ? i18n.t('{{title}} (continued)', { title: slideTitle }) : slideTitle;
    // Keys keep React from reusing the fitted element (with the zoom the fit left on it) as the slice's frame.
    const content = <div key="content" ref={ref} className="slide-fit" style={slice && { zoom: slice.zoom }}>{page.slide.content({ step: page.step })}</div>;
    return (
        // The deck styles title and section slides through `.deck-<kind> .slide`.
        <div className={`export-sheet deck-${kind}`}>
            <section
                className={`slide slide-${kind} export-page`}
                data-key={pageKey(page)}
                data-title={title}
                data-part={slice?.part ?? 0}
                data-continued-zoom={page.slide.scroll ? 1 : CONTINUED_ZOOM}
                aria-label={i18n.t('{{number}} of {{total}}: {{title}}', { number, total: count, title })}
            >
                {slice ? (
                    // Only this page's part shows: the content moved up by its start, cut off at its end.
                    <div key="slice" className="export-slice" style={{ height: slice.end - slice.start }}>
                        <div style={{ transform: `translateY(${-slice.start}px)` }}>{content}</div>
                    </div>
                ) : content}
                <p className="export-page-number" aria-hidden="true">{label} · {number} / {count}</p>
            </section>
        </div>
    );
};

/** What must not be cut between two pages: a line of text, a picture, a control, a box with a border or background. */
const unbreakable = (element: Element) => {
    const tag = element.tagName.toLowerCase();
    if (tag !== 'svg' && element.closest('svg')) return false;
    if (['svg', 'img', 'video', 'canvas', 'button', 'input', 'textarea', 'select', 'tr', 'figure'].includes(tag)) return true;
    if (Array.from(element.childNodes).some(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())) return true;
    const style = getComputedStyle(element);
    return (style.borderTopStyle !== 'none' && parseFloat(style.borderTopWidth) > 0) || !['rgba(0, 0, 0, 0)', 'transparent'].includes(style.backgroundColor);
};

/** For every page marked as too long (`data-overflow`): where to cut it into pages, at the size it continues at. */
const measureContinued = (root: HTMLElement) => {
    const found: Record<string, Slice[]> = {};
    for (const page of Array.from(root.querySelectorAll<HTMLElement>('.export-page[data-overflow]'))) {
        const content = page.querySelector<HTMLElement>('.slide-fit');
        const key = page.dataset.key;
        if (!content || !key) continue;
        const zoom = Number(page.dataset.continuedZoom);
        const before = content.style.zoom;
        content.style.zoom = String(zoom);
        const box = content.getBoundingClientRect();
        const blocks = Array.from(content.querySelectorAll('*')).filter(unbreakable).map(element => {
            const rect = element.getBoundingClientRect();
            return [rect.top - box.top, rect.bottom - box.top] as [number, number];
        }).filter(([top, bottom]) => bottom > top);
        found[key] = pageBreaks(content.scrollHeight * zoom, roomOf(page), blocks).map(([start, end], part) => ({ zoom, start, end, part }));
        content.style.zoom = before;
    }
    return found;
};

const summarize = (root: HTMLElement, presentation: Presentation): ExportSummary => ({
    title: `${i18n.t(presentation.label)} · ${i18n.t(presentation.title)}`,
    pages: Array.from(root.querySelectorAll<HTMLElement>('.export-page')).map(page => {
        const title = page.dataset.title ?? '';
        const continued = page.dataset.part !== '0';
        // The slide's text goes with its first page.
        const notes = continued ? title : pageNotes(title, page.querySelector<HTMLElement>('.slide-fit')?.innerText ?? '');
        return { title, notes, continued, overflow: page.dataset.overflow === 'true' };
    }),
});

/** Properties of SVG drawings that slides often set from a style sheet (`.line { stroke: … }`). */
const SVG_STYLES = [
    'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-dashoffset',
    'stroke-linecap', 'stroke-linejoin', 'opacity', 'visibility', 'display', 'color', 'paint-order', 'vector-effect',
    'font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'text-anchor', 'dominant-baseline',
] as const;

/**
 * Writes the style-sheet styles of SVG drawings onto the drawings themselves. The pictures for PowerPoint are made by
 * copying the page into an image (html-to-image), and that copy keeps the styles of HTML but not those of SVG: lines
 * would vanish and shapes turn black. The values are the ones in use, so the page does not change.
 */
const inlineSvgStyles = (root: HTMLElement) => {
    for (const element of Array.from(root.querySelectorAll<SVGElement>('svg, svg *'))) {
        const computed = getComputedStyle(element);
        for (const property of SVG_STYLES) {
            if (!element.style.getPropertyValue(property)) element.style.setProperty(property, computed.getPropertyValue(property));
        }
    }
};

/** A picture of every page, for the PowerPoint file: done in the browser, with what the browser has drawn. */
const downloadPptx = async (root: HTMLElement, presentation: Presentation, everyStep: boolean) => {
    const answers = answersFromUrl();
    const [{ toJpeg }, { buildPptx }] = await Promise.all([import('html-to-image'), import('./pptx')]);
    const { title, pages } = summarize(root, presentation);
    const elements = Array.from(root.querySelectorAll<HTMLElement>('.export-page'));
    inlineSvgStyles(root);
    const slides = [];
    // The deck uses the system's fonts, so there are none to embed. The page itself has a box shadow on screen.
    const options = { width: EXPORT_WIDTH, height: EXPORT_HEIGHT, pixelRatio: 2, quality: 0.92, skipFonts: true, style: { boxShadow: 'none', margin: '0' } };
    for (const [index, element] of elements.entries()) {
        if (isSafari()) await toJpeg(element, options);
        const image = await toJpeg(element, options);
        slides.push({ image, title: pages[index].title, notes: pages[index].notes });
    }
    await buildPptx(slides, { title }).writeFile({ fileName: exportFileName(presentation.slug, 'pptx', everyStep, i18n.language, answers) });
};

/**
 * The slides alone, every one on its own page at 1280 × 720 (`?export=frame`): what is printed to PDF and pictured for
 * PowerPoint. Once every page is drawn it sets `data-export-ready` on `<html>` and resolves `window.chapExport.ready`.
 */
export const ExportFrame = ({ presentation, everyStep }: { presentation: Presentation; everyStep: boolean }) => {
    const [continued, setContinued] = useState<Record<string, Slice[]>>({});
    const pages = exportPages(presentation, everyStep).flatMap(page =>
        (continued[pageKey(page)] ?? [undefined]).map(slice => ({ page, slice })));
    const rootRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        // Before the slides' own effects run: the data switch, for one, starts loading in an effect.
        trackRequests();
        document.documentElement.classList.add('exporting');
        // The browser offers the title as the PDF's file name.
        document.title = exportFileName(presentation.slug, 'pdf', everyStep, i18n.language, answersFromUrl()).replace(/\.pdf$/, '');
    }, [presentation.slug, everyStep]);

    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;
        const target = window as Window & ExportWindow;
        let stopped = false;
        const drawn = async () => {
            await document.fonts.ready;
            await exportTasksDone();
            await imagesLoaded(root);
            await requestsDone();
            await settled(root, QUIET_FOR, WAIT_AT_MOST);
        };
        const ready = (async () => {
            const deadline = sleep(READY_AT_THE_LATEST);
            await Promise.race([drawn(), deadline]);
            // Slides too long for one page continue on the next: cut them once everything is drawn, then wait again.
            const found = measureContinued(root);
            if (Object.keys(found).length) {
                setContinued(found);
                await nextFrame();
                await Promise.race([drawn(), sleep(WAIT_AT_MOST)]);
            }
            freeze();
            // The pages refit after the last change; let that happen before anything is saved.
            await nextFrame();
            await nextFrame();
            return summarize(root, presentation);
        })();
        window.addEventListener('beforeprint', freeze);
        // Cmd/Ctrl+P with the preview in focus prints these pages, once they are drawn.
        const onKey = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'p') {
                event.preventDefault();
                void ready.then(() => window.print());
            }
        };
        window.addEventListener('keydown', onKey);
        target.chapExport = { ready, downloadPptx: () => downloadPptx(root, presentation, everyStep) };
        void ready.then(summary => {
            if (stopped) return;
            document.documentElement.dataset.exportReady = 'true';
            window.parent.postMessage({ type: 'chap-export-ready', summary }, window.location.origin);
        });
        return () => {
            stopped = true;
            window.removeEventListener('beforeprint', freeze);
            window.removeEventListener('keydown', onKey);
        };
    }, [presentation, everyStep]);

    return (
        <Exporting.Provider value>
            <PresentationSlug.Provider value={presentation.slug}>
                <div ref={rootRef} className="export-deck">
                    {pages.map(({ page, slice }, number) => (
                        <Page key={`${pageKey(page)}:${slice?.part ?? 0}`} page={page} slice={slice} number={number + 1} count={pages.length} label={i18n.t(presentation.label)} />
                    ))}
                </div>
            </PresentationSlug.Provider>
        </Exporting.Provider>
    );
};

/** The frame shown smaller when the window is narrower than a page; the frame itself stays 1280 wide, as printed. */
const useFrameScale = () => {
    const [scale, setScale] = useState(1);
    useEffect(() => {
        const update = () => setScale(Math.min(1, (window.innerWidth - 32) / EXPORT_WIDTH));
        update();
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, []);
    return scale;
};

/** A button on the export page that shows a spinner while what it waits for is under way. */
const ExportButton = ({ primary = false, working, disabled, onClick, children }: { primary?: boolean; working: boolean; disabled: boolean; onClick: () => void; children: ReactNode }) => (
    <button type="button" className={`button${primary ? ' button-primary' : ''} export-button`} onClick={onClick} disabled={disabled} aria-busy={working}>
        {working && <span className="export-spinner" aria-hidden="true" />}
        {children}
    </button>
);

/**
 * The export page (`?export`): save as PDF or download PowerPoint, with a preview of the pages. The pages are drawn in
 * a frame exactly one page in size, so the slides are laid out as on the printed page whatever the size of the window.
 */
export const ExportShell = ({ presentation }: { presentation: Presentation }) => {
    const [everyStep, setEveryStep] = useState(false);
    const [answers, setAnswers] = useState(false);
    /** Whether the slides have a quiz question, found once they are drawn: only then is there an answer to show. */
    const [hasQuiz, setHasQuiz] = useState(false);
    const [summary, setSummary] = useState<ExportSummary | null>(null);
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);
    /** The file just downloaded, to say how to open it. */
    const [downloaded, setDownloaded] = useState<string | null>(null);
    const frameRef = useRef<HTMLIFrameElement>(null);
    const scale = useFrameScale();
    const frameWindow = () => frameRef.current?.contentWindow as (Window & ExportWindow) | null | undefined;

    useEffect(() => {
        document.title = i18n.t('Export · {{label}} · Chap', { label: i18n.t(presentation.label) });
    }, [presentation.label]);

    useEffect(() => {
        const onMessage = (event: MessageEvent) => {
            if (event.origin !== window.location.origin || event.source !== frameWindow()) return;
            if (event.data?.type !== 'chap-export-ready') return;
            setSummary(event.data.summary as ExportSummary);
            if (frameWindow()?.document.querySelector('.quiz')) setHasQuiz(true);
        };
        window.addEventListener('message', onMessage);
        return () => window.removeEventListener('message', onMessage);
    }, []);

    const print = () => {
        if (summary) frameWindow()?.print();
    };

    // Cmd/Ctrl+P on this page prints the slides, not the buttons and a cut-off preview.
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'p') {
                event.preventDefault();
                print();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    });

    // One file for PowerPoint, Keynote and Google Slides. For Google Slides the reader opens Slides from a link once the
    // file is made: a tab opened at the click would put this page in the background, where the browser slows the
    // drawing of the pictures to a halt.
    const pptx = async () => {
        const target = frameWindow()?.chapExport;
        if (!target) return;
        setBusy(true);
        setFailed(false);
        setDownloaded(null);
        try {
            await target.ready;
            await target.downloadPptx();
            setDownloaded(exportFileName(presentation.slug, 'pptx', everyStep, i18n.language, answers));
        } catch (error) {
            console.error(error);
            setFailed(true);
        } finally {
            setBusy(false);
        }
    };

    const overflowing = summary?.pages.filter(page => page.overflow) ?? [];
    return (
        <div className="export-shell">
            <header className="export-bar">
                <a href={`./${languageQuery('?')}`} className="export-back">{i18n.t('← Back to the slides')}</a>
                <div className="export-heading">
                    <h1>{i18n.t('Export {{label}} · {{title}}', { label: i18n.t(presentation.label), title: i18n.t(presentation.title) })}</h1>
                    <p role="status">
                        {summary ? i18n.t('{{pages}} pages, 16:9; scroll the preview to see them.', { pages: summary.pages.length }) : i18n.t('Drawing the pages…')}{' '}
                        {i18n.t('For a PDF, choose Save as PDF as the destination in the print window. The presentation, for PowerPoint, Keynote or Google Slides, keeps each slide as a picture, with its text in the speaker notes.')}
                    </p>
                </div>
                <label className="export-option">
                    <input
                        type="checkbox"
                        disabled={busy}
                        checked={everyStep}
                        onChange={event => {
                            setSummary(null);
                            setDownloaded(null);
                            setEveryStep(event.target.checked);
                        }}
                    />
                    {i18n.t('A page for every step')}
                </label>
                {hasQuiz && (
                    <label className="export-option">
                        <input
                            type="checkbox"
                            disabled={busy}
                            checked={answers}
                            onChange={event => {
                                setSummary(null);
                                setDownloaded(null);
                                setAnswers(event.target.checked);
                            }}
                        />
                        {i18n.t('Show the answers')}
                    </label>
                )}
                <ExportButton primary onClick={print} disabled={!summary} working={!summary}>
                    {summary ? i18n.t('Save as PDF') : i18n.t('Drawing the pages…')}
                </ExportButton>
                <ExportButton onClick={() => void pptx()} disabled={!summary || busy} working={!summary || busy}>
                    {busy ? i18n.t('Making the presentation…') : i18n.t('Download presentation')}
                </ExportButton>
            </header>
            {downloaded && (
                <p className="export-note" role="status">
                    {rich(
                        i18n.t('{{file}} is downloaded. Open it in PowerPoint or Keynote. For Google Slides, <link>open a new presentation</link>, then choose File, Import slides, Upload, pick the file and import all slides.', {
                            file: downloaded,
                        }),
                        { link: <a href={GOOGLE_SLIDES_NEW} target="_blank" rel="noopener noreferrer" /> },
                    )}
                </p>
            )}
            {failed && <p className="export-warning" role="alert">{i18n.t('The PowerPoint file could not be made in this browser. Try Chrome or Edge, or save as PDF.')}</p>}
            {overflowing.length > 0 && (
                <p className="export-warning">
                    {i18n.t('Cut off at the bottom: {{titles}}.', { titles: overflowing.map(page => `"${page.title}"`).join(', ') })}
                </p>
            )}
            <div className="export-preview" style={{ width: EXPORT_WIDTH * scale, height: EXPORT_HEIGHT * scale }}>
                <iframe
                    ref={frameRef}
                    key={`${everyStep}-${answers}`}
                    title={i18n.t('The pages to export')}
                    src={exportQuery({ frame: true, everyStep, answers, lang: i18n.language })}
                    width={EXPORT_WIDTH}
                    height={EXPORT_HEIGHT}
                    style={{ transform: `scale(${scale})` }}
                />
            </div>
        </div>
    );
};
