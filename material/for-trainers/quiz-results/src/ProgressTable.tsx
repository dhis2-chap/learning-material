import { useEffect, useState } from 'react';
import { i18n, N_, QUIZ_API } from '@learning-material/deck';

/** What /quiz-api/progress/all returns (server/quiz-api/app.ts). */
interface LabelProgress {
    label: string;
    stage: 'none' | 'imported' | 'evaluated' | 'setup';
    imported: string | null;
    evaluated: string | null;
    setup: string | null;
    datasets: string[];
    models: string[];
    setups: string[];
    browsers: number;
    lastCheck: string | null;
    sessions: string[];
}

const STAGES = {
    none: N_('Nothing yet'),
    imported: N_('Data imported'),
    evaluated: N_('Evaluated'),
    setup: N_('Prediction setup'),
};

const when = (iso: string | null) => (iso ? `${iso.slice(0, 10)} ${iso.slice(11, 16)}` : '–');

type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'done'; error: string | null; labels: LabelProgress[] };

/** How far each practice label got in the training Chap Core, and whether it was checked from the workbook. */
export const ProgressTable = ({ resultsKey, reload }: { resultsKey: string; reload: number }) => {
    const [state, setState] = useState<State>({ status: 'loading' });
    useEffect(() => {
        const controller = new AbortController();
        setState({ status: 'loading' });
        fetch(`${QUIZ_API}/progress/all?presentation=session-5`, { headers: { authorization: `Bearer ${resultsKey}` }, signal: controller.signal })
            .then(async response => {
                const body = await response.json().catch(() => null);
                if (!response.ok) throw new Error(body?.error ?? i18n.t('The answers service replied {{status}}.', { status: response.status }));
                setState({ status: 'done', error: body.error, labels: body.labels });
            })
            .catch(error => {
                if (!controller.signal.aborted) setState({ status: 'error', message: (error as Error).message });
            });
        return () => controller.abort();
    }, [resultsKey, reload]);

    const counts = state.status === 'done'
        ? (Object.keys(STAGES) as (keyof typeof STAGES)[]).map(stage => [stage, state.labels.filter(row => row.stage === stage).length] as const)
        : [];
    return (
        <article className="result-card progress-card">
            <p className="result-question">{i18n.t('Progress in the training Chap Core, by practice label')}</p>
            {state.status === 'loading' && <p className="muted">{i18n.t('Loading…')}</p>}
            {state.status === 'error' && <p className="data-source-error">{state.message}</p>}
            {state.status === 'done' && (
                <>
                    {state.error && <p className="data-source-error">{state.error}</p>}
                    <p className="muted">
                        {counts.map(([stage, count]) => `${i18n.t(STAGES[stage])}: ${count}`).join(' · ')}
                    </p>
                    {state.labels.length > 0 && (
                        <table className="progress-table">
                            <thead>
                                <tr>
                                    <th scope="col">{i18n.t('Label')}</th>
                                    <th scope="col">{i18n.t('Got to')}</th>
                                    <th scope="col">{i18n.t('Data imported')}</th>
                                    <th scope="col">{i18n.t('Evaluated')}</th>
                                    <th scope="col">{i18n.t('Prediction setup')}</th>
                                    <th scope="col">{i18n.t('Checked in the workbook')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {state.labels.map(row => (
                                    <tr key={row.label}>
                                        <th scope="row">{row.label}</th>
                                        <td>{i18n.t(STAGES[row.stage])}</td>
                                        <td>{when(row.imported)}<br /><span className="muted">{row.datasets.join(', ')}</span></td>
                                        <td>{when(row.evaluated)}<br /><span className="muted">{row.models.join(', ')}</span></td>
                                        <td>{when(row.setup)}<br /><span className="muted">{row.setups.join(', ')}</span></td>
                                        <td>
                                            {row.browsers
                                                ? i18n.t('{{count}} browser, last {{date}}', { count: row.browsers, date: when(row.lastCheck), defaultValue_plural: '{{count}} browsers, last {{date}}' })
                                                : i18n.t('Not checked')}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </>
            )}
        </article>
    );
};
