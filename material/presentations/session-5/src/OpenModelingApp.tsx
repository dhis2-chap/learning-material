import { useState } from 'react';
import { i18n, QUIZ_API, useExporting } from '@learning-material/deck';
import { type AppTarget, appLink, decisionName, sameSite, TRAINING_DHIS2 } from './appLink';
import { isLabel, usePracticeLabel } from './label';
import './progress.css';

interface Login { url: string; username: string; password: string }

const fetchLogin = async (): Promise<Login | null> => {
    try {
        const response = await fetch(`${QUIZ_API}/training-login`, { cache: 'no-store' });
        return response.ok ? await response.json() as Login : null;
    } catch {
        return null;
    }
};

/** Signs in to DHIS2 from this page, as chap.dhis2.org's "Try the demo" does. Needs this site on DHIS2's CORS allowlist. */
const signIn = async ({ url, username, password }: Login) => {
    try {
        const response = await fetch(`${url}/api/auth/login`, {
            method: 'POST',
            credentials: 'include',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ username, password }),
        });
        const body = await response.json() as { loginStatus?: string };
        return response.ok && body.loginStatus === 'SUCCESS';
    } catch {
        return false;
    }
};

/** Signs the participant in to the training DHIS2 with the shared login and opens the Modeling App in a new tab. */
export const OpenModelingApp = ({ target }: { target: AppTarget }) => {
    const exporting = useExporting();
    const [label] = usePracticeLabel();
    const [status, setStatus] = useState('');
    const [busy, setBusy] = useState(false);
    const decision = isLabel(label) ? decisionName(label) : undefined;

    const open = async () => {
        // Opened during the click, so pop-up blockers let it through; it moves to the app once signed in.
        const tab = window.open('about:blank', '_blank');
        if (!tab) {
            setStatus(i18n.t('Your browser blocked the new tab. Allow pop-ups for this site and try again.'));
            return;
        }
        if (target === 'new' && decision) void navigator.clipboard?.writeText(decision).catch(() => undefined);
        setBusy(true);
        setStatus(i18n.t('Signing you in…'));
        const login = await fetchLogin();
        const base = login?.url ?? TRAINING_DHIS2;
        const signedIn = login && sameSite(window.location.hostname, new URL(base).hostname) ? await signIn(login) : false;
        setStatus(signedIn
            ? (target === 'new' && decision ? i18n.t('Opened. “{{decision}}” is copied: paste it in “Decision to support”.', { decision }) : i18n.t('Opened in a new tab.'))
            : login
                ? i18n.t('Sign in with username {{username}} and password {{password}}.', { username: login.username, password: login.password })
                : i18n.t('Sign in with the login in your invitation.'));
        tab.location.href = appLink(base, target, decision);
        setBusy(false);
    };

    if (exporting) {
        return <p className="open-app"><span className="button button-primary">{i18n.t('Open the Modeling App')}</span></p>;
    }
    return (
        <p className="open-app">
            <button type="button" className="button button-primary" disabled={busy} onClick={() => void open()}>
                {target === 'new' ? i18n.t('Open the Modeling App: new setup') : i18n.t('Open the Modeling App')}
            </button>
            <span className="open-app-status" aria-live="polite">{status}</span>
        </p>
    );
};
