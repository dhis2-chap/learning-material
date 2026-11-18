import { useEffect, useRef, useState, type ReactNode } from 'react';
import { encode } from 'uqr';
import chapIcon from './assets/chap-icon.svg';
import { usePresentationSlug } from './context';
import {
    fetchCurrentQuestion,
    fetchLive,
    JOINED_QUESTION,
    joinUrl,
    openLiveQuestion,
    resetPresenterCode,
    sendLive,
    usePresenterCode,
    type LiveResult,
} from './responses';
import { liveQuestions, type Presentation } from './types';
import './live.css';

/**
 * A question the room answers from their phones. With `options` it is a poll (or a quiz, when one option is
 * `correct`); without, people type a short answer. `id` is stable: answers are saved under it.
 * A `QuizQuestion` is a `LiveQuestion` too, so the same questions can be used live and in a practice set.
 */
export interface LiveQuestion {
    id: string;
    question: string;
    options?: { label: string; correct?: boolean; explanation?: string }[];
    /** Shown under the question on phones, e.g. "One or two words". */
    help?: string;
}

/** A QR code as an SVG, drawn from the text with `uqr`. */
export const QrCode = ({ text, label }: { text: string; label?: string }) => {
    const { size, data } = encode(text, { ecc: 'M', border: 0 });
    let path = '';
    data.forEach((row, y) => row.forEach((dark, x) => {
        if (dark) path += `M${x} ${y}h1v1h-1z`;
    }));
    return (
        <svg className="qr-code" viewBox={`-2 -2 ${size + 4} ${size + 4}`} role="img" aria-label={label ?? `QR code for ${text}`} shapeRendering="crispEdges">
            <rect x={-2} y={-2} width={size + 4} height={size + 4} fill="white" />
            <path d={path} fill="#15364e" />
        </svg>
    );
};

const isLocal = () => ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);

/** The defined value from config/vite.ts; missing when the deck is built or tested some other way. */
const lanHost = () => (typeof __LIVE_LAN_HOST__ === 'string' ? __LIVE_LAN_HOST__ : null);

/**
 * Where phones open the page. In `pnpm dev --host` the presenter may be on 127.0.0.1, which on a phone is the phone,
 * so the QR code uses this computer's wifi address instead.
 */
const joinLocation = () => {
    const lan = isLocal() ? lanHost() : null;
    return lan ? { origin: `${window.location.protocol}//${lan}:${window.location.port}`, pathname: window.location.pathname } : window.location;
};

/** QR code, link and code: how people join. Shown next to every live question, and on its own with `LiveJoin`. */
const JoinPanel = ({ presentation, large }: { presentation: string; large?: boolean }) => {
    const code = usePresenterCode(presentation);
    const url = joinUrl(code, joinLocation());
    const unreachable = isLocal() && !lanHost();
    const [copied, setCopied] = useState(false);
    const shortUrl = url.replace(/^https?:\/\//, '');
    return (
        <aside className={`live-join ${large ? 'live-join-large' : ''}`}>
            <QrCode text={url} label="Scan to answer on your phone" />
            <p className="live-join-text">
                Scan to answer, or open <a href={url} target="_blank" rel="noreferrer">{shortUrl}</a>
            </p>
            <div className="live-join-actions">
                <button
                    type="button"
                    className="button"
                    onClick={() => {
                        void navigator.clipboard?.writeText(url).then(() => setCopied(true));
                    }}
                >
                    {copied ? 'Copied' : 'Copy link for the chat'}
                </button>
                <button
                    type="button"
                    className="link-button"
                    title="Start a new room. Answers so far stay saved but are no longer shown."
                    onClick={() => {
                        if (window.confirm('Start a new room with a new code? Answers so far stay saved, but are no longer shown here.')) resetPresenterCode(presentation);
                    }}
                >
                    New room
                </button>
            </div>
            {unreachable && (
                <p className="live-join-warning">
                    Phones cannot open this local address. Restart with <code>pnpm dev --host</code> (same wifi), or use the hosted site.
                </p>
            )}
        </aside>
    );
};

/** Polls the totals every two seconds while the slide is shown and the tab is visible. */
const useLiveResult = (presentation: string, code: string, question: string) => {
    const [result, setResult] = useState<LiveResult | null>(null);
    const [offline, setOffline] = useState(false);
    useEffect(() => {
        let stopped = false;
        const load = async () => {
            if (document.visibilityState === 'hidden') return;
            const next = await fetchLive(presentation, code, question);
            if (stopped) return;
            setOffline(next === null);
            if (next) setResult(next);
        };
        void load();
        const timer = window.setInterval(load, 2000);
        return () => {
            stopped = true;
            window.clearInterval(timer);
        };
    }, [presentation, code, question]);
    return { result, offline };
};

const peopleText = (count: number) => (count === 1 ? '1 answer' : `${count} answers`);

/**
 * A question on the presenter's screen with a QR code: people answer on their phones and the totals update live.
 * A poll shows a bar per option; a quiz (an option marked `correct`) shows only how many have answered, and keeps the
 * bars and the answer hidden until "Show the answer".
 * A question without options collects short texts, newest first. Add every live question to `Presentation.live`
 * too, so the phone page can show it. Showing the slide switches every phone in the room to this question.
 * `figure` (a chart, a picture) shows under the question on the presenter's screen only; phones show the text.
 */
export const LivePoll = ({ question, figure }: { question: LiveQuestion; figure?: ReactNode }) => {
    const presentation = usePresentationSlug() ?? '';
    const code = usePresenterCode(presentation);
    const { result, offline } = useLiveResult(presentation, code, question.id);
    const [revealed, setRevealed] = useState(false);
    // Showing the slide opens the question on everyone's phone. It stays open until the next live slide.
    useEffect(() => {
        if (presentation) openLiveQuestion(presentation, question.id);
    }, [presentation, code, question.id]);
    const options = question.options ?? [];
    const isQuiz = options.some(option => option.correct);
    const total = result?.picks.reduce((sum, pick) => sum + pick.count, 0) ?? 0;
    const right = options.find(option => option.correct);

    return (
        <div className="live">
            <div className="live-main">
                <p className="quiz-question">{question.question}</p>
                {figure && <div className="live-figure">{figure}</div>}
                {options.length > 0 ? (
                    <ol className="live-bars">
                        {options.map((option, index) => {
                            const count = result?.picks.find(pick => pick.choice === index)?.count ?? 0;
                            const share = total ? count / total : 0;
                            const state = revealed ? (option.correct ? 'right' : 'wrong') : '';
                            // In a quiz, what the room picked stays hidden until the answer is shown, so nobody follows the majority.
                            const showCounts = !isQuiz || revealed;
                            return (
                                <li key={option.label} className={`live-bar ${state}`}>
                                    <span className="quiz-letter">{String.fromCharCode(65 + index)}</span>
                                    <span className="live-bar-label">{option.label}</span>
                                    {showCounts && <span className="live-bar-count">{count}{total ? ` · ${Math.round(share * 100)}%` : ''}</span>}
                                    {showCounts && <span className="live-bar-fill" style={{ width: `${share * 100}%` }} aria-hidden="true" />}
                                </li>
                            );
                        })}
                    </ol>
                ) : (
                    <ul className="live-texts" aria-live="polite">
                        {(result?.texts ?? []).slice(0, 30).map(item => (
                            <li key={`${item.receivedAt}-${item.text}`}>{item.text}</li>
                        ))}
                        {result && result.texts.length === 0 && <li className="live-empty">Answers appear here as people send them.</li>}
                    </ul>
                )}
                <div className="live-status">
                    <span className={`live-dot ${offline ? 'offline' : ''}`} aria-hidden="true" />
                    <span>{offline ? 'Cannot reach the answers service.' : peopleText(result?.participants ?? 0)}</span>
                    {isQuiz && (
                        <button type="button" className="button" onClick={() => setRevealed(!revealed)}>
                            {revealed ? 'Hide the answer' : 'Show the answer'}
                        </button>
                    )}
                </div>
                {revealed && right && (
                    <p className="quiz-feedback right">
                        <strong>{right.label}.</strong> {right.explanation}
                    </p>
                )}
            </div>
            <JoinPanel presentation={presentation} />
        </div>
    );
};

/**
 * Just the QR code and link, large: put it on an early slide so people have the page open before the first question.
 * Phones show "waiting" until the presenter reaches a `LivePoll`.
 */
export const LiveJoin = () => {
    const presentation = usePresentationSlug() ?? '';
    const code = usePresenterCode(presentation);
    useEffect(() => {
        if (presentation) openLiveQuestion(presentation, null);
    }, [presentation, code]);
    return <JoinPanel presentation={presentation} large />;
};

/** How many dots the counter draws before it shows the rest as "+N". */
const MAX_DOTS = 60;

/**
 * How many phones have opened the live page in this room, as a big number and one dot per person; new dots pop in.
 * Put it next to `LiveJoin`. Each phone counts once, from when it opens the page.
 */
export const LiveJoinedCount = () => {
    const presentation = usePresentationSlug() ?? '';
    const code = usePresenterCode(presentation);
    const { result, offline } = useLiveResult(presentation, code, JOINED_QUESTION);
    const count = result?.participants ?? 0;
    const dots = Math.min(count, MAX_DOTS);
    return (
        <div className="live-joined" aria-live="polite">
            <p className="live-joined-number">
                <span key={count} className={count ? 'live-joined-bump' : undefined}>{count}</span>
                <span className="live-joined-label">{count === 1 ? 'person connected' : 'people connected'}</span>
            </p>
            <div className="live-joined-dots" aria-hidden="true">
                {Array.from({ length: dots }, (_, index) => <span key={index} className="live-joined-dot" />)}
                {count > MAX_DOTS && <span className="live-joined-more">+{count - MAX_DOTS}</span>}
            </div>
            {offline && <p className="live-joined-offline">Cannot reach the answers service.</p>}
        </div>
    );
};

// The participant's phone ------------------------------------------------------------------------------------

interface Sent {
    choice?: number;
    text?: string;
    attempts: number;
}

const sentKey = (presentation: string, code: string) => `chap-learning:live-answers:${presentation}:${code}`;
const readSent = (key: string): Record<string, Sent> => {
    try {
        return JSON.parse(window.localStorage.getItem(key) ?? '{}') as Record<string, Sent>;
    } catch {
        return {};
    }
};

const PhoneQuestion = ({
    question,
    sent,
    onSend,
}: {
    question: LiveQuestion;
    sent?: Sent;
    onSend: (answer: { choice?: number; text?: string }) => Promise<boolean>;
}) => {
    const [text, setText] = useState(sent?.text ?? '');
    const [state, setState] = useState<'idle' | 'sending' | 'failed'>('idle');
    const send = async (answer: { choice?: number; text?: string }) => {
        setState('sending');
        setState((await onSend(answer)) ? 'idle' : 'failed');
    };
    const options = question.options ?? [];
    return (
        <section className="phone-question">
            <p className="quiz-question">{question.question}</p>
            {question.help && <p className="field-help">{question.help}</p>}
            {options.length > 0 ? (
                <div className="quiz-options">
                    {options.map((option, index) => (
                        <button
                            key={option.label}
                            type="button"
                            className={`quiz-option ${sent?.choice === index ? 'picked' : ''}`}
                            aria-pressed={sent?.choice === index}
                            disabled={state === 'sending'}
                            onClick={() => void send({ choice: index })}
                        >
                            <span className="quiz-letter">{String.fromCharCode(65 + index)}</span>
                            {option.label}
                        </button>
                    ))}
                </div>
            ) : (
                <form
                    onSubmit={event => {
                        event.preventDefault();
                        if (text.trim()) void send({ text: text.trim() });
                    }}
                >
                    <textarea value={text} onChange={event => setText(event.target.value)} rows={3} maxLength={280} aria-label={question.question} />
                    <button type="submit" className="button button-primary" disabled={!text.trim() || text.trim() === sent?.text || state === 'sending'}>
                        {sent?.text ? 'Send the new answer' : 'Send'}
                    </button>
                </form>
            )}
            <p className="phone-status" aria-live="polite">
                {state === 'failed'
                    ? 'Not sent. Check your connection and try again.'
                    : state === 'sending'
                      ? 'Sending…'
                      : sent
                        ? options.length
                            ? 'Sent. You can change your answer.'
                            : 'Sent. A new answer replaces this one.'
                        : ''}
            </p>
        </section>
    );
};

/** Asks the service every two seconds which question the presenter shows. */
const useCurrentQuestion = (presentation: string, code: string) => {
    const [current, setCurrent] = useState<{ question: string | null; released: string[]; offline: boolean; loaded: boolean }>({
        question: null,
        released: [],
        offline: false,
        loaded: false,
    });
    useEffect(() => {
        let stopped = false;
        const load = async () => {
            if (document.visibilityState === 'hidden') return;
            const next = await fetchCurrentQuestion(presentation, code);
            if (stopped) return;
            setCurrent(previous => (next === undefined ? { ...previous, offline: true, loaded: true } : { ...next, offline: false, loaded: true }));
        };
        void load();
        const timer = window.setInterval(load, 2000);
        document.addEventListener('visibilitychange', load);
        return () => {
            stopped = true;
            window.clearInterval(timer);
            document.removeEventListener('visibilitychange', load);
        };
    }, [presentation, code]);
    return current;
};

/**
 * What a participant sees after scanning the QR code (`?live=LIVE-…`): the question on the presenter's screen. When
 * the presenter moves to the next live question, the phone follows. Previous and Next go through the questions shown
 * so far, to answer one that was missed. Rendered by `renderPresentation` instead of the deck.
 */
export const LiveRespond = ({ presentation, code }: { presentation: Presentation; code: string }) => {
    const key = sentKey(presentation.slug, code);
    const [sent, setSent] = useState(() => readSent(key));
    const current = useCurrentQuestion(presentation.slug, code);
    /** A question picked with Previous or Next; null follows the presenter. */
    const [viewing, setViewing] = useState<string | null>(null);
    const all = liveQuestions(presentation);
    // In the order of the presentation, not the order the presenter happened to show them.
    const released = all.filter(item => current.released.includes(item.id));
    const shownId = viewing ?? current.question;
    const question = all.find(item => item.id === shownId);
    const position = question ? released.indexOf(question) : released.length;
    const isLive = question !== undefined && question.id === current.question;
    const go = (target?: LiveQuestion) => target && setViewing(target.id === current.question ? null : target.id);
    // Once the presenter reaches the question this phone is on, follow the presenter again.
    useEffect(() => {
        if (viewing && viewing === current.question) setViewing(null);
    }, [viewing, current.question]);
    // When the presenter moves on, the phone follows only if this question was answered; otherwise it stays, with
    // "Back to live" to move on by hand.
    const lastLive = useRef<string | null>(null);
    useEffect(() => {
        const previous = lastLive.current;
        lastLive.current = current.question;
        if (previous === current.question) return;
        const showing = viewing ?? previous;
        setViewing(showing && !sent[showing] && showing !== current.question ? showing : null);
    }, [current.question, viewing, sent]);

    useEffect(() => {
        document.title = `Answer · ${presentation.label} · Chap`;
    }, [presentation.label]);

    // Count this phone on the join slide: one "joined" answer per room, sent again only if it did not arrive.
    useEffect(() => {
        const joinedKey = `chap-learning:live-joined:${presentation.slug}:${code}`;
        try {
            if (window.localStorage.getItem(joinedKey)) return;
        } catch {
            // No storage: send anyway; the slide counts each phone once.
        }
        void sendLive({ presentation: presentation.slug, session: code, question: JOINED_QUESTION, attempt: 1, choice: 0 }).then(ok => {
            if (!ok) return;
            try {
                window.localStorage.setItem(joinedKey, '1');
            } catch {
                // Private windows may refuse storage.
            }
        });
    }, [presentation.slug, code]);

    const send = (question: LiveQuestion) => async (answer: { choice?: number; text?: string }) => {
        const attempts = (sent[question.id]?.attempts ?? 0) + 1;
        const option = answer.choice === undefined ? undefined : question.options?.[answer.choice];
        const ok = await sendLive({
            presentation: presentation.slug,
            session: code,
            question: question.id,
            attempt: attempts,
            ...answer,
            ...(option ? { label: option.label, correct: Boolean(option.correct) } : {}),
        });
        if (ok) {
            const next = { ...sent, [question.id]: { ...answer, attempts } };
            setSent(next);
            try {
                window.localStorage.setItem(key, JSON.stringify(next));
            } catch {
                // Private windows may refuse storage; the answer was sent.
            }
        }
        return ok;
    };

    return (
        <div className="phone">
            <header className="phone-header">
                <img className="chap-mark" src={chapIcon} alt="" />
                <strong>Chap</strong>
                <span>{presentation.label}</span>
                <span className="phone-code">{code}</span>
            </header>
            <main className="phone-main">
                {question ? (
                    // Keyed, so a new question starts with an empty text box.
                    <PhoneQuestion key={question.id} question={question} sent={sent[question.id]} onSend={send(question)} />
                ) : (
                    <section className="phone-question phone-waiting" aria-live="polite">
                        <span className={`live-dot ${current.offline ? 'offline' : ''}`} aria-hidden="true" />
                        <p>
                            {current.offline
                                ? 'Cannot reach the answers service. This page keeps trying.'
                                : current.loaded
                                  ? 'Waiting for the next question. Keep this page open: it changes by itself.'
                                  : 'Connecting…'}
                        </p>
                    </section>
                )}
                {released.length > 0 && (
                    <nav className="phone-nav" aria-label="Questions">
                        <button type="button" className="button" disabled={position <= 0} onClick={() => go(released[position - 1])}>
                            ← Previous
                        </button>
                        {question && current.question && !isLive ? (
                            <button type="button" className="link-button" onClick={() => setViewing(null)}>
                                Back to live
                            </button>
                        ) : (
                            <span className="phone-nav-label">
                                {isLive && <span className="live-badge">Live now</span>}
                                {question ? `${position + 1} of ${released.length}` : 'Waiting'}
                            </span>
                        )}
                        <button type="button" className="button" disabled={position >= released.length - 1} onClick={() => go(released[position + 1])}>
                            Next →
                        </button>
                    </nav>
                )}
                {current.offline && question && <p className="phone-status">Cannot reach the answers service. Check your connection; this page keeps trying.</p>}
                <p className="phone-note">Anonymous: no name is saved, only a random number for this phone and your answers.</p>
            </main>
        </div>
    );
};
