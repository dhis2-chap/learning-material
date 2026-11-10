import './stories.css';
import { useState } from 'react';
import { changeIssueUrl, countByStatus, domainTitle, filterStories, JIRA_URL, REPO_URL, STATUS_TEXT, type Story } from './stories';
import { useStories } from './useStories';

/** Story text may mark commands with backticks, as in the YAML; show those as code. */
const WithCode = ({ text }: { text: string }) => (
    <>{text.split('`').map((part, index) => (index % 2 ? <code key={index}>{part}</code> : part))}</>
);

const statusLabel = (status: string) => STATUS_TEXT[status as keyof typeof STATUS_TEXT] ?? status;

export const StatusBadge = ({ status }: { status: string }) => (
    <span className={`story-status story-status-${status}`} title={statusLabel(status)}>{status}</span>
);

const StoryCard = ({ story }: { story: Story }) => (
    <article className="story">
        <header>
            <p className="eyebrow">{story.reader || 'Reader not named'}</p>
            <StatusBadge status={story.status} />
        </header>
        <h3><WithCode text={story.goal} /></h3>
        {story.doneWhen.length > 0 && (
            <div className="story-block">
                <p className="story-label">Done when</p>
                <ul>{story.doneWhen.map(item => <li key={item}><WithCode text={item} /></li>)}</ul>
            </div>
        )}
        <div className="story-block">
            <p className="story-label">Starts at</p>
            {story.startsAt.length ? (
                <ul className="story-links">
                    {story.startsAt.map(start => (
                        <li key={start.url}>
                            <a href={start.url} target="_blank" rel="noreferrer">
                                {start.repo.split('/')[1]}
                                {start.path && <span className="muted"> / {start.path}</span>}
                            </a>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="muted">Not known yet.</p>
            )}
        </div>
        {story.notes && (
            <details className="story-notes">
                <summary>Notes for the team</summary>
                <p><WithCode text={story.notes} /></p>
            </details>
        )}
        <footer>
            <code>{story.id}</code>
            {story.jira.map(key => (
                <a key={key} href={JIRA_URL + key} target="_blank" rel="noreferrer">{key}</a>
            ))}
            <a className="story-change" href={changeIssueUrl(story)} target="_blank" rel="noreferrer">Suggest a change</a>
        </footer>
    </article>
);

export const StoryBrowser = () => {
    const stories = useStories();
    const [domain, setDomain] = useState<string | null>(null);
    const [status, setStatus] = useState<string | null>(null);
    const [query, setQuery] = useState('');

    if (stories.state === 'loading') return <p className="muted">Reading the stories from GitHub…</p>;
    if (stories.state === 'error')
        return (
            <div className="callout">
                <p>
                    Could not read the stories from GitHub ({stories.message}). Open them in{' '}
                    <a href={REPO_URL} target="_blank" rel="noreferrer">the repository</a>, or try again.
                </p>
                <button type="button" className="button" onClick={stories.reload}>Try again</button>
            </div>
        );

    const inDomain = filterStories(stories.stories, { domain, status: null, query });
    const shown = filterStories(inDomain, { domain: null, status, query: '' });
    return (
        <div className="story-browser">
            <div className="toolbar">
                <div className="segmented" role="group" aria-label="Domain">
                    {[null, ...stories.domains].map(item => (
                        <button
                            key={item ?? 'all'}
                            type="button"
                            className={domain === item ? 'segment segment-on' : 'segment'}
                            aria-pressed={domain === item}
                            onClick={() => setDomain(item)}
                        >
                            {item ? domainTitle(item) : 'All'}
                        </button>
                    ))}
                </div>
                <input
                    className="story-search"
                    type="search"
                    placeholder="Search readers and goals"
                    aria-label="Search stories"
                    value={query}
                    onChange={event => setQuery(event.target.value)}
                />
            </div>
            <div className="chips" role="group" aria-label="Status">
                {countByStatus(inDomain).map(({ status: item, count }) => (
                    <button
                        key={item}
                        type="button"
                        className={status === item ? 'chip chip-on' : 'chip'}
                        aria-pressed={status === item}
                        title={statusLabel(item)}
                        onClick={() => setStatus(status === item ? null : item)}
                    >
                        {item} · {count}
                    </button>
                ))}
            </div>
            {shown.length ? (
                <div className="story-grid">{shown.map(story => <StoryCard key={story.id} story={story} />)}</div>
            ) : (
                <p className="muted">No story matches. Clear the search or pick another status.</p>
            )}
            <p className="note story-source">
                {shown.length} of {stories.stories.length} stories, read from{' '}
                <a href={REPO_URL} target="_blank" rel="noreferrer">dhis2-chap/user-stories</a> at{' '}
                {stories.loadedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.{' '}
                <button type="button" className="link-button" onClick={stories.reload}>Read again</button>
                {stories.problems.length > 0 && <> Not read: {stories.problems.join('; ')}.</>}
            </p>
        </div>
    );
};
