import './stories.css';
import { i18n, rich } from '@learning-material/deck';
import { useState } from 'react';
import { domainTitle, editFileUrl, KNOWN_FILES, proposalIssueUrl, proposalYaml, REPO_URL, type Proposal } from './stories';
import { useStories } from './useStories';

const EMPTY: Proposal = { domain: 'modeling-app', reader: '', goal: '', doneWhen: '', why: '' };

/** A form for a new story. It writes nothing itself: it opens a GitHub issue with the story in it, or gives the YAML for a pull request. */
export const ProposeStory = () => {
    const stories = useStories();
    const domains = stories.state === 'ready' ? stories.domains : KNOWN_FILES.map(file => file.replace(/\.yaml$/, ''));
    const [proposal, setProposal] = useState<Proposal>(EMPTY);
    const [copied, setCopied] = useState(false);
    const set = (field: keyof Proposal) => (event: { target: { value: string } }) => {
        setCopied(false);
        setProposal({ ...proposal, [field]: event.target.value });
    };
    const ready = proposal.reader.trim() && proposal.goal.trim() && proposal.why.trim();
    const yaml = proposalYaml(proposal);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(yaml);
            setCopied(true);
        } catch {
            setCopied(false);
        }
    };

    return (
        <div className="propose">
            <form className="propose-form" onSubmit={event => event.preventDefault()}>
                <label className="field">
                    <span className="field-label">{i18n.t('Who is the reader?')}</span>
                    <span className="field-help">{i18n.t('In a few words, such as “district health officer” or “data manager”.')}</span>
                    <input type="text" value={proposal.reader} onChange={set('reader')} />
                </label>
                <label className="field">
                    <span className="field-label">{i18n.t('What do they need to be able to do?')}</span>
                    <span className="field-help">{i18n.t('One sentence. If it needs two, it is two stories.')}</span>
                    <textarea rows={2} value={proposal.goal} onChange={set('goal')} />
                </label>
                <label className="field">
                    <span className="field-label">{i18n.t('Who asked for it, and why?')}</span>
                    <span className="field-help">{i18n.t('Where the need came from: a workshop, a country, a support question. No personal names.')}</span>
                    <textarea rows={2} value={proposal.why} onChange={set('why')} />
                </label>
                <label className="field">
                    <span className="field-label">{i18n.t('Done when (optional)')}</span>
                    <span className="field-help">{i18n.t('What someone can check once the reader has got there. One per line.')}</span>
                    <textarea rows={2} value={proposal.doneWhen} onChange={set('doneWhen')} />
                </label>
                <label className="field">
                    <span className="field-label">{i18n.t('Domain')}</span>
                    <select value={proposal.domain} onChange={set('domain')}>
                        {domains.map(domain => (
                            <option key={domain} value={domain}>
                                {i18n.t(domainTitle(domain))}
                                {' ('}
                                {domain}
                                {'.yaml)'}
                            </option>
                        ))}
                    </select>
                </label>
            </form>
            <div className="propose-result">
                <p className="story-label">{i18n.t('Your story')}</p>
                <pre className="propose-yaml">{yaml}</pre>
                <div className="propose-actions">
                    {ready ? (
                        <a className="button button-primary" href={proposalIssueUrl(proposal)} target="_blank" rel="noreferrer">
                            {i18n.t('Send as a GitHub issue')}
                        </a>
                    ) : (
                        <button type="button" className="button button-primary" disabled>
                            {i18n.t('Send as a GitHub issue')}
                        </button>
                    )}
                    <button type="button" className="button" onClick={copy}>{copied ? i18n.t('Copied') : i18n.t('Copy the YAML')}</button>
                </div>
                <p className="note">
                    {rich(
                        i18n.t(
                            'The issue opens on GitHub, filled in, for you to check and submit; you need a GitHub account. To make a pull request instead, copy the YAML, check the <code>id</code> (it can never be reused) and add it to <file>{{domain}}.yaml</file>. The team goes through proposals at its team meeting. For an idea that is not a story yet, <issue>open an issue</issue> in your own words.',
                            { domain: proposal.domain },
                        ),
                        {
                            file: <a href={editFileUrl(proposal.domain)} target="_blank" rel="noreferrer" />,
                            issue: <a href={`${REPO_URL}/issues/new`} target="_blank" rel="noreferrer" />,
                        },
                    )}
                </p>
            </div>
        </div>
    );
};
