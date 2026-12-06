import { useEffect, useState } from 'react';
import { i18n, participantId, QUIZ_API, useExporting, usePresentationSlug, useSessionCode } from '@learning-material/deck';
import { cleanLabel, isLabel, sameLabel, usePracticeLabel } from './label';
import { comparisonText, GUESS_VERDICTS, type ProgressReport, STAGE_TEXT, type Task, taskChecks, verdict, VERDICT_TEXT } from './progress';
import { GUESS } from './questions';
import './progress.css';

const REFRESH = 30_000;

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

/** The guess this browser sent before Task 2, from TaskFeedback's receipt (its key: presentation, session, browser, question). */
const useGuess = (session: string) => {
    const presentation = usePresentationSlug();
    try {
        const value: unknown = JSON.parse(window.localStorage.getItem(
            `chap-learning:task:${presentation}:${session.startsWith('LIVE-') ? '' : session}:${participantId()}:${GUESS.choices[0].id}`) ?? 'null');
        return typeof value === 'number' ? value : null;
    } catch {
        return null;
    }
};

/** The participant's guess next to what Chap found: whether the model beat the baseline. */
const GuessReveal = ({ report, guess }: { report: ProgressReport; guess: number | null }) => {
    const compared = report.evaluations.filter(evaluation => evaluation.comparison);
    if (!compared.length) return null;
    const guessed = guess == null ? undefined : GUESS_VERDICTS[guess];
    return (
        <div className="guess-reveal">
            {compared.map(evaluation => {
                const found = verdict(evaluation.comparison!.value);
                return (
                    <p key={`${evaluation.model}-${evaluation.created}`}>
                        <strong>{evaluation.model}: {comparisonText(evaluation.comparison!)}</strong>
                        {guessed !== undefined && (
                            <span className="muted"> · {guessed === null
                                ? i18n.t('you had no guess')
                                : guessed === found ? i18n.t('as you guessed') : i18n.t('you guessed {{guess}}', { guess: i18n.t(VERDICT_TEXT[guessed]) })}</span>
                        )}
                    </p>
                );
            })}
        </div>
    );
};

/** What the training Chap Core has for the participant's practice label, checked against one task. */
export const ProgressCheck = ({ task }: { task: Task }) => {
    const exporting = useExporting();
    const [label, setLabel] = usePracticeLabel();
    const [draft, setDraft] = useState(label);
    const [session] = useSessionCode();
    const [state, setState] = useState<State>({ status: 'idle' });
    const guess = useGuess(session);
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
    const shown = report && sameLabel(report.label, label) ? report : undefined;
    return (
        <div className="progress-check">
            <form className="progress-label" onSubmit={event => {
                event.preventDefault();
                const value = cleanLabel(draft);
                if (value === label) setAsked(count => count + 1);
                else setLabel(value);
            }}>
                <label className="field">
                    <span className="field-label">{i18n.t('Your label')}</span>
                    <span className="session-code-row">
                        <input type="text" value={draft} maxLength={24} placeholder={i18n.t('e.g. Heron42')}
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
                    {task === 'evaluate' && <GuessReveal report={shown} guess={guess} />}
                    <ul className="progress-items">
                        {taskChecks({ ...shown, label }, task).map(item => (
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
