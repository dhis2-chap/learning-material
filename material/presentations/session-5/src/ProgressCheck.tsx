import { useEffect, useState, useSyncExternalStore } from 'react';
import { i18n, participantId, QUIZ_API, useExporting, useSessionCode } from '@learning-material/deck';
import { cleanLabel, isLabel, type ProgressReport, STAGE_TEXT, type Task, taskChecks } from './progress';
import './progress.css';

const LABEL_KEY = 'chap-learning:practice-label';
const REFRESH = 30_000;

const listeners = new Set<() => void>();
let memoryLabel = '';
const readLabel = () => {
    try {
        return window.localStorage.getItem(LABEL_KEY) ?? memoryLabel;
    } catch {
        return memoryLabel;
    }
};
const saveLabel = (value: string) => {
    memoryLabel = value;
    try {
        window.localStorage.setItem(LABEL_KEY, value);
    } catch {
        // Kept for this page only.
    }
    listeners.forEach(listener => listener());
};
const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};
/** The participant's practice label, kept in this browser and shared by every check in the workbook. */
const usePracticeLabel = () => [useSyncExternalStore(subscribe, readLabel), saveLabel] as const;

type State =
    | { status: 'idle' }
    | { status: 'loading'; report?: ProgressReport }
    | { status: 'done'; report: ProgressReport; at: Date }
    | { status: 'error'; message: string; report?: ProgressReport };

const fetchProgress = async (label: string, session: string): Promise<ProgressReport | string> => {
    const params = new URLSearchParams({ label, presentation: 'session-5', participant: participantId() });
    if (session) params.set('session', session);
    try {
        const response = await fetch(`${QUIZ_API}/progress?${params}`, { cache: 'no-store' });
        if (response.ok) return await response.json() as ProgressReport;
        if (response.status === 429) return i18n.t('Too many checks. Wait a minute and try again.');
        if (response.status === 503) return i18n.t('Checking your progress is not available right now. You can still do the tasks and send feedback.');
        return i18n.t('The training Chap did not answer. Try again in a minute.');
    } catch {
        return i18n.t('Could not reach the server. Check your connection and try again.');
    }
};

/** What the training Chap Core has for the participant's practice label, checked against one task. */
export const ProgressCheck = ({ task }: { task: Task }) => {
    const exporting = useExporting();
    const [label, setLabel] = usePracticeLabel();
    const [draft, setDraft] = useState(label);
    const [session] = useSessionCode();
    const [state, setState] = useState<State>({ status: 'idle' });
    const [asked, setAsked] = useState(0);

    useEffect(() => setDraft(label), [label]);
    useEffect(() => {
        if (exporting || !isLabel(label)) return;
        let stopped = false;
        const check = async () => {
            setState(previous => ({ status: 'loading', report: 'report' in previous ? previous.report : undefined }));
            const result = await fetchProgress(label, session);
            if (stopped) return;
            setState(previous => typeof result === 'string'
                ? { status: 'error', message: result, report: 'report' in previous ? previous.report : undefined }
                : { status: 'done', report: result, at: new Date() });
        };
        void check();
        const timer = window.setInterval(() => void check(), REFRESH);
        return () => {
            stopped = true;
            window.clearInterval(timer);
        };
    }, [label, session, asked, exporting]);

    if (exporting) {
        return <p className="progress-check muted">{i18n.t('Type your practice label here to see what the training Chap has saved for it.')}</p>;
    }

    const report = 'report' in state ? state.report : undefined;
    const shown = report && report.label === label ? report : undefined;
    return (
        <div className="progress-check">
            <form className="progress-label" onSubmit={event => {
                event.preventDefault();
                const value = cleanLabel(draft);
                if (value === label) setAsked(count => count + 1);
                else setLabel(value);
            }}>
                <label className="field">
                    <span className="field-label">{i18n.t('Your practice label')}</span>
                    <span className="session-code-row">
                        <input type="text" value={draft} maxLength={12} placeholder={i18n.t('e.g. W17')}
                            onChange={event => setDraft(event.target.value)} />
                        <button type="submit" className="button button-primary" disabled={!isLabel(cleanLabel(draft)) || state.status === 'loading'}>
                            {state.status === 'loading' ? i18n.t('Checking…') : i18n.t('Check')}
                        </button>
                    </span>
                </label>
            </form>
            {state.status === 'error' && <p className="data-source-error">{state.message}</p>}
            {shown && (
                <div className="progress-result" aria-live="polite">
                    <p className="progress-stage">{i18n.t(STAGE_TEXT[shown.stage])}</p>
                    <ul className="progress-items">
                        {taskChecks(shown, task).map(item => (
                            <li key={item.text} className={item.ok ? 'progress-ok' : 'progress-todo'}>
                                <span className="progress-mark" aria-label={item.ok ? i18n.t('Done') : i18n.t('To check')}>{item.ok ? '✓' : '!'}</span>
                                {item.text}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};
