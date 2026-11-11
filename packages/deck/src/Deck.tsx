import React, { useEffect, useState, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { CssReset, CssVariables } from '@dhis2/ui';
import chapIcon from './assets/chap-icon.svg';
import { PresentationSlug } from './context';
import { EditText } from './EditText';
import { LiveRespond } from './Live';
import { Pen } from './Pen';
import { liveCodeFromUrl } from './responses';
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
                <a href="../" className="brand" title="All presentations">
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
                {import.meta.env.DEV && <EditText />}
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
                    <PresentationSlug.Provider value={presentation.slug}>{slide.content({ step })}</PresentationSlug.Provider>
                </section>
            </main>
            <footer className="controls">
                <button type="button" className="nav-button" onClick={back} disabled={current === 0 && step === 0}>
                    ← <span className="nav-label">{current > 0 ? slides[current - 1].title : 'Back'}</span>
                </button>
                <span className="counter">
                    {current + 1} / {slides.length}
                    {steps > 0 && (
                        <span className="steps" aria-label={`Step ${step} of ${steps}`}>
                            {Array.from({ length: steps }, (_, i) => <i key={i} className={i < step ? 'done' : undefined} />)}
                        </span>
                    )}
                    <span className="hint"> · ← → to move · F full screen · P pen</span>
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
    // A participant who scanned a live QR code gets the phone page with the questions, not the slides.
    const liveCode = liveCodeFromUrl();
    const page = liveCode ? <LiveRespond presentation={presentation} code={liveCode} /> : wrap(<Routed presentation={presentation} actions={actions} />);
    container.reactRoot.render(
        <React.StrictMode>
            <CssReset />
            <CssVariables theme spacers colors elevations />
            {page}
        </React.StrictMode>,
    );
};
