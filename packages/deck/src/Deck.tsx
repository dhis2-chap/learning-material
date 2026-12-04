import React, { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { CssReset, CssVariables } from '@dhis2/ui';
import chapIcon from './assets/chap-icon.svg';
import { PresentationSlug } from './context';
import { EditText } from './EditText';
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

/** The language of this build and the others it is built in; tests and other bundlers have neither. */
const siteLang = typeof __SITE_LANG__ === 'string' ? __SITE_LANG__ : null;
const siteLangs = typeof __SITE_LANGS__ === 'object' && __SITE_LANGS__ ? __SITE_LANGS__ : [];
/** A translated deck is one folder below the English one: `<slug>/fr/`. */
const HOME = siteLang ? '../../' : '../';

/** Links to the same slide in the other languages of the deck. Each language is written in its own language. */
const Languages = () => {
    const others = ['en', ...siteLangs].filter(lang => lang !== (siteLang ?? 'en'));
    if (!siteLangs.length) return null;
    return (
        <>
            {others.map(lang => (
                <a key={lang} className="icon-button" lang={lang} href={`${siteLang ? '../' : './'}${lang === 'en' ? '' : `${lang}/`}${window.location.hash}`}>
                    {new Intl.DisplayNames([lang], { type: 'language' }).of(lang)}
                </a>
            ))}
        </>
    );
};

/** Below this width the deck is read on a phone, where scrolling is better than tiny text. */
const FIT_MIN_WIDTH = 761;
const FIT_MARGIN = 4;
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
            // A narrower zoom gives the content more width, which can change its height (a picture that scales
            // with the width), so measure again a few times. The margin keeps rounding from adding a scroll bar.
            let zoom = 1;
            for (let attempt = 0; attempt < 4; attempt += 1) {
                const needed = content.scrollHeight * zoom;
                if (needed <= room - FIT_MARGIN) break;
                zoom = Math.max(MIN_ZOOM, zoom * (room - FIT_MARGIN) / needed);
                content.style.zoom = String(zoom);
                if (zoom === MIN_ZOOM) break;
            }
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
export const Deck = ({ presentation, index, step: rawStep = 0, actions }: { presentation: Presentation; index: number; step?: number; actions?: ReactNode }) => {
    const { slides, parts } = presentation;
    const current = Math.min(index, slides.length - 1);
    const slide = slides[current];
    const kind = slide.kind ?? 'content';
    const steps = slide.steps ?? 0;
    const step = Math.min(rawStep, steps);
    const fullscreen = useIsFullscreen();
    const [pen, setPen] = useState(false);
    const [penClears, setPenClears] = useState(0);
    const fitRef = useFitToStage(`${current}:${step}`, !slide.scroll);
    const go = (next: number, nextStep = 0) => {
        if (next >= 0 && next < slides.length) window.location.hash = slideHref(next, nextStep);
    };
    const goTo = (target: [number, number] | null) => target && go(...target);
    const forward = () => goTo(stepForward(current, step, steps, slides.length));
    const back = () => goTo(stepBack(current, step, slides[current - 1]?.steps ?? 0));

    useEffect(() => {
        document.title = `${slide.title} · ${presentation.label} · Chap`;
        document.querySelector('.stage')?.scrollTo(0, 0);
    }, [slide, presentation.label]);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (isTyping(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;
            if (event.key === 'ArrowRight' || event.key === 'ArrowDown' || event.key === 'PageDown' || event.key === ' ') forward();
            else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp' || event.key === 'PageUp') back();
            else if (event.key === 'Home') go(0);
            else if (event.key === 'End') go(slides.length - 1);
            else if (event.key === 'f' || event.key === 'F') toggleFullscreen();
            else if (event.key === 'p' || event.key === 'P') setPen(on => !on);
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
            <header className="topbar">
                <a href={HOME} className="brand" title="All presentations">
                    <img className="chap-mark" src={chapIcon} alt="" />
                    <strong>Chap</strong>
                    <span className="brand-session">{presentation.label} · {presentation.title}</span>
                </a>
                <nav className="parts" aria-label="Parts">
                    {parts.map((part, position) => {
                        const first = slides.findIndex(item => item.part === position);
                        return (
                            <a key={part} href={slideHref(Math.max(first, 0))} aria-current={slide.part === position ? 'step' : undefined}>
                                <span className="part-number">{position + 1}</span>
                                {part}
                            </a>
                        );
                    })}
                </nav>
                {actions}
                <Languages />
                {import.meta.env.DEV && !siteLang && <EditText />}
                <button
                    type="button"
                    className="icon-button"
                    onClick={() => setPen(on => !on)}
                    aria-pressed={pen}
                    title="Draw on the slide (P). C clears, Esc stops. Nothing is saved."
                >
                    Pen
                </button>
                <button type="button" className="icon-button" onClick={toggleFullscreen} title="Full screen (F)">
                    {fullscreen ? 'Exit full screen' : 'Full screen'}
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
                    aria-label={`${current + 1} of ${slides.length}: ${slide.title}`}
                >
                    <div ref={fitRef} className="slide-fit">
                        <PresentationSlug.Provider value={presentation.slug}>{slide.content({ step })}</PresentationSlug.Provider>
                    </div>
                </section>
            </main>
            <footer className="controls">
                <button type="button" className="nav-button" onClick={back} disabled={current === 0 && step === 0}>
                    ← <span className="nav-label">{current > 0 ? slides[current - 1].title : 'Back'}</span>
                </button>
                <span className="controls-middle">
                    <span className="counter">
                        {current + 1} / {slides.length}
                        {steps > 0 && (
                            <span className="steps" aria-label={`Step ${step} of ${steps}`}>
                                {Array.from({ length: steps }, (_, i) => <i key={i} className={i < step ? 'done' : undefined} />)}
                            </span>
                        )}
                        <span className="hint"> · ← → to move · F full screen · P pen</span>
                    </span>
                    {presentation.feedback !== false && <SlideFeedback key={current} presentation={presentation.slug} title={slide.title} />}
                </span>
                <button type="button" className="nav-button nav-next" onClick={forward} disabled={current === slides.length - 1 && step === steps}>
                    <span className="nav-label">{step < steps ? 'Next point' : current < slides.length - 1 ? slides[current + 1].title : 'The end'}</span> →
                </button>
            </footer>
        </div>
    );
};

const Routed = ({ presentation, actions }: { presentation: Presentation; actions?: ReactNode }) => (
    <Deck presentation={presentation} index={useSlideIndex()} step={useSlideStep()} actions={actions} />
);

/**
 * Mounts a presentation into `#root` with the DHIS2 CSS reset the chap-blocks UI expects.
 * `wrap` puts providers around the deck, e.g. `DataSourceProvider` for presentations that read Chap.
 */
export const renderPresentation = (
    presentation: Presentation,
    { wrap = deck => deck, actions }: { wrap?: (deck: ReactNode) => ReactNode; actions?: ReactNode } = {},
) => {
    // In development main.tsx runs again when the slides change (config/edit-text.ts). The root is kept on its element,
    // so the same root renders again even when this module was reloaded too.
    const container = document.getElementById('root') as HTMLElement & { reactRoot?: Root };
    container.reactRoot ??= createRoot(container);
    // A participant who scanned a live QR code gets the phone page with the questions, not the slides; with
    // `&view=deck` they get the slides and answer on the question slides.
    const liveCode = selfPacedCodeFromUrl() ? null : liveCodeFromUrl();
    const page = liveCode ?<LiveRespond presentation={presentation} code={liveCode} /> : wrap(<Routed presentation={presentation} actions={actions} />);
    container.reactRoot.render(
        <React.StrictMode>
            <CssReset />
            <CssVariables theme spacers colors elevations />
            {page}
        </React.StrictMode>,
    );
};
