import './stories.css';
import { i18n, rich } from '@learning-material/deck';
import { useState } from 'react';
import { changeIssueUrl, countByStatus, domainTitle, filterStories, JIRA_URL, MARK_TEXT, REPO_URL, STATUS_TEXT, type Story } from './stories';
import { useStories } from './useStories';

/** Story text may mark commands with backticks, as in the YAML; show those as code. */
const WithCode = ({ text }: { text: string }) => (
    <>{text.split('`').map((part, index) => (index % 2 ? <code key={index}>{part}</code> : part))}</>
);

const statusLabel = (status: string) => {
    const label = STATUS_TEXT[status as keyof typeof STATUS_TEXT] as string | undefined;
    return label ? i18n.t(label) : status;
};

export const StatusBadge = ({ status }: { status: string }) => (
    <span className={`story-status story-status-${status}`} title={statusLabel(status)}>{status}</span>
);

/** `primary` and `observed` are shown on a story; the defaults, `secondary` and `plausible`, are not. */
export const MarkBadge = ({ mark }: { mark: string }) => (
    <span className="story-status story-mark" title={MARK_TEXT[mark] ? i18n.t(MARK_TEXT[mark]) : mark}>{mark}</span>
);

const StoryCard = ({ story }: { story: Story }) => (
    <article className="story">
        <header>
            <p className="eyebrow">{story.reader || i18n.t('Reader not named')}</p>
            <span className="story-badges">
                {story.importance === 'primary' && <MarkBadge mark="primary" />}
                {story.need === 'observed' && <MarkBadge mark="observed" />}
                <StatusBadge status={story.status} />
            </span>
        </header>
        <h3><WithCode text={story.goal} /></h3>
        {story.doneWhen.length > 0 && (
            <div className="story-block">
                <p className="story-label">{i18n.t('Done when')}</p>
                <ul>{story.doneWhen.map(item => <li key={item}><WithCode text={item} /></li>)}</ul>
            </div>
        )}
        <div className="story-block">
            <p className="story-label">{i18n.t('Starts at')}</p>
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
                <p className="muted">{i18n.t('Not known yet.')}</p>
            )}
        </div>
        {story.notes && (
            <details className="story-notes">
                <summary>{i18n.t('Notes for the team')}</summary>
                <p><WithCode text={story.notes} /></p>
            </details>
        )}
        <footer>
            <code>{story.id}</code>
            {story.jira.map(key => (
                <a key={key} href={JIRA_URL + key} target="_blank" rel="noreferrer">{key}</a>
            ))}
            <a className="story-change" href={changeIssueUrl(story)} target="_blank" rel="noreferrer">
                {i18n.t('Suggest a change')}
            </a>
        </footer>
    </article>
);

export const StoryBrowser = () => {
    const stories = useStories();
    const [domain, setDomain] = useState<string | null>(null);
    const [status, setStatus] = useState<string | null>(null);
    const [query, setQuery] = useState('');
    const [primary, setPrimary] = useState(false);

    if (stories.state === 'loading') return <p className="muted">{i18n.t('Reading the stories from GitHub…')}</p>;
    if (stories.state === 'error')
        return (
            <div className="callout">
                <p>
                    {rich(i18n.t('Could not read the stories from GitHub ({{message}}). Open them in <link>the repository</link>, or try again.', { message: stories.message }), {
                        link: <a href={REPO_URL} target="_blank" rel="noreferrer" />,
                    })}
                </p>
                <button type="button" className="button" onClick={stories.reload}>
                    {i18n.t('Try again')}
                </button>
            </div>
        );

    const inDomain = filterStories(stories.stories, { domain, status: null, query });
    const shown = filterStories(inDomain, { domain: null, status, query: '', primary });
    return (
        <div className="story-browser">
            <div className="toolbar">
                <div className="segmented" role="group" aria-label={i18n.t('Domain')}>
                    {[null, ...stories.domains].map(item => (
                        <button
                            key={item ?? 'all'}
                            type="button"
                            className={domain === item ? 'segment segment-on' : 'segment'}
                            aria-pressed={domain === item}
                            onClick={() => setDomain(item)}
                        >
                            {item ? i18n.t(domainTitle(item)) : i18n.t('All')}
                        </button>
                    ))}
                </div>
                <input
                    className="story-search"
                    type="search"
                    placeholder={i18n.t('Search readers and goals')}
                    aria-label={i18n.t('Search stories')}
                    value={query}
                    onChange={event => setQuery(event.target.value)}
                />
            </div>
            <div className="chips" role="group" aria-label={i18n.t('Status')}>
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
                <button
                    type="button"
                    className={primary ? 'chip chip-on' : 'chip'}
                    aria-pressed={primary}
                    title={i18n.t(MARK_TEXT.primary)}
                    onClick={() => setPrimary(!primary)}
                >
                    {'primary'} · {inDomain.filter(story => story.importance === 'primary').length}
                </button>
            </div>
            {shown.length ? (
                <div className="story-grid">{shown.map(story => <StoryCard key={story.id} story={story} />)}</div>
            ) : (
                <p className="muted">{i18n.t('No story matches. Clear the search or the filters.')}</p>
            )}
            <p className="note story-source">
                {rich(
                    i18n.t('{{shown}} of {{total}} stories, read from <link>dhis2-chap/user-stories</link> at {{time}}.', {
                        shown: shown.length,
                        total: stories.stories.length,
                        time: stories.loadedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    }),
                    { link: <a href={REPO_URL} target="_blank" rel="noreferrer" /> },
                )}{' '}
                <button type="button" className="link-button" onClick={stories.reload}>
                    {i18n.t('Read again')}
                </button>
                {stories.problems.length > 0 && <> {i18n.t('Not read: {{problems}}.', { problems: stories.problems.join('; ') })}</>}
            </p>
        </div>
    );
};
