import { useEffect, useState } from 'react';
import { i18n, isLiveCode, participantId, QUIZ_API, rich, useExporting, usePresentationSlug, useSessionCode } from '@learning-material/deck';
import { sameLabel, usePracticeLabel } from './label';
import { comparisonText, EXPECTED, GUESS_VERDICTS, modelName, type ProgressReport, STAGE_TEXT, type Task, taskChecks, verdict, VERDICT_TEXT } from './progress';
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
            `chap-learning:task:${presentation}:${isLiveCode(session) ? '' : session}:${participantId()}:${GUESS.choices[0].id}`) ?? 'null');
        return typeof value === 'number' ? value : null;
    } catch {
        return null;
    }
};

/** Each finished evaluation in a row: the model, how far ahead it forecast, whether it beat the baseline, and the guess. */
const EvaluationTable = ({ report, guess }: { report: ProgressReport; guess: number | null }) => {
    const guessed = guess == null ? undefined : GUESS_VERDICTS[guess];
    return (
        <table className="progress-table">
            <thead>
                <tr>
                    <th>{i18n.t('Model')}</th>
                    <th>{i18n.t('Weeks ahead')}</th>
                    <th>{i18n.t('Does it beat a simple baseline?')}</th>
                    {guessed !== undefined && <th>{i18n.t('Your guess')}</th>}
                </tr>
            </thead>
            <tbody>
                {report.evaluations.map(evaluation => {
                    const { comparison, horizon } = evaluation;
                    const found = comparison ? verdict(comparison.value) : undefined;
                    return (
                        <tr key={`${evaluation.model}-${evaluation.created}`}>
                            <td>{modelName(evaluation.model)}</td>
                            <td className={horizon === EXPECTED.horizon ? undefined : 'progress-wrong'}>
                                {horizon ?? '?'}{horizon !== EXPECTED.horizon && ` · ${i18n.t('use {{count}}', { count: EXPECTED.horizon })}`}
                            </td>
                            <td>{comparison ? comparisonText(comparison) : <span className="muted">{i18n.t('Not compared yet')}</span>}</td>
                            {guessed !== undefined && (
                                <td className="muted">{found === undefined ? '' : guessed === null
                                    ? i18n.t('no guess')
                                    : guessed === found ? i18n.t('as you guessed') : i18n.t('you guessed {{guess}}', { guess: i18n.t(VERDICT_TEXT[guessed]) })}</td>
                            )}
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
};

/** What the training Chap Core has for the participant's practice label, checked against one task. */
export const ProgressCheck = ({ task }: { task: Task }) => {
    const exporting = useExporting();
    const [label] = usePracticeLabel();
    const [session] = useSessionCode();
    const [state, setState] = useState<State>({ status: 'idle' });
    const guess = useGuess(session);
    const [asked, setAsked] = useState(0);

    useEffect(() => {
        if (exporting) return;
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
        return <p className="progress-check muted">{i18n.t('What the training Chap saved under your label shows here.')}</p>;
    }

    const report = 'report' in state ? state.report : undefined;
    const shown = report && sameLabel(report.label, label) ? report : undefined;
    return (
        <div className="progress-check">
            <p className="progress-label-row">
                <span>{rich(i18n.t('Your label: <strong>{{label}}</strong>', { label }))}</span>
                <button type="button" className="button button-primary" disabled={state.status === 'loading'}
                    onClick={() => setAsked(count => count + 1)}>
                    {state.status === 'loading' ? i18n.t('Checking…') : i18n.t('Check now')}
                </button>
            </p>
            {state.status === 'error' && <p className="data-source-error">{state.message}</p>}
            {shown && (
                <div className="progress-result" aria-live="polite">
                    <p className="progress-stage">{i18n.t(STAGE_TEXT[shown.stage])}</p>
                    {task === 'evaluate' && shown.evaluations.length ? <EvaluationTable report={shown} guess={guess} /> : (
                        <ul className="progress-items">
                            {taskChecks({ ...shown, label }, task).map(item => (
                                <li key={item.text} className={item.ok ? 'progress-ok' : 'progress-todo'}>
                                    <span className="progress-mark" aria-label={item.ok ? i18n.t('Done') : i18n.t('To check')}>{item.ok ? '✓' : '!'}</span>
                                    {item.text}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
};
