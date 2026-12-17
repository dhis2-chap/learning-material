import { useEffect, useRef, useState, type ReactNode } from 'react';
import { encode } from 'uqr';
import chapIcon from './assets/chap-icon.svg';
import { useExporting, usePresentationSlug } from './context';
import {
    fetchCurrentQuestion,
    fetchLeaderboard,
    fetchLive,
    JOINED_QUESTION,
    joinUrl,
    liveOptionId,
    openLiveQuestion,
    optionPicks,
    resetPresenterCode,
    revealLiveQuestion,
    selfPacedCodeFromUrl,
    sendAnswer,
    usePresenterCode,
    type Leaderboard,
    type LiveResult,
} from './responses';
import { i18n } from './i18n';
import { rich } from './rich';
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
    /**
     * A poll where people pick as many options as they like and then send. Each option is saved as a pick of its own,
     * 1 when picked and 0 when not, under `liveOptionId(id, index)`. Not for a quiz.
     */
    multiple?: boolean;
    /**
     * A short text people can add to their pick, e.g. to say why. Shown under the options on phones, and the texts
     * under the bars on the presenter's screen. Saved under its own `id`, like an open question.
     */
    comment?: { id: string; question: string; help?: string };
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
        <svg className="qr-code" viewBox={`-2 -2 ${size + 4} ${size + 4}`} role="img" aria-label={label ?? i18n.t('QR code for {{text}}', { text })} shapeRendering="crispEdges">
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
    const url = joinUrl(code, joinLocation(), i18n.language);
    const unreachable = isLocal() && !lanHost();
    const [copied, setCopied] = useState(false);
    const shortUrl = url.replace(/^https?:\/\//, '');
    return (
        <aside className={`live-join ${large ? 'live-join-large' : ''}`}>
            <QrCode text={url} label={i18n.t('Scan to answer on your phone')} />
            <p className="live-join-text">
                {rich(i18n.t('Scan to answer, or open <link/>'), { link: <a href={url} target="_blank" rel="noreferrer">{shortUrl}</a> })}
            </p>
            <div className="live-join-actions">
                <button
                    type="button"
                    className="button"
                    onClick={() => {
                        void navigator.clipboard?.writeText(url).then(() => setCopied(true));
                    }}
                >
                    {copied ? i18n.t('Copied') : i18n.t('Copy link for the chat')}
                </button>
                <button
                    type="button"
                    className="link-button"
                    title={i18n.t('Start a new room. Answers so far stay saved but are no longer shown.')}
                    onClick={() => {
                        if (window.confirm(i18n.t('Start a new room with a new code? Answers so far stay saved, but are no longer shown here.'))) resetPresenterCode(presentation);
                    }}
                >
                    {i18n.t('New room')}
                </button>
            </div>
            {unreachable && (
                <p className="live-join-warning">
                    {rich(i18n.t('Phones cannot open this local address. Restart with <code>pnpm dev --host</code> (same wifi), or use the hosted site.'))}
                </p>
            )}
        </aside>
    );
};

/**
 * Polls the totals every two seconds while the slide is shown and the tab is visible, by question id. A slide asks
 * for more than one id when its question has a `comment` or is `multiple` (one id an option).
 */
const useLiveResults = (presentation: string, code: string, questions: string[]) => {
    const [results, setResults] = useState<Record<string, LiveResult>>({});
    const [offline, setOffline] = useState(false);
    const key = questions.join(' ');
    useEffect(() => {
        let stopped = false;
        const ids = key.split(' ');
        const load = async () => {
            if (document.visibilityState === 'hidden') return;
            const next = await Promise.all(ids.map(id => fetchLive(presentation, code, id)));
            if (stopped) return;
            setOffline(next.some(item => item === null));
            setResults(previous => ({ ...previous, ...Object.fromEntries(ids.flatMap((id, index) => (next[index] ? [[id, next[index]]] : []))) }));
        };
        setResults({});
        void load();
        const timer = window.setInterval(load, 2000);
        return () => {
            stopped = true;
            window.clearInterval(timer);
        };
    }, [presentation, code, key]);
    return { results, offline };
};

/** The top of the leaderboard as a list: place, made-up name, score. */
const LeaderboardList = ({ board, large }: { board: Leaderboard; large?: boolean }) => (
    <div className={`live-leaderboard ${large ? 'live-leaderboard-large' : ''}`}>
        <p className="live-leaderboard-title">{i18n.t('Leaderboard')}</p>
        {board.top.length > 0 ? (
            <ol>
                {board.top.map(player => (
                    <li key={player.name}>
                        <span className="live-leaderboard-rank">{player.rank}</span>
                        <span className="live-leaderboard-name">{player.name}</span>
                        <span className="live-leaderboard-score">{player.score}</span>
                    </li>
                ))}
            </ol>
        ) : (
            <p className="live-leaderboard-note">{i18n.t('Nobody has joined yet.')}</p>
        )}
        {board.players > board.top.length && <p className="live-leaderboard-note">{i18n.t('{{players}} people playing. Your own place is on your phone.', { players: board.players })}</p>}
    </div>
);

/** Asks for the leaderboard of the room every `every` ms while the slide is shown and the tab is visible. */
const useLeaderboard = (presentation: string, code: string, limit: number, every: number) => {
    const [board, setBoard] = useState<Leaderboard | null>(null);
    const [offline, setOffline] = useState(false);
    useEffect(() => {
        let stopped = false;
        const load = async () => {
            if (document.visibilityState === 'hidden') return;
            const next = await fetchLeaderboard(presentation, code, { limit });
            if (stopped) return;
            setOffline(next === null);
            if (next) setBoard(next);
        };
        void load();
        const timer = window.setInterval(load, every);
        return () => {
            stopped = true;
            window.clearInterval(timer);
        };
    }, [presentation, code, limit, every]);
    return { board, offline };
};

/**
 * The standings of the live quiz so far, e.g. on a slide after the last question. A right answer gives 1000 points and
 * a little more when it is fast; a question counts once its answer has been shown. Names are made up by the service.
 */
export const LiveLeaderboard = ({ limit = 3 }: { limit?: number }) =>
    useExporting() ? <p className="export-live-note">{i18n.t('In the live session, the leaderboard of the quiz shows here.')}</p> : <PresenterLeaderboard limit={limit} />;

const PresenterLeaderboard = ({ limit }: { limit: number }) => {
    const presentation = usePresentationSlug() ?? '';
    const code = useRoomCode(presentation);
    const { board, offline } = useLeaderboard(presentation, code, limit, 5000);
    if (!board) return offline ? <p className="live-leaderboard-note">{i18n.t('Cannot reach the answers service.')}</p> : null;
    return <LeaderboardList board={board} large />;
};

/**
 * The room this browser shows: the presenter's own, or with `?live=LIVE-…&view=deck` the room of the link, for someone
 * going through the slides on their own.
 */
const useRoomCode = (presentation: string) => {
    const code = usePresenterCode(presentation);
    return selfPacedCodeFromUrl() ?? code;
};

const peopleText = (count: number) => i18n.t('{{count}} answers', { count, defaultValue: '{{count}} answer', defaultValue_plural: '{{count}} answers' });

/**
 * A question on the presenter's screen with a QR code: people answer on their phones and the totals update live.
 * A poll shows a bar per option; a quiz (an option marked `correct`) shows only how many have answered, and keeps the
 * bars and the answer hidden until "Show the answer". Showing the answer closes the question for points, and the
 * leaderboard takes the place of the QR code.
 * A question without options collects short texts, newest first. Add every live question to `Presentation.live`
 * too, so the phone page can show it. Showing the slide switches every phone in the room to this question.
 * `figure` (a chart, a picture) shows under the question on the presenter's screen only; phones show the text.
 */
export const LivePoll = ({ question, figure }: { question: LiveQuestion; figure?: ReactNode }) => {
    const exporting = useExporting();
    const code = selfPacedCodeFromUrl();
    if (exporting) return <ExportedPoll question={question} figure={figure} />;
    return code ? <SelfPacedPoll question={question} code={code} /> : <PresenterPoll question={question} figure={figure} />;
};

/**
 * In an export (PDF, PowerPoint): the question and its options, without answers, counts or a QR code, and without
 * telling the answers service anything.
 */
const ExportedPoll = ({ question, figure }: { question: LiveQuestion; figure?: ReactNode }) => {
    const options = question.options ?? [];
    return (
        <div className="live live-exported">
            <div className="live-main">
                <p className="quiz-question">{i18n.t(question.question)}</p>
                {figure && <div className="live-figure">{figure}</div>}
                {options.length > 0 && (
                    <ol className="live-bars">
                        {options.map((option, index) => (
                            <li key={option.label} className="live-bar">
                                <span className="quiz-letter">{String.fromCharCode(65 + index)}</span>
                                <span className="live-bar-label">{i18n.t(option.label)}</span>
                            </li>
                        ))}
                    </ol>
                )}
                <p className="live-status">
                    {question.comment
                        ? i18n.t('Answered on phones in the live session: {{help}}', { help: i18n.t(question.comment.question) })
                        : options.length > 0 || !question.help
                        ? i18n.t('Answered on phones in the live session.')
                        : i18n.t('Answered on phones in the live session: {{help}}', { help: i18n.t(question.help) })}
                </p>
            </div>
        </div>
    );
};

/** On the slide of someone going through the deck on their own: the question to answer, as on a phone. */
const SelfPacedPoll = ({ question, code }: { question: LiveQuestion; code: string }) => {
    const presentation = usePresentationSlug() ?? '';
    const { sent, send } = useSendAnswer(presentation, code);
    return (
        <div className="live-self-paced">
            <PhoneQuestion
                question={question}
                sent={sent[question.id]}
                sentComment={question.comment && sent[question.comment.id]}
                revealed={false}
                onSend={send(question)}
                onSendComment={question.comment && send(question.comment)}
            />
        </div>
    );
};

const PresenterPoll = ({ question, figure }: { question: LiveQuestion; figure?: ReactNode }) => {
    const presentation = usePresentationSlug() ?? '';
    const code = usePresenterCode(presentation);
    const options = question.options ?? [];
    const comment = question.comment;
    // A `multiple` poll has one id an option; any other question has its own.
    const optionIds = question.multiple ? options.map((_, index) => liveOptionId(question.id, index)) : [];
    const { results, offline } = useLiveResults(presentation, code, [...(question.multiple ? optionIds : [question.id]), ...(comment ? [comment.id] : [])]);
    const result = results[question.id];
    const [revealed, setRevealed] = useState(false);
    const [board, setBoard] = useState<Leaderboard | null>(null);
    const toggleAnswer = () => {
        setRevealed(!revealed);
        if (revealed) return;
        // The service must know the answer is out before it counts the scores.
        void revealLiveQuestion(presentation, question.id)
            .then(ok => (ok ? fetchLeaderboard(presentation, code, { limit: 3 }) : null))
            .then(setBoard);
    };
    // Showing the slide opens the question on everyone's phone. It stays open until the next live slide.
    useEffect(() => {
        if (presentation) openLiveQuestion(presentation, question.id);
    }, [presentation, code, question.id]);
    const isQuiz = options.some(option => option.correct);
    // Everyone who sends a `multiple` poll sends every option, so each option has heard from the same people.
    const people = question.multiple ? Math.max(0, ...optionIds.map(id => results[id]?.participants ?? 0)) : (result?.participants ?? 0);
    const countFor = (index: number) =>
        question.multiple
            ? (results[optionIds[index]]?.picks.find(pick => pick.choice === 1)?.count ?? 0)
            : (result?.picks.find(pick => pick.choice === index)?.count ?? 0);
    // What a bar is a share of: the picks, or with `multiple` the people, since each can pick several.
    const total = question.multiple ? people : (result?.picks.reduce((sum, pick) => sum + pick.count, 0) ?? 0);
    const right = options.find(option => option.correct);
    const texts = results[comment?.id ?? question.id];

    return (
        <div className="live">
            <div className="live-main">
                <p className="quiz-question">{i18n.t(question.question)}</p>
                {figure && <div className="live-figure">{figure}</div>}
                {options.length > 0 && (
                    <ol className="live-bars">
                        {options.map((option, index) => {
                            const count = countFor(index);
                            const share = total ? count / total : 0;
                            const state = revealed ? (option.correct ? 'right' : 'wrong') : '';
                            // In a quiz, what the room picked stays hidden until the answer is shown, so nobody follows the majority.
                            const showCounts = !isQuiz || revealed;
                            return (
                                <li key={option.label} className={`live-bar ${state}`}>
                                    <span className="quiz-letter">{String.fromCharCode(65 + index)}</span>
                                    <span className="live-bar-label">{i18n.t(option.label)}</span>
                                    {showCounts && <span className="live-bar-count">{count}{total ? ` · ${Math.round(share * 100)}%` : ''}</span>}
                                    {showCounts && <span className="live-bar-fill" style={{ width: `${share * 100}%` }} aria-hidden="true" />}
                                </li>
                            );
                        })}
                    </ol>
                )}
                {comment && <p className="live-comment-question">{i18n.t(comment.question)}</p>}
                {(comment || options.length === 0) && (
                    <ul className={`live-texts ${comment ? 'live-texts-comments' : ''}`} aria-live="polite">
                        {(texts?.texts ?? []).slice(0, 30).map(item => (
                            <li key={`${item.receivedAt}-${item.text}`}>{item.text}</li>
                        ))}
                        {texts && texts.texts.length === 0 && <li className="live-empty">{i18n.t('Answers appear here as people send them.')}</li>}
                    </ul>
                )}
                <div className="live-status">
                    <span className={`live-dot ${offline ? 'offline' : ''}`} aria-hidden="true" />
                    <span>{offline ? i18n.t('Cannot reach the answers service.') : peopleText(people)}</span>
                    {isQuiz && (
                        <button type="button" className="button" onClick={toggleAnswer}>
                            {revealed ? i18n.t('Hide the answer') : i18n.t('Show the answer')}
                        </button>
                    )}
                </div>
                {revealed && right && (
                    <p className="quiz-feedback right">
                        <strong>{i18n.t(right.label)}.</strong> {right.explanation && i18n.t(right.explanation)}
                    </p>
                )}
            </div>
            {revealed && board && board.players > 0 ? <LeaderboardList board={board} /> : <JoinPanel presentation={presentation} />}
        </div>
    );
};

/**
 * Just the QR code and link, large: put it on an early slide so people have the page open before the first question.
 * Phones show "waiting" until the presenter reaches a `LivePoll`.
 */
export const LiveJoin = () => {
    const exporting = useExporting();
    if (exporting) return <p className="export-live-note">{i18n.t('In the live session, a QR code here lets people join from their phones.')}</p>;
    return selfPacedCodeFromUrl() ? null : <PresenterJoin />;
};

const PresenterJoin = () => {
    const presentation = usePresentationSlug() ?? '';
    const code = usePresenterCode(presentation);
    useEffect(() => {
        if (presentation) openLiveQuestion(presentation, null);
    }, [presentation, code]);
    return <JoinPanel presentation={presentation} large />;
};

/** The most names the service gives at a time (the `limit` of `/quiz-api/leaderboard`). */
const MAX_NAMES = 50;

/**
 * How many phones have opened the live page in this room, as a big number, and the made-up name of each ("Swift
 * Heron", the one the phone shows as "You are …"): a name pops in when its phone joins, newest first. The slide has
 * room for a few rows; older names fall out of view. Put it next to `LiveJoin`. Each phone counts once, from when it
 * opens the page. Until an answer has been shown the service lists people in the order they joined, the first
 * `MAX_NAMES` of them: in a larger room the number keeps counting, and no more names come.
 */
export const LiveJoinedCount = () => (useExporting() ? null : <JoinedCount />);

const JoinedCount = () => {
    const presentation = usePresentationSlug() ?? '';
    const code = useRoomCode(presentation);
    const { board, offline } = useLeaderboard(presentation, code, MAX_NAMES, 2000);
    const count = board?.players ?? 0;
    const names = (board?.top ?? []).map(player => player.name).filter(Boolean).reverse();
    return (
        <div className="live-joined" aria-live="polite">
            <p className="live-joined-number">
                <span key={count} className={count ? 'live-joined-bump' : undefined}>{count}</span>
                <span className="live-joined-label">{i18n.t('people connected', { count, defaultValue: 'person connected', defaultValue_plural: 'people connected' })}</span>
            </p>
            <ul className="live-joined-names" aria-hidden="true">
                {names.map(name => <li key={name} className="live-joined-name">{name}</li>)}
            </ul>
            {offline && <p className="live-joined-offline">{i18n.t('Cannot reach the answers service.')}</p>}
        </div>
    );
};

// The participant's phone ------------------------------------------------------------------------------------

interface Sent {
    choice?: number;
    /** The options picked in a `multiple` poll. */
    choices?: number[];
    text?: string;
    attempts: number;
}

type Answer = Pick<Sent, 'choice' | 'choices' | 'text'>;

const sentKey = (presentation: string, code: string) => `chap-learning:live-answers:${presentation}:${code}`;
const readSent = (key: string): Record<string, Sent> => {
    try {
        return JSON.parse(window.localStorage.getItem(key) ?? '{}') as Record<string, Sent>;
    } catch {
        return {};
    }
};

/** Sends this browser's answers to a room, and remembers them so a reload shows what was sent. */
const useSendAnswer = (presentation: string, code: string) => {
    const key = sentKey(presentation, code);
    const [sent, setSent] = useState(() => readSent(key));
    const send = (question: Pick<LiveQuestion, 'id' | 'options'>) => async (answer: Answer) => {
        const previous = sent[question.id];
        const attempts = (previous?.attempts ?? 0) + 1;
        const to = { presentation, session: code, attempt: attempts };
        const option = answer.choice === undefined ? undefined : question.options?.[answer.choice];
        const ok = answer.choices
            ? (await Promise.all(
                optionPicks(question.id, (question.options ?? []).map(item => item.label), answer.choices, previous?.choices).map(pick => sendAnswer({ ...to, ...pick })),
            )).every(Boolean)
            : await sendAnswer({ ...to, question: question.id, ...answer, ...(option ? { label: option.label, correct: Boolean(option.correct) } : {}) });
        if (ok) {
            // From the latest state: a pick and its comment can be sent right after each other.
            setSent(latest => {
                const next = { ...latest, [question.id]: { ...answer, attempts } };
                try {
                    window.localStorage.setItem(key, JSON.stringify(next));
                } catch {
                    // Private windows may refuse storage; the answer was sent.
                }
                return next;
            });
        }
        return ok;
    };
    return { sent, send };
};

const PhoneQuestion = ({
    question,
    sent,
    revealed,
    points,
    onSend,
    sentComment,
    onSendComment,
}: {
    question: LiveQuestion;
    sent?: Sent;
    /** The presenter has shown the answer: the question is closed and the right option is marked. */
    revealed: boolean;
    /** This phone's points for the question, once the service has counted them. */
    points?: number;
    onSend: (answer: Answer) => Promise<boolean>;
    /** What this phone sent as the question's `comment`, and how to send it. */
    sentComment?: Sent;
    onSendComment?: (answer: Answer) => Promise<boolean>;
}) => {
    const [text, setText] = useState(sent?.text ?? '');
    const [commentText, setCommentText] = useState(sentComment?.text ?? '');
    const [picked, setPicked] = useState<number[]>(sent?.choices ?? []);
    const [state, setState] = useState<'idle' | 'sending' | 'failed'>('idle');
    const send = async (answer: Answer) => {
        setState('sending');
        setState((await onSend(answer)) ? 'idle' : 'failed');
    };
    const comment = onSendComment ? question.comment : undefined;
    const newComment = commentText.trim() !== '' && commentText.trim() !== sentComment?.text;
    const newPicks = sent?.choices ? picked.length !== sent.choices.length || picked.some(index => !sent.choices!.includes(index)) : picked.length > 0;
    /** A `multiple` poll sends the picks and the comment together; elsewhere the comment has its own button. */
    const sendForm = async (picks: boolean) => {
        setState('sending');
        const picksSent = !picks || !newPicks || (await onSend({ choices: picked }));
        const commentSent = !newComment || !onSendComment || (await onSendComment({ text: commentText.trim() }));
        setState(picksSent && commentSent ? 'idle' : 'failed');
    };
    const commentField = comment && (
        <label className="phone-comment">
            <span>{i18n.t(comment.question)}</span>
            {comment.help && <span className="field-help">{i18n.t(comment.help)}</span>}
            <textarea value={commentText} onChange={event => setCommentText(event.target.value)} rows={3} maxLength={280} />
        </label>
    );
    const options = question.options ?? [];
    const isQuiz = options.some(option => option.correct);
    const shown = isQuiz && revealed;
    // In a quiz the first answer counts, so it cannot be changed.
    const locked = isQuiz && (revealed || sent?.choice !== undefined);
    const pickedRight = sent?.choice !== undefined && Boolean(options[sent.choice]?.correct);
    return (
        <section className="phone-question">
            <p className="quiz-question">{i18n.t(question.question)}</p>
            {question.help && <p className="field-help">{i18n.t(question.help)}</p>}
            {options.length > 0 && question.multiple ? (
                <form
                    onSubmit={event => {
                        event.preventDefault();
                        void sendForm(true);
                    }}
                >
                    <div className="quiz-options">
                        {options.map((option, index) => (
                            <button
                                key={option.label}
                                type="button"
                                className={`quiz-option ${picked.includes(index) ? 'picked' : ''}`}
                                aria-pressed={picked.includes(index)}
                                disabled={state === 'sending'}
                                onClick={() => setPicked(picked.includes(index) ? picked.filter(item => item !== index) : [...picked, index])}
                            >
                                <span className="quiz-letter">{String.fromCharCode(65 + index)}</span>
                                {i18n.t(option.label)}
                            </button>
                        ))}
                    </div>
                    {commentField}
                    <button type="submit" className="button button-primary" disabled={(!newPicks && !newComment) || state === 'sending'}>
                        {sent || sentComment ? i18n.t('Send the new answer') : i18n.t('Send')}
                    </button>
                </form>
            ) : options.length > 0 ? (
                <>
                    <div className="quiz-options">
                        {options.map((option, index) => (
                            <button
                                key={option.label}
                                type="button"
                                className={`quiz-option ${sent?.choice === index ? 'picked' : ''} ${shown ? (option.correct ? 'right' : sent?.choice === index ? 'wrong' : '') : ''}`}
                                aria-pressed={sent?.choice === index}
                                disabled={state === 'sending' || locked}
                                onClick={() => void send({ choice: index })}
                            >
                                <span className="quiz-letter">{String.fromCharCode(65 + index)}</span>
                                {i18n.t(option.label)}
                            </button>
                        ))}
                    </div>
                    {comment && (
                        <form
                            onSubmit={event => {
                                event.preventDefault();
                                void sendForm(false);
                            }}
                        >
                            {commentField}
                            <button type="submit" className="button button-primary" disabled={!newComment || state === 'sending'}>
                                {sentComment ? i18n.t('Send the new answer') : i18n.t('Send')}
                            </button>
                        </form>
                    )}
                </>
            ) : (
                <form
                    onSubmit={event => {
                        event.preventDefault();
                        if (text.trim()) void send({ text: text.trim() });
                    }}
                >
                    <textarea value={text} onChange={event => setText(event.target.value)} rows={3} maxLength={280} aria-label={i18n.t(question.question)} />
                    <button type="submit" className="button button-primary" disabled={!text.trim() || text.trim() === sent?.text || state === 'sending'}>
                        {sent?.text ? i18n.t('Send the new answer') : i18n.t('Send')}
                    </button>
                </form>
            )}
            <p className="phone-status" aria-live="polite">
                {state === 'failed'
                    ? i18n.t('Not sent. Check your connection and try again.')
                    : state === 'sending'
                      ? i18n.t('Sending…')
                      : shown
                        ? sent?.choice === undefined
                            ? i18n.t('The answer has been shown.')
                            : pickedRight
                              ? points
                                  ? i18n.t('Right: {{points}} points.', { points })
                                  : i18n.t('Right.')
                              : i18n.t('Not right this time.')
                        : sent || sentComment
                          ? isQuiz
                              ? i18n.t('Sent. Your first answer counts.')
                              : options.length
                                ? i18n.t('Sent. You can change your answer.')
                                : i18n.t('Sent. A new answer replaces this one.')
                          : ''}
            </p>
        </section>
    );
};

/** Asks the service every two seconds which question the presenter shows. */
const useCurrentQuestion = (presentation: string, code: string) => {
    const [current, setCurrent] = useState<{ question: string | null; released: string[]; revealed: string[]; offline: boolean; loaded: boolean }>({
        question: null,
        released: [],
        revealed: [],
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
    const { sent, send } = useSendAnswer(presentation.slug, code);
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
        const comment = all.find(item => item.id === showing)?.comment;
        const answered = showing && (sent[showing] || (comment && sent[comment.id]));
        setViewing(showing && !answered && showing !== current.question ? showing : null);
    }, [current.question, viewing, sent]);

    useEffect(() => {
        document.title = i18n.t('Answer · {{label}} · Chap', { label: i18n.t(presentation.label) });
    }, [presentation.label]);

    // This phone's made-up name, score and place. Asked for after joining and each time an answer is shown; the
    // score only changes then.
    const [me, setMe] = useState<Leaderboard | null>(null);
    const [joined, setJoined] = useState(false);
    const revealedCount = current.revealed.length;
    useEffect(() => {
        if (!joined) return;
        let stopped = false;
        void fetchLeaderboard(presentation.slug, code, { limit: 0, mine: true }).then(next => {
            if (next && !stopped) setMe(next);
        });
        return () => {
            stopped = true;
        };
    }, [presentation.slug, code, joined, revealedCount]);

    // Count this phone on the join slide: one "joined" answer per room, sent again only if it did not arrive.
    useEffect(() => {
        const joinedKey = `chap-learning:live-joined:${presentation.slug}:${code}`;
        try {
            if (window.localStorage.getItem(joinedKey)) {
                setJoined(true);
                return;
            }
        } catch {
            // No storage: send anyway; the slide counts each phone once.
        }
        void sendAnswer({ presentation: presentation.slug, session: code, question: JOINED_QUESTION, attempt: 1, choice: 0 }).then(ok => {
            if (!ok) return;
            setJoined(true);
            try {
                window.localStorage.setItem(joinedKey, '1');
            } catch {
                // Private windows may refuse storage.
            }
        });
    }, [presentation.slug, code]);

    return (
        <div className="phone">
            <header className="phone-header">
                <img className="chap-mark" src={chapIcon} alt="" />
                <strong>{'Chap'}</strong>
                <span>{i18n.t(presentation.label)}</span>
                <span className="phone-code">{code}</span>
            </header>
            <main className="phone-main">
                {question ? (
                    // Keyed, so a new question starts with an empty text box.
                    <PhoneQuestion
                        key={question.id}
                        question={question}
                        sent={sent[question.id]}
                        sentComment={question.comment && sent[question.comment.id]}
                        revealed={current.revealed.includes(question.id)}
                        points={me?.you?.questions[question.id]}
                        onSend={send(question)}
                        onSendComment={question.comment && send(question.comment)}
                    />
                ) : (
                    <section className="phone-question phone-waiting" aria-live="polite">
                        <span className={`live-dot ${current.offline ? 'offline' : ''}`} aria-hidden="true" />
                        <p>
                            {current.offline
                                ? i18n.t('Cannot reach the answers service. This page keeps trying.')
                                : current.loaded
                                  ? i18n.t('Waiting for the next question. Keep this page open: it changes by itself.')
                                  : i18n.t('Connecting…')}
                        </p>
                    </section>
                )}
                {released.length > 0 && (
                    <nav className="phone-nav" aria-label={i18n.t('Questions')}>
                        <button type="button" className="button" disabled={position <= 0} onClick={() => go(released[position - 1])}>
                            {i18n.t('← Previous')}
                        </button>
                        {question && current.question && !isLive ? (
                            <button type="button" className="link-button" onClick={() => setViewing(null)}>
                                {i18n.t('Back to live')}
                            </button>
                        ) : (
                            <span className="phone-nav-label">
                                {isLive && <span className="live-badge">{i18n.t('Live now')}</span>}
                                {question ? i18n.t('{{position}} of {{total}}', { position: position + 1, total: released.length }) : i18n.t('Waiting')}
                            </span>
                        )}
                        <button type="button" className="button" disabled={position >= released.length - 1} onClick={() => go(released[position + 1])}>
                            {i18n.t('Next →')}
                        </button>
                    </nav>
                )}
                {current.offline && question && <p className="phone-status">{i18n.t('Cannot reach the answers service. Check your connection; this page keeps trying.')}</p>}
                {me?.you && (
                    <p className="phone-player">
                        {rich(i18n.t('You are <strong>{{name}}</strong>', { name: me.you.name }))}
                        {revealedCount > 0 && (
                            <span>
                                {i18n.t('{{score}} points · place {{rank}} of {{players}}', { score: me.you.score, rank: me.you.rank, players: me.players })}
                            </span>
                        )}
                    </p>
                )}
                <p className="phone-note">{i18n.t('Anonymous: your name here is made up. Only a random number for this phone and your answers are saved.')}</p>
            </main>
        </div>
    );
};
