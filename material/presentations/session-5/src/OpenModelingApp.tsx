import { useEffect, useState } from 'react';
import { i18n, QUIZ_API, useExporting } from '@learning-material/deck';
import { type AppTarget, appLink, decisionName, findSetup, sameSite, type Setup, startTarget, TRAINING_DHIS2 } from './appLink';
import { usePracticeLabel } from './label';
import type { ProgressReport } from './progress';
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

/** What the training Chap has under the participant's label; undefined when the check failed. */
const fetchProgress = async (label: string): Promise<ProgressReport | undefined> => {
    try {
        const response = await fetch(`${QUIZ_API}/progress?${new URLSearchParams({ label })}`, { cache: 'no-store' });
        return response.ok ? await response.json() as ProgressReport : undefined;
    } catch {
        return undefined;
    }
};

/**
 * The participant's setup for a step, found by their label in the training Chap: 'none' when the label has no data
 * yet, undefined when the check could not tell (then the button opens the list of setups).
 */
const fetchSetup = async (label: string, step: 'evaluate' | 'model'): Promise<Setup | 'none' | undefined> => {
    const report = await fetchProgress(label);
    if (!report) return undefined;
    return report.datasets.length ? findSetup(report, step) : 'none';
};

/**
 * For Task 1's button: whether the participant's label has data already, checked when the slide shows and again when
 * they come back to this tab from the Modeling App. Then the button opens their setup instead of a new one.
 */
const useProgress = (label: string, check: boolean) => {
    const [report, setReport] = useState<ProgressReport | undefined>(undefined);
    useEffect(() => {
        if (!check) return;
        let current = true;
        // A failed check keeps what the last one found.
        const look = () => void fetchProgress(label).then(found => current && found && setReport(found));
        setReport(undefined);
        look();
        window.addEventListener('focus', look);
        return () => {
            current = false;
            window.removeEventListener('focus', look);
        };
    }, [label, check]);
    return report;
};

/** What a button says. */
const buttonText = (target: AppTarget) => ({
    new: i18n.t('Open the Modeling App: new setup'),
    evaluate: i18n.t('Open your setup: Evaluate'),
    model: i18n.t('Open your setup: Create prediction setup'),
    example: i18n.t('Open the trainer’s setup'),
})[target];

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

/** Where a button leads for this participant: the training DHIS2's login and the address in the Modeling App. */
const resolve = async (target: AppTarget, label: string) => {
    const step = target === 'evaluate' || target === 'model' ? target : undefined;
    const [login, setup] = await Promise.all([fetchLogin(), step ? fetchSetup(label, step) : undefined]);
    const base = login?.url ?? TRAINING_DHIS2;
    return { login, setup, base, url: appLink(base, target, decisionName(label), setup === 'none' ? undefined : setup) };
};

/**
 * Copies a text, also when it is only known after a request: Safari copies only during the click, which a
 * ClipboardItem made from a promise counts as. Resolves to whether it was copied.
 */
const copyLater = async (text: Promise<string>) => {
    try {
        if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
            await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text.then(value => new Blob([value], { type: 'text/plain' })) })]);
            return true;
        }
    } catch {
        // Try the plain way below.
    }
    try {
        await navigator.clipboard.writeText(await text);
        return true;
    } catch {
        return false;
    }
};

/**
 * Signs the participant in to the training DHIS2 with the shared login and opens the Modeling App in a new tab, as
 * chap.dhis2.org's "Try the demo" does. It works where this site and DHIS2 are on the same site (chap-sandbox.dhis2.org
 * and climate.im.dhis2.org); elsewhere, as on localhost, the browser drops DHIS2's cookie and the login is shown instead.
 * "Copy link" copies the same address, for another tab or browser; it does not sign in.
 */
export const OpenModelingApp = ({ target, text }: { target: AppTarget; text?: string }) => {
    const exporting = useExporting();
    const [label] = usePracticeLabel();
    const [status, setStatus] = useState('');
    const [busy, setBusy] = useState(false);
    const decision = decisionName(label);
    const progress = useProgress(label, target === 'new' && !exporting);
    // Task 1's button opens the participant's setup when their label has data already.
    const main = target === 'new' ? startTarget(progress) : target;
    const yours = main !== target;
    const signInText = (login: Login | null) => login
        ? i18n.t('Sign in there with username {{username}} and password {{password}}, then press this button again.', { username: login.username, password: login.password })
        : i18n.t('Sign in there with the login in your invitation, then press this button again.');

    const open = async (to: AppTarget) => {
        // Opened during the click, so pop-up blockers let it through; it moves to the app once signed in.
        const tab = window.open('about:blank', '_blank');
        if (!tab) {
            setStatus(i18n.t('Your browser blocked the new tab. Allow pop-ups for this site and try again, or copy the link.'));
            return;
        }
        showSigningIn(tab);
        // Copied too, in case a Modeling App does not fill in the name from the link.
        if (to === 'new') void navigator.clipboard?.writeText(decision).catch(() => undefined);
        setBusy(true);
        setStatus(i18n.t('Signing you in…'));
        const { login, setup, base, url } = await resolve(to, label);
        const signedIn = login && sameSite(window.location.hostname, new URL(base).hostname) ? await signIn(login) : false;
        const opened = to === 'new'
            ? i18n.t('Opened in a new tab, with “Decision to support” filled in as “{{decision}}”.', { decision })
            : setup === 'none'
                ? i18n.t('Nothing under {{label}} yet, so the list of setups opened in a new tab. Start with Task 1.', { label })
                : i18n.t('Opened in a new tab.');
        setStatus(signedIn ? opened : signInText(login));
        tab.location.href = url;
        setBusy(false);
    };

    const copy = async () => {
        const link = resolve(main, label);
        const copied = await copyLater(link.then(({ url }) => url));
        const { login, url } = await link;
        const hint = login
            ? i18n.t('If DHIS2 asks you to sign in, use username {{username}} and password {{password}}.', { username: login.username, password: login.password })
            : i18n.t('If DHIS2 asks you to sign in, use the login in your invitation.');
        // The address is not put into a translated text, which would escape its “&”.
        setStatus(copied
            ? `${i18n.t('Link copied. Paste it in the address bar of a new tab.')} ${hint}`
            : `${i18n.t('Could not copy. Copy this link yourself:')} ${url} ${hint}`);
    };

    const shown = yours ? i18n.t('Open your setup') : text ?? buttonText(target);
    if (exporting) {
        return <p className="open-app"><span className="button button-primary">{shown}</span></p>;
    }
    return (
        <p className="open-app">
            <button type="button" className="button button-primary" disabled={busy} onClick={() => void open(main)}>
                {shown}
            </button>
            <button type="button" className="button" onClick={() => void copy()}>{i18n.t('Copy link')}</button>
            {yours && (
                <button type="button" className="button" disabled={busy} onClick={() => void open('new')}>{i18n.t('Start a new setup instead')}</button>
            )}
            <span className="open-app-status" aria-live="polite">
                {status || (yours ? i18n.t('{{label}} has data already, so this opens your setup at Evaluate.', { label }) : '')}
            </span>
        </p>
    );
};
