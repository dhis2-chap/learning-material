import React, { useEffect, useState, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { CssReset, CssVariables } from '@dhis2/ui';
import chapIcon from './assets/chap-icon.svg';
import { PresentationSlug } from './context';
import { EditText } from './EditText';
import { slideHref, useSlideIndex } from './router';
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
export const Deck = ({ presentation, index, actions }: { presentation: Presentation; index: number; actions?: ReactNode }) => {
    const { slides, parts } = presentation;
    const current = Math.min(index, slides.length - 1);
    const slide = slides[current];
    const kind = slide.kind ?? 'content';
    const fullscreen = useIsFullscreen();
    const [showNotes, setShowNotes] = useState(false);
    const go = (next: number) => {
        if (next >= 0 && next < slides.length) window.location.hash = slideHref(next);
    };

    useEffect(() => {
        document.title = `${slide.title} · ${presentation.label} · Chap`;
        document.querySelector('.stage')?.scrollTo(0, 0);
    }, [slide, presentation.label]);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (isTyping(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;
            if (event.key === 'ArrowRight' || event.key === 'PageDown') go(current + 1);
            else if (event.key === 'ArrowLeft' || event.key === 'PageUp') go(current - 1);
            else if (event.key === 'Home') go(0);
            else if (event.key === 'End') go(slides.length - 1);
            else if (event.key === 'f' || event.key === 'F') toggleFullscreen();
            else if (event.key === 'n' || event.key === 'N') setShowNotes(value => !value);
            else return;
            event.preventDefault();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    });

    return (
        <div className={`deck deck-${kind}`}>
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
                    <PresentationSlug.Provider value={presentation.slug}>{slide.content()}</PresentationSlug.Provider>
                </section>
                {showNotes && slide.notes && <aside className="speaker-notes" aria-label="Speaker notes">{slide.notes}</aside>}
            </main>
            <footer className="controls">
                <button type="button" className="nav-button" onClick={() => go(current - 1)} disabled={current === 0}>
                    ← <span className="nav-label">{current > 0 ? slides[current - 1].title : 'Back'}</span>
                </button>
                <span className="counter">
                    {current + 1} / {slides.length}
                    <span className="hint"> · ← → to move · F full screen · N notes</span>
                </span>
                <button type="button" className="nav-button nav-next" onClick={() => go(current + 1)} disabled={current === slides.length - 1}>
                    <span className="nav-label">{current < slides.length - 1 ? slides[current + 1].title : 'The end'}</span> →
                </button>
            </footer>
        </div>
    );
};

const Routed = ({ presentation, actions }: { presentation: Presentation; actions?: ReactNode }) => (
    <Deck presentation={presentation} index={useSlideIndex()} actions={actions} />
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
    container.reactRoot.render(
        <React.StrictMode>
            <CssReset />
            <CssVariables theme spacers colors elevations />
            {wrap(<Routed presentation={presentation} actions={actions} />)}
        </React.StrictMode>,
    );
};
