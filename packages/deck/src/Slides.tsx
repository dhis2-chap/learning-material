import type { ReactNode } from 'react';
import { useExporting } from './context';
import { i18n, N_ } from './i18n';
import { VideoStill } from './VideoStill';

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
        <p className="section-number">{i18n.t('Part {{part}} of {{of}}', { part: part + 1, of })}</p>
        <h1>{title}</h1>
        {question && <p className="section-question">{question}</p>}
    </div>
);

export const Heading = ({ kicker, title, lede }: { kicker?: string; title: ReactNode; lede?: ReactNode }) => (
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

const RECORDING_TO_COME = N_('Recording to come');
const SCREENSHOT_TO_COME = N_('Screenshot to come');

/** A screenshot rather than a recording: an image file (as Vite names it, or inlined as a data URL). */
export const isImage = (src: string) => /\.(png|jpe?g|webp|gif|avif|svg)(\?.*)?$/i.test(src) || src.startsWith('data:image/');

/**
 * A short screen recording or a screenshot, e.g. from the Modeling app: `import clip from './videos/signal-review.mp4'`
 * (or `./images/setup.png`), then `<Video src={clip} caption="…" />`. A recording plays muted and loops, so it runs
 * while the presenter talks. Without `src` it shows where the recording goes (`missing="Screenshot to come"` for a
 * screenshot), so a deck can be drafted before the clips are made.
 */
export const Video = ({ src, caption, missing }: { src?: string; caption: string; missing?: string }) => {
    // In an export a recording is a still of its last moments (VideoStill).
    const exporting = useExporting();
    // The built-in texts are translated here; a caller's own `missing` comes translated. The icon is decided on the
    // English text, or on the default, so it does not change with the language.
    const missingText = missing === undefined || missing === RECORDING_TO_COME ? i18n.t(RECORDING_TO_COME) : missing === SCREENSHOT_TO_COME ? i18n.t(SCREENSHOT_TO_COME) : missing;
    const isRecording = missing === undefined || missing.startsWith('Recording') || missing === i18n.t(RECORDING_TO_COME);
    return (
        <figure className="video">
            {src && isImage(src) ? (
                <img src={src} alt={caption} />
            ) : src && exporting ? (
                <VideoStill src={src} caption={caption} />
            ) : src ? (
                <video src={src} autoPlay muted loop playsInline controls aria-label={caption} />
            ) : (
                <div className="video-missing" role="img" aria-label={i18n.t('{{missing}}: {{caption}}', { missing: missingText, caption })}>
                    <span className="video-missing-icon" aria-hidden="true">{isRecording ? '▶' : '▣'}</span>
                    <span>{missingText}</span>
                </div>
            )}
            <figcaption>{caption}</figcaption>
        </figure>
    );
};

/**
 * One of a slide's named pictures for `Feature`: a screenshot or recording (`src`), or anything else to show in its
 * place (`content`, such as a code block). With neither, a "Screenshot to come" placeholder.
 */
export type Shot = { src?: string; content?: ReactNode; caption: string };

const SHOT = Symbol('shot');

/** A point that switches `Feature`'s picture to one of its `shots` when the point appears. */
export type ShotPoint<K extends string = string> = { readonly [SHOT]: K; readonly content: ReactNode };

/** Mark a point of a `Feature` with `shots`: from this point on, the picture is `shots[key]`. */
export const shot = <K extends string>(key: K, content: ReactNode): ShotPoint<K> => ({ [SHOT]: key, content });

const isShotPoint = (point: unknown): point is ShotPoint =>
    typeof point === 'object' && point !== null && SHOT in point;

/** The key of the picture to show at `step`: the last one a point named up to it, else the first of `shots`. */
export const shotAt = (keys: string[], points: unknown[], step: number): string | undefined => {
    let current: string | undefined = keys[0];
    points.slice(0, step + 1).forEach(point => {
        if (isShotPoint(point)) current = point[SHOT];
    });
    return current;
};

type FeatureProps<K extends string> = { points: (ReactNode | ShotPoint<NoInfer<K>>)[]; step: number } & (
    | { caption: string; src?: string; shots?: never }
    | { shots: Record<K, Shot>; caption?: never; src?: never }
);

/**
 * A recording or screenshot on the left and what to notice on the right, one point at a time: the layout of a slide
 * that shows a feature in the tool. The slide needs `steps: points.length - 1`.
 *
 * One picture: `caption` and `src`. Several: `shots`, a name for each, and `shot('name', <>…</>)` on the points that
 * switch to it; the other points keep the picture showing. A name that `shots` does not have fails the typecheck.
 */
export const Feature = <K extends string>({ caption, src, shots, points, step }: FeatureProps<K>) => {
    const items = points.map(point => (isShotPoint(point) ? point.content : point));
    if (!shots) {
        return (
            <div className="split split-wide">
                <Video src={src} caption={caption ?? ''} />
                <div className="split-main">
                    <Points items={items} step={step} />
                </div>
            </div>
        );
    }
    const all = Object.entries(shots) as [K, Shot][];
    const key = shotAt(all.map(([name]) => name), points, step) as K | undefined;
    return (
        <div className="split split-wide">
            {/* Every shot is laid out in the same place and only the current one is visible, so the slide keeps the
                height of its tallest shot: the deck fits it to the screen once, and the text does not change size
                from point to point. It also loads every image up front, so switching does not flash. */}
            <div className="feature-shots">
                {all.map(([name, item]) => (
                    <div key={name} className="feature-shot" aria-hidden={name !== key}
                        data-current={name === key || undefined}>
                        {item.content && !item.src ? (
                            <figure className="video">
                                {item.content}
                                <figcaption>{item.caption}</figcaption>
                            </figure>
                        ) : (
                            <Video src={item.src} caption={item.caption} missing={SCREENSHOT_TO_COME} />
                        )}
                    </div>
                ))}
            </div>
            <div className="split-main">
                <Points items={items} step={step} />
            </div>
        </div>
    );
};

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
