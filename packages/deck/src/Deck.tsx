import React, { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { CssReset, CssVariables } from '@dhis2/ui';
import chapIcon from './assets/chap-icon.svg';
import { PresentationSlug } from './context';
import { EditText } from './EditText';
import { everyStepFromUrl, exportModeFromUrl, exportQuery } from './exporting';
import { fitZoom } from './fit';
import { i18n, LANGUAGE_KEY, languageName, languages, setLanguage } from './i18n';
import { LiveRespond } from './Live';
import { Pen } from './Pen';
import { SlideFeedback } from './SlideFeedback';
import { liveCodeFromUrl, selfPacedCodeFromUrl } from './responses';
import { parseStep, slideHref, stepBack, stepForward, useSlideIndex, useSlideStep } from './router';
import type { Presentation } from './types';
import './theme.css';

const isTyping = (target: EventTarget | null) =>
    target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
};

const useIsFullscreen = () => {
    const [fullscreen, setFullscreen] = useState(false);
    useEffect(() => {
        const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
        document.addEventListener('fullscreenchange', onChange);
        return () => document.removeEventListener('fullscreenchange', onChange);
    }, []);
    return fullscreen;
};

/** How much of the session title stays in the top bar before parts shorten or Export leaves it. */
const TITLE_MIN_WIDTH = 120;

/** Sum of widths, with `gap` between them. */
const across = (widths: number[], gap: number) =>
    widths.reduce((sum, width) => sum + width, 0) + gap * Math.max(0, widths.length - 1);

/**
 * Makes room in the top bar `bar` for the Export link `item`. First the session title shortens (…), down to
 * TITLE_MIN_WIDTH; then the parts show only their numbers, except the current part (`compactParts`); only then does
 * Export leave the bar (`fits` false: absolute and hidden, so the bar looks as it would without it).
 * Every width is worked out for the full layout, whatever is shown now, so the choice does not flip back and forth.
 */
const useRoomInBar = () => {
    const bar = useRef<HTMLElement>(null);
    const item = useRef<HTMLAnchorElement>(null);
    const [fits, setFits] = useState(false);
    const [compactParts, setCompactParts] = useState(false);
    useLayoutEffect(() => {
        const header = bar.current;
        const extra = item.current;
        if (!header || !extra) return;
        const measure = () => {
            const style = getComputedStyle(header);
            const gap = parseFloat(style.columnGap) || 0;
            const room = header.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
            const items = Array.from(header.children).filter(
                (child): child is HTMLElement => child !== extra && child instanceof HTMLElement && child.offsetParent !== null,
            );
            const width = (child: HTMLElement) => {
                // The brand, with the title at most TITLE_MIN_WIDTH: a squeezed brand reports less than it draws.
                if (child.classList.contains('brand')) {
                    const inBrand = Array.from(child.children) as HTMLElement[];
                    const title = child.querySelector<HTMLElement>('.brand-session');
                    const widths = inBrand.filter(el => el.offsetParent !== null).map(el =>
                        el === title ? Math.min(el.scrollWidth + el.offsetWidth - el.clientWidth, TITLE_MIN_WIDTH) : el.offsetWidth);
                    return across(widths, parseFloat(getComputedStyle(child).columnGap) || 0);
                }
                return child.offsetWidth;
            };
            const parts = items.find(child => child.classList.contains('parts'));
            const fixed = across(items.filter(child => child !== parts).map(width), gap) + (parts ? gap : 0);
            // The parts with every name, and with only the current one; hidden names are still measured (theme.css).
            let partsFull = 0;
            let partsCompact = 0;
            if (parts) {
                const links = Array.from(parts.children) as HTMLElement[];
                const linkGap = links[0] ? parseFloat(getComputedStyle(links[0]).columnGap) || 0 : 0;
                const partsGap = parseFloat(getComputedStyle(parts).columnGap) || 0;
                const full: number[] = [];
                const short: number[] = [];
                for (const link of links) {
                    const label = link.querySelector<HTMLElement>('.part-label');
                    const labelWidth = label ? label.offsetWidth + linkGap : 0;
                    const withName = link.classList.contains('part-short') ? link.offsetWidth + labelWidth : link.offsetWidth;
                    full.push(withName);
                    short.push(link.getAttribute('aria-current') !== null ? withName : withName - labelWidth);
                }
                partsFull = across(full, partsGap);
                partsCompact = across(short, partsGap);
            }
            const withExport = fixed + gap + extra.offsetWidth + 2;
            const compact = Boolean(parts) && withExport + partsFull > room;
            setCompactParts(compact);
            setFits(withExport + (compact ? partsCompact : partsFull) <= room);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(header);
        for (const child of Array.from(header.children)) observer.observe(child);
        return () => observer.disconnect();
    });
    return { bar, item, fits, compactParts };
};

/** Shows the slides in another language; only when there is a translation. */
const LanguageSwitch = ({ codes }: { codes: string[] }) => {
    if (codes.length < 2) return null;
    const choose = (code: string) => {
        const url = new URL(window.location.href);
        if (code === 'en') url.searchParams.delete('lang');
        else url.searchParams.set('lang', code);
        try {
            window.localStorage.setItem(LANGUAGE_KEY, code);
        } catch {
            // Storage blocked: the language still changes, only the overview does not remember it.
        }
        window.location.replace(url);
    };
    return (
        <label className="language-switch" title={i18n.t('Language')}>
            <svg className="language-icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" />
            </svg>
            <select value={i18n.language} onChange={event => choose(event.target.value)} aria-label={i18n.t('Language')}>
                {codes.map(code => <option key={code} value={code}>{languageName(code)}</option>)}
            </select>
        </label>
    );
};

/** Below this width the deck is read on a phone, where scrolling is better than tiny text. */
const FIT_MIN_WIDTH = 761;
const MIN_ZOOM = 0.5;

/**
 * Shrinks a slide's content when it is taller than the space for it, so a slide never scrolls. Measured again when the
 * window or the content changes size (a step revealed, a chart drawn).
 */
const useFitToStage = (key: unknown, enabled = true) => {
    const ref = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        const content = ref.current;
        const slide = content?.parentElement;
        const stage = slide?.parentElement;
        if (!content || !slide || !stage) return;
        // A slide that scrolls is shown at full size.
        if (!enabled) {
            content.style.zoom = '1';
            return;
        }
        let frame = 0;
        const fit = () => {
            content.style.zoom = '1';
            if (window.innerWidth < FIT_MIN_WIDTH) return;
            const box = getComputedStyle(slide);
            const room = stage.clientHeight
                - parseFloat(getComputedStyle(stage).paddingTop) - parseFloat(getComputedStyle(stage).paddingBottom)
                - parseFloat(box.paddingTop) - parseFloat(box.paddingBottom);
            fitZoom(content, room, MIN_ZOOM);
        };
        const schedule = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(fit);
        };
        fit();
        const observer = new ResizeObserver(schedule);
        observer.observe(stage);
        for (const child of Array.from(content.children)) observer.observe(child);
        const mutations = new MutationObserver(schedule);
        mutations.observe(content, { childList: true, subtree: true });
        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
            mutations.disconnect();
        };
    }, [key]);
    return ref;
};

/**
 * A presentation: arrow keys or the buttons move between slides, and every slide has its own URL.
 * `actions` adds controls to the top bar, such as the data source switch.
 */
export const Deck = ({ presentation, index, step: rawStep = 0, actions, codes = ['en'] }: { presentation: Presentation; index: number; step?: number; actions?: ReactNode; codes?: string[] }) => {
    const { slides } = presentation;
    // Titles, parts and the label are marked with N_ in the slides and translated here, where they show.
    const parts = presentation.parts.map(part => i18n.t(part));
    const label = i18n.t(presentation.label);
    const titleOf = (position: number) => i18n.t(slides[position].title);
    const current = Math.min(index, slides.length - 1);
    const slide = slides[current];
    const kind = slide.kind ?? 'content';
    const steps = slide.steps ?? 0;
    const step = Math.min(rawStep, steps);
    const fullscreen = useIsFullscreen();
    const [pen, setPen] = useState(false);
    const [penClears, setPenClears] = useState(0);
    const fitRef = useFitToStage(`${current}:${step}`, !slide.scroll);
    const topbar = useRoomInBar();
    const go = (next: number, nextStep = 0) => {
        if (next >= 0 && next < slides.length) window.location.hash = slideHref(next, nextStep);
    };
    const goTo = (target: [number, number] | null) => target && go(...target);
    const forward = () => goTo(stepForward(current, step, steps, slides.length));
    const back = () => goTo(stepBack(current, step, slides[current - 1]?.steps ?? 0));

    useEffect(() => {
        document.title = `${i18n.t(slide.title)} · ${label} · Chap`;
        document.querySelector('.stage')?.scrollTo(0, 0);
    }, [slide, label]);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (isTyping(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;
            if (event.key === 'ArrowRight' || event.key === 'ArrowDown' || event.key === 'PageDown' || event.key === ' ') forward();
            else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp' || event.key === 'PageUp') back();
            else if (event.key === 'Home') go(0);
            else if (event.key === 'End') go(slides.length - 1);
            else if (event.key === 'f' || event.key === 'F') toggleFullscreen();
            else if (event.key === 'p' || event.key === 'P') setPen(on => !on);
            else if (event.key === 'e' || event.key === 'E') window.open(exportQuery({ lang: i18n.language }), '_blank', 'noopener');
            else if (pen && (event.key === 'c' || event.key === 'C')) setPenClears(count => count + 1);
            else if (pen && event.key === 'Escape') setPen(false);
            else return;
            event.preventDefault();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    });

    return (
        <div className={`deck deck-${kind}${pen ? ' deck-pen' : ''}`}>
            {pen && <Pen clearKey={current} clearCount={penClears} />}
            <header ref={topbar.bar} className="topbar">
                <a href="../" className="brand" title={i18n.t('All presentations')}>
                    <img className="chap-mark" src={chapIcon} alt="" />
                    <strong>{'Chap'}</strong>
                    <span className="brand-session">{label} · {i18n.t(presentation.title)}</span>
                </a>
                <nav className="parts" aria-label={i18n.t('Parts')}>
                    {parts.map((part, position) => {
                        const first = slides.findIndex(item => item.part === position);
                        return (
                            <a
                                key={position}
                                href={slideHref(Math.max(first, 0))}
                                className={topbar.compactParts && slide.part !== position ? 'part-short' : undefined}
                                title={topbar.compactParts && slide.part !== position ? part : undefined}
                                aria-current={slide.part === position ? 'step' : undefined}
                            >
                                <span className="part-number">{position + 1}</span>
                                <span className="part-label">{part}</span>
                            </a>
                        );
                    })}
                </nav>
                {actions}
                <LanguageSwitch codes={codes} />
                {/* Edits the English source text, so only on the English slides. */}
                {import.meta.env.DEV && i18n.language === 'en' && <EditText />}
                <button
                    type="button"
                    className="icon-button"
                    onClick={() => setPen(on => !on)}
                    aria-pressed={pen}
                    title={i18n.t('Draw on the slide (P). C clears, Esc stops. Nothing is saved.')}
                >
                    {i18n.t('Pen')}
                </button>
                {/* Only when the bar has room for it; E opens the export page in any case. */}
                <a
                    ref={topbar.item}
                    className={`icon-button export-button${topbar.fits ? '' : ' export-button-hidden'}`}
                    href={exportQuery({ lang: i18n.language })}
                    target="_blank"
                    rel="noreferrer"
                    title={i18n.t('Save the slides as PDF or PowerPoint (E)')}
                    aria-hidden={!topbar.fits || undefined}
                    tabIndex={topbar.fits ? undefined : -1}
                >
                    {i18n.t('Export')}
                </a>
                <button type="button" className="icon-button" onClick={toggleFullscreen} title={i18n.t('Full screen (F)')}>
                    {fullscreen ? i18n.t('Exit full screen') : i18n.t('Full screen')}
                </button>
            </header>
            <div className="progress" aria-hidden="true">
                <span style={{ width: `${((current + 1) / slides.length) * 100}%` }} />
            </div>
            <main className="stage">
                <section
                    key={current}
                    className={`slide slide-${kind}`}
                    aria-roledescription="slide"
                    aria-label={i18n.t('{{number}} of {{total}}: {{title}}', { number: current + 1, total: slides.length, title: titleOf(current) })}
                >
                    <div ref={fitRef} className="slide-fit">
                        <PresentationSlug.Provider value={presentation.slug}>{slide.content({ step })}</PresentationSlug.Provider>
                    </div>
                </section>
            </main>
            <footer className="controls">
                <button type="button" className="nav-button" onClick={back} disabled={current === 0 && step === 0}>
                    ← <span className="nav-label">{current > 0 ? titleOf(current - 1) : i18n.t('Back')}</span>
                </button>
                <span className="controls-middle">
                    <span className="counter">
                        {current + 1} / {slides.length}
                        {steps > 0 && (
                            <span className="steps" aria-label={i18n.t('Step {{step}} of {{steps}}', { step, steps })}>
                                {Array.from({ length: steps }, (_, i) => <i key={i} className={i < step ? 'done' : undefined} />)}
                            </span>
                        )}
                        <span className="hint"> · {i18n.t('← → to move · F full screen · P pen')}</span>
                    </span>
                    {presentation.feedback !== false && <SlideFeedback key={current} presentation={presentation.slug} title={slide.title} />}
                </span>
                <button type="button" className="nav-button nav-next" onClick={forward} disabled={current === slides.length - 1 && step === steps}>
                    <span className="nav-label">{step < steps ? i18n.t('Next point') : current < slides.length - 1 ? titleOf(current + 1) : i18n.t('The end')}</span> →
                </button>
            </footer>
        </div>
    );
};

const Routed = ({ presentation, actions, codes }: { presentation: Presentation; actions?: ReactNode; codes: string[] }) => (
    <Deck presentation={presentation} index={useSlideIndex()} step={useSlideStep()} actions={actions} codes={codes} />
);

/**
 * Mounts a presentation into `#root` with the DHIS2 CSS reset the chap-blocks UI expects.
 * `wrap` puts providers around the deck, e.g. `DataSourceProvider` for presentations that read Chap.
 * The language of `?lang=` is loaded before anything shows (i18n.ts).
 */
export const renderPresentation = (
    presentation: Presentation,
    options: { wrap?: (deck: ReactNode) => ReactNode; actions?: ReactNode } = {},
) => {
    void setLanguage().catch(error => console.error('The translation could not be loaded', error))
        .then(() => showPresentation(presentation, options));
};

const showPresentation = (
    presentation: Presentation,
    { wrap = deck => deck, actions }: { wrap?: (deck: ReactNode) => ReactNode; actions?: ReactNode },
) => {
    // In development main.tsx runs again when the slides change (config/edit-text.ts). The root is kept on its element,
    // so the same root renders again even when this module was reloaded too.
    const container = document.getElementById('root') as HTMLElement & { reactRoot?: Root };
    container.reactRoot ??= createRoot(container);
    const render = (page: ReactNode) => container.reactRoot!.render(
        <React.StrictMode>
            <CssReset />
            <CssVariables theme spacers colors elevations />
            {page}
        </React.StrictMode>,
    );
    // `?export`: the export page, `?export=frame` the pages it saves (exporting.ts). Loaded only when asked for.
    const exportMode = exportModeFromUrl();
    if (exportMode) {
        void import('./Export').then(({ ExportFrame, ExportShell }) =>
            render(exportMode === 'frame' ? wrap(<ExportFrame presentation={presentation} everyStep={everyStepFromUrl()} />) : <ExportShell presentation={presentation} />));
        return;
    }
    // A participant who scanned a live QR code gets the phone page with the questions, not the slides; with
    // `&view=deck` they get the slides and answer on the question slides.
    const liveCode = selfPacedCodeFromUrl() ? null : liveCodeFromUrl();
    render(liveCode ? <LiveRespond presentation={presentation} code={liveCode} /> : wrap(<Routed presentation={presentation} actions={actions} codes={languages()} />));
};
