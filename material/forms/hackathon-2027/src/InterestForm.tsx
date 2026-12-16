import { i18n, participantId, QUIZ_API, useExporting } from '@learning-material/deck';
import { useState } from 'react';
import { AGENT_LABELS, emptyInterest, FORM, missing, type Agent, type Interest } from './interest';
import './interest.css';

// "I am interested": name, email, whether they have a coding agent, and what they would like to work on. Sent to
// the forms service like the setup survey; the team reads the answers on for-trainers/quiz-results.

type Status = { state: 'editing' } | { state: 'sending' } | { state: 'sent' } | { state: 'error'; message: string };

export const InterestForm = () => {
    const exporting = useExporting();
    const [interest, setInterest] = useState<Interest>(emptyInterest);
    const [status, setStatus] = useState<Status>({ state: 'editing' });
    const set = <K extends keyof Interest>(key: K) => (value: Interest[K]) => setInterest(current => ({ ...current, [key]: value }));

    const send = async () => {
        const problem = missing(interest);
        if (problem) return setStatus({ state: 'error', message: problem });
        setStatus({ state: 'sending' });
        try {
            const response = await fetch(`${QUIZ_API}/forms`, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ form: FORM, participant: participantId(), answers: interest }),
            });
            if (!response.ok) throw new Error(String(response.status));
            setStatus({ state: 'sent' });
        } catch {
            setStatus({ state: 'error', message: i18n.t('Your answer could not be sent. Try again in a moment.') });
        }
    };

    if (status.state === 'sent') {
        return (
            <div className="interest-done">
                <h3>{i18n.t('Thank you, we have your answer')}</h3>
                <p>{i18n.t('We will write to {{email}} when there is more information and when sign-up opens.', { email: interest.email.trim() })}</p>
                <button type="button" className="button" onClick={() => setStatus({ state: 'editing' })}>{i18n.t('Change your answer')}</button>
            </div>
        );
    }

    return (
        <form className="interest" noValidate onSubmit={event => { event.preventDefault(); void send(); }}>
            <label className="field">
                <span className="field-label">{i18n.t('Name')}</span>
                <input type="text" autoComplete="name" value={interest.name} onChange={event => set('name')(event.target.value)} />
            </label>
            <label className="field">
                <span className="field-label">{i18n.t('Email')}</span>
                <input type="email" autoComplete="email" value={interest.email} onChange={event => set('email')(event.target.value)} />
            </label>
            <div className="field">
                <span className="field-label">{i18n.t('Do you have access to an AI coding agent?')}</span>
                <span className="field-help">{i18n.t('A tool that writes and runs code from your instructions. Not everyone on a team needs one.')}</span>
                <div className="chips" role="radiogroup" aria-label={i18n.t('Do you have access to an AI coding agent?')}>
                    {(Object.keys(AGENT_LABELS) as Exclude<Agent, ''>[]).map(key => (
                        <button
                            key={key}
                            type="button"
                            role="radio"
                            aria-checked={interest.agent === key}
                            className={interest.agent === key ? 'chip chip-on' : 'chip'}
                            onClick={() => set('agent')(interest.agent === key ? '' : key)}
                        >
                            {i18n.t(AGENT_LABELS[key])}
                        </button>
                    ))}
                </div>
            </div>
            <label className="field">
                <span className="field-label">{i18n.t('What are you most interested in working on?')}</span>
                <span className="field-help">{i18n.t('A sentence or two is enough. Leave it empty if you do not know yet.')}</span>
                <textarea rows={3} value={interest.topic} onChange={event => set('topic')(event.target.value)} />
            </label>
            <div className="interest-send">
                <button type="submit" className="button button-primary" disabled={status.state === 'sending' || exporting}>
                    {status.state === 'sending' ? i18n.t('Sending…') : i18n.t('I am interested')}
                </button>
                {status.state === 'error' && <p className="interest-error" role="alert">{status.message}</p>}
            </div>
            <p className="muted">
                {i18n.t('Your answers are saved on the server of this site and read only by the Climate team. We use your email address only to write to you about the hackathon.')}
            </p>
        </form>
    );
};
