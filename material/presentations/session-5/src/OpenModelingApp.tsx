import { useState } from 'react';
import { i18n, QUIZ_API, useExporting } from '@learning-material/deck';
import { type AppTarget, appLink, decisionName, sameSite, TRAINING_DHIS2 } from './appLink';
import { usePracticeLabel } from './label';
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

/** What the new tab shows while the participant is signed in, as on chap.dhis2.org. Cosmetic: skipped if not allowed. */
const showSigningIn = (tab: Window) => {
    try {
        tab.document.title = i18n.t('Opening the Modeling App…');
        const text = tab.document.createElement('p');
        text.textContent = i18n.t('Signing you in to the training DHIS2…');
        text.style.cssText = 'margin:0;font:20px Roboto,Helvetica,Arial,sans-serif;color:#002147';
        tab.document.body.style.cssText = 'margin:0;height:100vh;display:flex;align-items:center;justify-content:center';
        tab.document.body.append(text);
    } catch {
        // The tab still opens the app.
    }
};

/**
 * Signs the participant in to the training DHIS2 with the shared login and opens the Modeling App in a new tab, as
 * chap.dhis2.org's "Try the demo" does. It works where this site and DHIS2 are on the same site (chap-sandbox.dhis2.org
 * and climate.im.dhis2.org); elsewhere, as on localhost, the browser drops DHIS2's cookie and the login is shown instead.
 */
export const OpenModelingApp = ({ target }: { target: AppTarget }) => {
    const exporting = useExporting();
    const [label] = usePracticeLabel();
    const [status, setStatus] = useState('');
    const [busy, setBusy] = useState(false);
    const decision = decisionName(label);

    const open = async () => {
        // Opened during the click, so pop-up blockers let it through; it moves to the app once signed in.
        const tab = window.open('about:blank', '_blank');
        if (!tab) {
            setStatus(i18n.t('Your browser blocked the new tab. Allow pop-ups for this site and try again.'));
            return;
        }
        showSigningIn(tab);
        // Copied too, in case a Modeling App does not fill in the name from the link.
        if (target === 'new') void navigator.clipboard?.writeText(decision).catch(() => undefined);
        setBusy(true);
        setStatus(i18n.t('Signing you in…'));
        const login = await fetchLogin();
        const base = login?.url ?? TRAINING_DHIS2;
        const signedIn = login && sameSite(window.location.hostname, new URL(base).hostname) ? await signIn(login) : false;
        setStatus(signedIn
            ? (target === 'new' ? i18n.t('Opened in a new tab, with “Decision to support” filled in as “{{decision}}”.', { decision }) : i18n.t('Opened in a new tab.'))
            : login
                ? i18n.t('Sign in there with username {{username}} and password {{password}}, then press this button again.', { username: login.username, password: login.password })
                : i18n.t('Sign in there with the login in your invitation, then press this button again.'));
        tab.location.href = appLink(base, target, decision);
        setBusy(false);
    };

    if (exporting) {
        return <p className="open-app"><span className="button button-primary">{target === 'example' ? i18n.t('Open the trainer’s setup') : i18n.t('Open the Modeling App')}</span></p>;
    }
    return (
        <p className="open-app">
            <button type="button" className="button button-primary" disabled={busy} onClick={() => void open()}>
                {target === 'new' ? i18n.t('Open the Modeling App: new setup') : target === 'example' ? i18n.t('Open the trainer’s setup') : i18n.t('Open the Modeling App')}
            </button>
            <span className="open-app-status" aria-live="polite">{status}</span>
        </p>
    );
};
