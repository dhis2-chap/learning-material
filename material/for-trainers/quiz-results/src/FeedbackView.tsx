import './results.css';
import { useEffect, useState } from 'react';
import { i18n, QUIZ_API } from '@learning-material/deck';
import { day, KeyForm, readKey, saveKey } from './ResultsView';

/** What /quiz-api/feedback returns (server/quiz-api/app.ts, `SlideFeedback`). */
interface SlideFeedback {
    presentation: string;
    slide: string;
    title: string | null;
    up: number;
    down: number;
    comments: { text: string; session: string; receivedAt: string }[];
    lastAt: string;
}

type State = { status: 'idle' | 'loading' } | { status: 'error'; message: string } | { status: 'done'; slides: SlideFeedback[] };

const useFeedback = (key: string) => {
    const [state, setState] = useState<State>({ status: 'idle' });
    const [reload, setReload] = useState(0);
    useEffect(() => {
        if (!key) return setState({ status: 'idle' });
        const controller = new AbortController();
        setState({ status: 'loading' });
        fetch(`${QUIZ_API}/feedback`, { headers: { authorization: `Bearer ${key}` }, signal: controller.signal })
            .then(async response => {
                const body = await response.json().catch(() => null);
                if (!response.ok) throw new Error(body?.error ?? i18n.t('The answers service replied {{status}}.', { status: response.status }));
                setState({ status: 'done', slides: (body as { slides: SlideFeedback[] }).slides });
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
    }, [key, reload]);
    return [state, () => setReload(value => value + 1)] as const;
};

/** Thumbs and comments per slide, across presentations, the slide with the latest feedback first. */
export const FeedbackView = () => {
    const [key, setKey] = useState(readKey);
    const [presentation, setPresentation] = useState('');
    const [commentsOnly, setCommentsOnly] = useState(false);
    const [state, refresh] = useFeedback(key);
    const changeKey = (value: string) => {
        saveKey(value);
        setKey(value);
    };

    if (!key) return <KeyForm onKey={changeKey} />;

    const all = state.status === 'done' ? state.slides : [];
    const presentations = [...new Set(all.map(item => item.presentation))].sort();
    const shown = all.filter(item => (!presentation || item.presentation === presentation) && (!commentsOnly || item.comments.length > 0));

    return (
        <div className="stack">
            <div className="toolbar">
                <div className="results-filters">
                    <label className="field">
                        <span className="field-label">{i18n.t('Presentation')}</span>
                        <select value={presentation} onChange={event => setPresentation(event.target.value)}>
                            <option value="">{i18n.t('All presentations')}</option>
                            {presentations.map(slug => <option key={slug} value={slug}>{slug}</option>)}
                        </select>
                    </label>
                    <label className="feedback-check">
                        <input type="checkbox" checked={commentsOnly} onChange={event => setCommentsOnly(event.target.checked)} />
                        {i18n.t('Only slides with comments')}
                    </label>
                </div>
                <span className="results-actions">
                    <button type="button" className="button" onClick={refresh}>{i18n.t('Refresh')}</button>
                    <button type="button" className="button" onClick={() => changeKey('')}>{i18n.t('Forget key')}</button>
                </span>
            </div>

            {state.status === 'loading' && <p className="muted">{i18n.t('Loading…')}</p>}
            {state.status === 'error' && <p className="data-source-error">{state.message}</p>}
            {state.status === 'done' && shown.length === 0 && <p className="muted">{i18n.t('No feedback yet.')}</p>}
            <div className="result-grid">
                {shown.map(item => (
                    <article key={`${item.presentation}/${item.slide}`} className="result-card">
                        <header>
                            <p className="result-question">{item.title ? i18n.t(item.title) : (item.title ?? item.slide)}</p>
                            <p className="result-score">
                                <span className="muted">{item.presentation} · </span>
                                👍 {item.up} · 👎 {item.down}
                                <span className="muted"> · {i18n.t('last {{date}}', { date: day(item.lastAt) })}</span>
                            </p>
                        </header>
                        {item.comments.length > 0 && (
                            <ul className="result-texts">
                                {item.comments.map(comment => (
                                    <li key={`${comment.receivedAt}-${comment.text}`}>
                                        {comment.text}
                                        <span className="muted"> · {comment.session === 'NONE' ? '' : `${comment.session}, `}{day(comment.receivedAt)}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </article>
                ))}
            </div>
        </div>
    );
};
