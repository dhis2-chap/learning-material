import './results.css';
import { useEffect, useState } from 'react';
import { i18n, N_, QUIZ_API, rich, type QuizQuestion } from '@learning-material/deck';
import { ALL_QUESTIONS as SESSION_1_LIVE_QUIZ, FEEDBACK_QUESTIONS as SESSION_1_FEEDBACK } from '@learning-material/session-1/questions';
import { ALL_QUESTIONS as SESSION_2_LIVE_QUIZ, FEEDBACK_QUESTIONS as SESSION_2_FEEDBACK } from '@learning-material/session-2/questions';
import { ALL_QUESTIONS as SESSION_3_LIVE_QUIZ, FEEDBACK_QUESTIONS as SESSION_3_FEEDBACK } from '@learning-material/session-3/questions';
import { OPEN_QUESTION as SESSION_1_OPEN, RESULT_QUESTIONS as SESSION_1_QUESTIONS } from '@learning-material/session-1-practice/questions';
import { OPEN_QUESTION as SESSION_2_OPEN, RESULT_QUESTIONS as SESSION_2_QUESTIONS } from '@learning-material/session-2-practice/questions';
import { ALL_QUESTIONS as POST_TEST_QUIZ, CLOSING_QUESTION as POST_TEST_OPEN } from '@learning-material/seminar-post-test/questions';
import { ALL_QUESTIONS as PREPARATION_QUIZ, CLOSING_QUESTION as PREPARATION_GOAL, OPEN_QUESTIONS as PREPARATION_OPEN, POLL_QUESTIONS as PREPARATION_POLLS } from '@learning-material/seminar-preparation-quiz/questions';
import { FEEDBACK_QUESTIONS as GUIDED_SETUP_FEEDBACK } from '@learning-material/guided-setup/questions';
import { ProgressTable } from './ProgressTable';
import { BACKTEST_QUESTIONS as SESSION_5_INTRO_QUIZ, WHEN_QUESTION as SESSION_5_INTRO_WHEN } from '@learning-material/session-5-intro/questions';
import { OPEN_QUESTIONS as SESSION_5_COMMENTS, RESULT_QUESTIONS as SESSION_5_POLLS } from '@learning-material/session-5/questions';
import { OPEN_QUESTIONS as SERIES_FEEDBACK_COMMENTS, RESULT_QUESTIONS as SERIES_FEEDBACK_POLLS } from '@learning-material/webinar-series-feedback/questions';

/**
 * Presentations whose answers are saved: practice sets, and live sessions (their sessions are the LIVE-… codes).
 * Add a new one here with its questions. Live polls have no right answer; they show as a question without one.
 */
const PRACTICES: { slug: string; title: string; questions: QuizQuestion[]; open: { id: string; question: string }[] }[] = [
    { slug: 'session-1-practice', title: N_('Session 1 · Practice'), questions: SESSION_1_QUESTIONS, open: [SESSION_1_OPEN] },
    { slug: 'session-2-practice', title: N_('Session 2 · Practice'), questions: SESSION_2_QUESTIONS, open: [SESSION_2_OPEN] },
    { slug: 'session-5', title: N_('Session 5 · Decision support setup'), questions: SESSION_5_POLLS, open: SESSION_5_COMMENTS },
    { slug: 'seminar-preparation-quiz', title: N_('Seminar · Quiz before the preparation sessions'), questions: [...PREPARATION_QUIZ, ...PREPARATION_POLLS], open: [...PREPARATION_OPEN, PREPARATION_GOAL] },
    { slug: 'seminar-post-test', title: N_('Seminar · Quiz after the seminar'), questions: POST_TEST_QUIZ, open: [POST_TEST_OPEN] },
    {
        slug: 'session-1',
        title: N_('Session 1 · Live'),
        questions: [
            ...SESSION_1_LIVE_QUIZ,
            ...SESSION_1_FEEDBACK.filter(item => item.options).map(item => ({
                ...item,
                options: item.options!.map(option => ({ explanation: '', ...option })),
            })),
        ],
        open: SESSION_1_FEEDBACK.filter(item => !item.options),
    },
    {
        slug: 'session-2',
        title: N_('Session 2 · Live'),
        questions: [
            ...SESSION_2_LIVE_QUIZ,
            ...SESSION_2_FEEDBACK.filter(item => item.options).map(item => ({
                ...item,
                options: item.options!.map(option => ({ explanation: '', ...option })),
            })),
        ],
        open: SESSION_2_FEEDBACK.filter(item => !item.options),
    },
    {
        slug: 'session-3',
        title: N_('Session 3 · Live'),
        questions: [
            ...SESSION_3_LIVE_QUIZ,
            ...SESSION_3_FEEDBACK.filter(item => item.options).map(item => ({
                ...item,
                options: item.options!.map(option => ({ explanation: '', ...option })),
            })),
        ],
        open: SESSION_3_FEEDBACK.filter(item => !item.options),
    },
    {
        slug: 'guided-setup',
        title: N_('Guided setup · Live'),
        questions: GUIDED_SETUP_FEEDBACK.filter(item => item.options).map(item => ({
            ...item,
            options: item.options!.map(option => ({ explanation: '', ...option })),
        })),
        open: GUIDED_SETUP_FEEDBACK.filter(item => !item.options),
    },
    { slug: 'session-5-intro', title: N_('Session 5 · Introduction, live'), questions: [...SESSION_5_INTRO_QUIZ, SESSION_5_INTRO_WHEN], open: [] },
    // Each topic of the January question is a question of its own here: picked or not.
    { slug: 'webinar-series-feedback', title: N_('Webinar series · Feedback, live'), questions: SERIES_FEEDBACK_POLLS, open: SERIES_FEEDBACK_COMMENTS },
];

/** What /quiz-api/results returns (server/quiz-api/app.ts, `Results`). */
interface Pick {
    choice: number;
    label: string | null;
    correct: boolean | null;
    count: number;
}
interface QuestionResult {
    question: string;
    participants: number;
    firstRight: number;
    firstPicks: Pick[];
    allPicks: Pick[];
    texts: { text: string; session: string; receivedAt: string }[];
}
interface Results {
    sessions: { session: string; participants: number; lastAnswer: string }[];
    participants: number;
    questions: QuestionResult[];
}

const KEY_STORAGE = 'chap-learning:results-key';
export const readKey = () => {
    try {
        return window.sessionStorage.getItem(KEY_STORAGE) ?? '';
    } catch {
        return '';
    }
};
export const saveKey = (key: string) => {
    try {
        if (key) window.sessionStorage.setItem(KEY_STORAGE, key);
        else window.sessionStorage.removeItem(KEY_STORAGE);
    } catch {
        // The key then lasts until the page is reloaded.
    }
};

const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : '–');
export const day = (iso: string) => iso.slice(0, 10);

type State = { status: 'idle' | 'loading' } | { status: 'error'; message: string } | { status: 'done'; results: Results };

const useResults = (key: string, presentation: string, session: string) => {
    const [state, setState] = useState<State>({ status: 'idle' });
    const [reload, setReload] = useState(0);
    useEffect(() => {
        if (!key) return setState({ status: 'idle' });
        const controller = new AbortController();
        setState({ status: 'loading' });
        const query = new URLSearchParams({ presentation, ...(session ? { session } : {}) });
        fetch(`${QUIZ_API}/results?${query}`, { headers: { authorization: `Bearer ${key}` }, signal: controller.signal })
            .then(async response => {
                const body = await response.json().catch(() => null);
                if (!response.ok) throw new Error(body?.error ?? i18n.t('The answers service replied {{status}}.', { status: response.status }));
                setState({ status: 'done', results: body as Results });
            })
            .catch(error => {
                if (controller.signal.aborted) return;
                setState({
                    status: 'error',
                    message: error instanceof SyntaxError || error instanceof TypeError
                        ? i18n.t('Could not reach the answers service. It runs on the hosted site (NREC), not on this host.')
                        : (error as Error).message,
                });
            });
        return () => controller.abort();
    }, [key, presentation, session, reload]);
    return [state, () => setReload(value => value + 1)] as const;
};

export const KeyForm = ({ onKey }: { onKey: (key: string) => void }) => {
    const [draft, setDraft] = useState('');
    return (
        <form
            className="results-key"
            onSubmit={event => {
                event.preventDefault();
                onKey(draft.trim());
            }}
        >
            <label className="field">
                <span className="field-label">{i18n.t('Results key')}</span>
                <span className="session-code-row">
                    <input type="password" value={draft} onChange={event => setDraft(event.target.value)} autoComplete="off" />
                    <button type="submit" className="button button-primary" disabled={!draft.trim()}>{i18n.t('Show results')}</button>
                </span>
                <span className="field-help">{i18n.t('Ask the person who runs the server. It is kept in this tab only, until you close it.')}</span>
            </label>
        </form>
    );
};

const QuestionCard = ({ question, result }: { question: QuizQuestion; result?: QuestionResult }) => {
    const answered = result?.participants ?? 0;
    const isPoll = !question.options.some(option => option.correct);
    const firstTotal = result?.firstPicks.reduce((sum, item) => sum + item.count, 0) ?? 0;
    const retries = (result?.allPicks.reduce((sum, item) => sum + item.count, 0) ?? 0) - firstTotal;
    return (
        <article className="result-card">
            <header>
                <p className="result-question">{i18n.t(question.question)}</p>
                <p className="result-score">
                    {isPoll
                        ? <span className="muted">{i18n.t('{{answered}} answered', { answered })}</span>
                        : rich(i18n.t('<strong>{{share}}</strong> right first time · <muted>{{answered}} answered</muted>', { share: percent(result?.firstRight ?? 0, firstTotal), answered }), {
                            muted: <span className="muted" />,
                        })}
                </p>
            </header>
            <ul className="result-options">
                {question.options.map((option, index) => {
                    const count = result?.firstPicks.find(item => item.choice === index)?.count ?? 0;
                    const later = (result?.allPicks.find(item => item.choice === index)?.count ?? 0) - count;
                    return (
                        <li key={option.label} className={option.correct ? 'result-option result-option-right' : 'result-option'}>
                            <span className="result-option-label">
                                <span className="quiz-letter">{String.fromCharCode(65 + index)}</span>
                                {i18n.t(option.label)}
                                {option.correct && <span className="badge">{i18n.t('answer')}</span>}
                            </span>
                            <span className="result-bar" aria-hidden="true">
                                <span style={{ width: percent(count, firstTotal) === '–' ? '0%' : percent(count, firstTotal) }} />
                            </span>
                            <span className="result-count">
                                {isPoll ? count : later > 0 && !option.correct
                                    ? i18n.t('{{first}} first · {{later}} later', { first: count, later })
                                    : i18n.t('{{first}} first', { first: count })}
                            </span>
                        </li>
                    );
                })}
            </ul>
            {!isPoll && retries > 0 && <p className="muted">{i18n.t('{{retries}} later picks after a wrong first answer.', { retries })}</p>}
        </article>
    );
};

/** Totals per question for one practice presentation, hardest first, with the free-text answers. */
export const ResultsView = () => {
    const [key, setKey] = useState(readKey);
    const [presentation, setPresentation] = useState(PRACTICES[0].slug);
    const [session, setSession] = useState('');
    const [state, refreshResults] = useResults(key, presentation, session);
    const [reload, setReload] = useState(0);
    const refresh = () => {
        refreshResults();
        setReload(value => value + 1);
    };
    const practice = PRACTICES.find(item => item.slug === presentation)!;
    const changeKey = (value: string) => {
        saveKey(value);
        setKey(value);
    };

    if (!key) return <KeyForm onKey={changeKey} />;

    const results = state.status === 'done' ? state.results : null;
    const byId = new Map(results?.questions.map(item => [item.question, item]));
    const share = (question: QuizQuestion) => {
        if (!question.options.some(option => option.correct)) return 3; // polls after the quiz questions
        const result = byId.get(question.id);
        const total = result?.firstPicks.reduce((sum, item) => sum + item.count, 0) ?? 0;
        return total ? (result!.firstRight / total) : 2; // unanswered last
    };
    const ordered = [...practice.questions].sort((a, b) => share(a) - share(b));

    return (
        <div className="stack">
            <div className="toolbar">
                <div className="results-filters">
                    <label className="field">
                        <span className="field-label">{i18n.t('Presentation')}</span>
                        <select value={presentation} onChange={event => { setPresentation(event.target.value); setSession(''); }}>
                            {PRACTICES.map(item => <option key={item.slug} value={item.slug}>{i18n.t(item.title)}</option>)}
                        </select>
                    </label>
                    <label className="field">
                        <span className="field-label">{i18n.t('Session')}</span>
                        <select value={session} onChange={event => setSession(event.target.value)}>
                            <option value="">{i18n.t('All sessions')}</option>
                            {results?.sessions.map(item => (
                                <option key={item.session} value={item.session}>
                                    {item.session === 'NONE'
                                        ? i18n.t('No session code ({{participants}}, last {{date}})', { participants: item.participants, date: day(item.lastAnswer) })
                                        : i18n.t('{{session}} ({{participants}}, last {{date}})', { session: item.session, participants: item.participants, date: day(item.lastAnswer) })}
                                </option>
                            ))}
                        </select>
                    </label>
                </div>
                <span className="results-actions">
                    <button type="button" className="button" onClick={refresh}>{i18n.t('Refresh')}</button>
                    <button type="button" className="button" onClick={() => changeKey('')}>{i18n.t('Forget key')}</button>
                </span>
            </div>

            {state.status === 'loading' && <p className="muted">{i18n.t('Loading…')}</p>}
            {state.status === 'error' && <p className="data-source-error">{state.message}</p>}
            {results && (
                <>
                    <p className="summary-score">
                        {practice.questions.every(question => !question.options.some(option => option.correct))
                            ? i18n.t('{{count}} participant sent feedback.', { count: results.participants, defaultValue_plural: '{{count}} participants sent feedback.' })
                            : !session
                            ? i18n.t('{{count}} people answered. Hardest questions first.', {
                                count: results.participants,
                                defaultValue: '{{count}} person answered. Hardest questions first.',
                                defaultValue_plural: '{{count}} people answered. Hardest questions first.',
                            })
                            : session === 'NONE'
                                ? i18n.t('{{count}} people answered in no session. Hardest questions first.', {
                                    count: results.participants,
                                    defaultValue: '{{count}} person answered in no session. Hardest questions first.',
                                    defaultValue_plural: '{{count}} people answered in no session. Hardest questions first.',
                                })
                                : i18n.t('{{count}} people answered in {{session}}. Hardest questions first.', {
                                    count: results.participants,
                                    session,
                                    defaultValue: '{{count}} person answered in {{session}}. Hardest questions first.',
                                    defaultValue_plural: '{{count}} people answered in {{session}}. Hardest questions first.',
                                })}
                    </p>
                    {presentation === 'session-5' && <ProgressTable resultsKey={key} reload={reload} />}
                    <div className="result-grid">
                        {ordered.map(question => <QuestionCard key={question.id} question={question} result={byId.get(question.id)} />)}
                    </div>
                    {practice.open.map(open => {
                        const texts = byId.get(open.id)?.texts ?? [];
                        return (
                            <article key={open.id} className="result-card">
                                <p className="result-question">{i18n.t(open.question)}</p>
                                {texts.length === 0 ? (
                                    <p className="muted">{i18n.t('No answers yet.')}</p>
                                ) : (
                                    <ul className="result-texts">
                                        {texts.map(item => (
                                            <li key={`${item.receivedAt}-${item.text}`}>
                                                {item.text}
                                                <span className="muted"> · {item.session === 'NONE' ? i18n.t('no session, {{date}}', { date: day(item.receivedAt) }) : `${item.session}, ${day(item.receivedAt)}`}</span>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </article>
                        );
                    })}
                </>
            )}
        </div>
    );
};
