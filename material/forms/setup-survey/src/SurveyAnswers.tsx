import { i18n, QUIZ_API } from '@learning-material/deck';
import { useEffect, useState } from 'react';
import { COLUMNS, FORM, latestPerBrowser, toCsv, toRows, type Submission } from './survey';
import './survey.css';

// The setup survey's answers for the team, one row for each DHIS2 instance, read with the results key on
// for-trainers/quiz-results. Someone who sent the form twice shows once, with their latest answers.

type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'done'; submissions: Submission[] };

export const SurveyAnswers = ({ resultsKey }: { resultsKey: string }) => {
    const [state, setState] = useState<State>({ status: 'loading' });
    useEffect(() => {
        const controller = new AbortController();
        setState({ status: 'loading' });
        fetch(`${QUIZ_API}/forms?form=${FORM}`, { headers: { authorization: `Bearer ${resultsKey}` }, signal: controller.signal })
            .then(async response => {
                const body = await response.json().catch(() => null);
                if (!response.ok) throw new Error(body?.error ?? i18n.t('The answers service replied {{status}}.', { status: response.status }));
                setState({ status: 'done', submissions: latestPerBrowser(body.submissions as Submission[]) });
            })
            .catch(error => {
                if (controller.signal.aborted) return;
                setState({
                    status: 'error',
                    message: error instanceof TypeError
                        ? i18n.t('Could not reach the answers service. It runs on the hosted site (NREC), not on this host.')
                        : (error as Error).message,
                });
            });
        return () => controller.abort();
    }, [resultsKey]);

    if (state.status === 'loading') return <p className="muted">{i18n.t('Loading…')}</p>;
    if (state.status === 'error') return <p className="survey-error">{state.message}</p>;
    const rows = state.submissions.flatMap(toRows);
    const download = () => {
        const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' }));
        const link = Object.assign(document.createElement('a'), { href: url, download: `${FORM}.csv` });
        link.click();
        URL.revokeObjectURL(url);
    };
    return (
        <div className="survey-answers stack">
            <div className="toolbar">
                <p className="muted">
                    {i18n.t('{{count}} answer, {{rows}} DHIS2 instances', { count: state.submissions.length, rows: rows.length, defaultValue_plural: '{{count}} answers, {{rows}} DHIS2 instances' })}
                </p>
                <button type="button" className="button" disabled={!rows.length} onClick={download}>{i18n.t('Download CSV')}</button>
            </div>
            {rows.length > 0 && (
                <div className="table-scroll">
                    <table>
                        <thead>
                            <tr>{COLUMNS.map(column => <th key={column}>{i18n.t(column)}</th>)}</tr>
                        </thead>
                        <tbody>
                            {rows.map((row, index) => <tr key={index}>{row.map((cell, at) => <td key={at}>{cell}</td>)}</tr>)}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};
