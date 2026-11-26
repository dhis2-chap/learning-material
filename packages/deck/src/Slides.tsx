import type { ReactNode } from 'react';

/** The common slide building blocks. Prefer these over one-off markup so every presentation looks the same. */

export const TitleSlide = ({ eyebrow, title, lede, parts }: { eyebrow: string; title: string; lede?: string; parts?: string[] }) => (
    <div className="title-slide">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {lede && <p className="title-lede">{lede}</p>}
        {parts && (
            <ol className="title-parts">
                {parts.map((part, index) => (
                    <li key={part}><span>{index + 1}</span>{part}</li>
                ))}
            </ol>
        )}
    </div>
);

export const SectionSlide = ({ part, of, title, question }: { part: number; of: number; title: string; question?: string }) => (
    <div className="section-slide">
        <p className="section-number">Part {part + 1} of {of}</p>
        <h1>{title}</h1>
        {question && <p className="section-question">{question}</p>}
    </div>
);

export const Heading = ({ kicker, title, lede }: { kicker?: string; title: ReactNode; lede?: string }) => (
    <header className="slide-heading">
        {kicker && <p className="eyebrow">{kicker}</p>}
        <h2>{title}</h2>
        {lede && <p className="lede">{lede}</p>}
    </header>
);

export const Note = ({ children }: { children: ReactNode }) => <p className="note">{children}</p>;

/** Numbered goals. Pass the deck's `step` (and give the slide `steps: items.length - 1`) to reveal them one by one. */
export const Goals = ({ items, step }: { items: ReactNode[]; step?: number }) => (
    <div className="goals">
        {items.map((item, index) => {
            const hidden = step !== undefined && index > step;
            return (
                <div className={hidden ? 'goal reveal-hidden' : 'goal'} key={index} aria-hidden={hidden || undefined}>
                    <span className="goal-icon">{index + 1}</span><p>{item}</p>
                </div>
            );
        })}
    </div>
);

export const Cards = ({ children, columns = 3 }: { children: ReactNode; columns?: 2 | 3 }) => (
    <div className={columns === 2 ? 'cards cards-2' : 'cards'}>{children}</div>
);

export const Card = ({ title, children }: { title: ReactNode; children: ReactNode }) => (
    <div className="card"><h3>{title}</h3>{children}</div>
);

/**
 * A short screen recording, e.g. from the Modeling app: `import clip from './videos/signal-review.mp4'`, then
 * `<Video src={clip} caption="…" />`. It plays muted and loops, so it runs while the presenter talks. Without `src`
 * it shows where the recording goes, so a deck can be drafted before the clips are made.
 */
export const Video = ({ src, caption }: { src?: string; caption: string }) => (
    <figure className="video">
        {src ? (
            <video src={src} autoPlay muted loop playsInline controls aria-label={caption} />
        ) : (
            <div className="video-missing" role="img" aria-label={`Recording to come: ${caption}`}>
                <span className="video-missing-icon" aria-hidden="true">▶</span>
                <span>Recording to come</span>
            </div>
        )}
        <figcaption>{caption}</figcaption>
    </figure>
);

/**
 * A recording on the left and what to notice on the right, one point at a time: the layout of a slide that shows a
 * feature with a screen recording. The slide needs `steps: points.length - 1`.
 */
export const Feature = ({ caption, src, points, step }: { caption: string; src?: string; points: ReactNode[]; step: number }) => (
    <div className="split split-wide">
        <Video src={src} caption={caption} />
        <div className="split-main">
            <Points items={points} step={step} />
        </div>
    </div>
);

export const Callout = ({ children }: { children: ReactNode }) => <div className="callout">{children}</div>;

export const Takeaways = ({ items }: { items: ReactNode[] }) => (
    <ol className="takeaways">{items.map((item, index) => <li key={index}>{item}</li>)}</ol>
);

export const Discussion = ({ items }: { items: ReactNode[] }) => (
    <ul className="discussion">{items.map((item, index) => <li key={index}>{item}</li>)}</ul>
);

/**
 * Children shown one at a time: the first `step + 1` are visible, the rest keep their space but stay hidden, so the
 * layout does not jump. Give the slide `steps: children.length - 1` and pass the deck's `step` through.
 */
export const Reveal = ({ step, children }: { step: number; children: ReactNode[] }) => (
    <>
        {children.map((child, index) => (
            <div key={index} className={index <= step ? 'reveal' : 'reveal reveal-hidden'} aria-hidden={index > step || undefined}>
                {child}
            </div>
        ))}
    </>
);

/** Bullet points revealed one by one with the arrow keys. The slide needs `steps: items.length - 1`. */
export const Points = ({ items, step }: { items: ReactNode[]; step: number }) => (
    <ul className="points">
        {items.map((item, index) => (
            <li key={index} className={index <= step ? undefined : 'reveal-hidden'} aria-hidden={index > step || undefined}>
                {item}
            </li>
        ))}
    </ul>
);
