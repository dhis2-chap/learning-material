import { parse, stringify } from 'yaml';
import { N_ } from '@learning-material/deck/i18n';

/**
 * The user stories in github.com/dhis2-chap/user-stories: one YAML file per domain, each a list of stories (format in
 * its README). The page reads them from GitHub when it opens, so it shows the stories as they are on `main` now.
 */
export const REPO = 'dhis2-chap/user-stories';
export const REPO_URL = `https://github.com/${REPO}`;
export const JIRA_URL = 'https://dhis2.atlassian.net/browse/';

/** Used when the GitHub API cannot list the files (it allows 60 requests an hour per address without a token). */
export const KNOWN_FILES = ['modeling.yaml', 'modeling-app.yaml', 'climate-data.yaml', 'cross-domain.yaml'];

export const STATUSES = ['current', 'planned', 'proposed'] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_TEXT: Record<Status, string> = {
    current: N_('We mean to support this today'),
    planned: N_('We think we will support this'),
    proposed: N_('The author is unsure and wants someone else to look at it'),
};

/** How sure we are that someone needs the story (`need`), and how much it matters (`importance`). */
export const MARK_TEXT: Record<string, string> = {
    observed: N_('We have seen someone who needs this'),
    plausible: N_('We believe someone needs this'),
    primary: N_('One of the few stories that matter most; tools check these'),
    secondary: N_('A small group of users, or a side path'),
};

export interface StartsAt {
    repo: string;
    path: string;
    url: string;
}

export interface Story {
    id: string;
    /** The file it comes from, without `.yaml`: the domain. */
    domain: string;
    reader: string;
    goal: string;
    /** Anything other than the three statuses in the README is shown as written. */
    status: Status | string;
    /** `plausible` unless the file says `observed`. */
    need: string;
    /** `secondary` unless the file says `primary`. */
    importance: string;
    startsAt: StartsAt[];
    doneWhen: string[];
    jira: string[];
    notes: string;
}

const DOMAIN_TITLES: Record<string, string> = {
    modeling: N_('Modeling platform'),
    'modeling-app': N_('Modeling App'),
    'climate-data': N_('Climate data'),
    'cross-domain': N_('Across domains'),
};

/** `modeling-app` → "Modeling App" (in English: translate it where it is shown); a file added later gets its name with the
 * first letter capitalised. */
export const domainTitle = (domain: string): string =>
    DOMAIN_TITLES[domain] ?? (domain.charAt(0).toUpperCase() + domain.slice(1)).replace(/-/g, ' ');

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : value == null ? '' : String(value));

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : value == null ? [] : [value]);

/** A link to the page on the default branch; GitHub redirects `blob` to `tree` for a folder. */
export const startsAtUrl = (repo: string, path: string): string =>
    path ? `https://github.com/${repo}/blob/HEAD/${path.replace(/^\/+/, '')}` : `https://github.com/${repo}`;

/** Parses one file. Entries without an id or a goal are skipped, so one half-written story does not hide the rest. */
export const parseStoryFile = (source: string, file: string): Story[] => {
    const domain = file.replace(/\.ya?ml$/, '');
    const parsed: unknown = parse(source);
    return list(parsed).flatMap(entry => {
        if (!entry || typeof entry !== 'object') return [];
        const raw = entry as Record<string, unknown>;
        const id = text(raw.id);
        const goal = text(raw.goal);
        if (!id || !goal) return [];
        return [
            {
                id,
                domain,
                reader: text(raw.reader),
                goal,
                status: text(raw.status) || 'proposed',
                need: text(raw.need) || 'plausible',
                importance: text(raw.importance) || 'secondary',
                startsAt: list(raw.starts_at).flatMap(item => {
                    if (!item || typeof item !== 'object') return [];
                    const { repo, path } = item as Record<string, unknown>;
                    if (!text(repo)) return [];
                    return [{ repo: text(repo), path: text(path), url: startsAtUrl(text(repo), text(path)) }];
                }),
                doneWhen: list(raw.done_when).map(text).filter(Boolean),
                jira: list(raw.jira).map(text).filter(Boolean),
                notes: text(raw.notes),
            },
        ];
    });
};

export interface StoryFilter {
    domain: string | null;
    status: string | null;
    query: string;
    /** Only the primary stories. */
    primary?: boolean;
}

export const filterStories = (stories: Story[], { domain, status, query, primary }: StoryFilter): Story[] => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return stories.filter(story => {
        if (domain && story.domain !== domain) return false;
        if (status && story.status !== status) return false;
        if (primary && story.importance !== 'primary') return false;
        const haystack = [story.id, story.reader, story.goal, story.notes, ...story.doneWhen, ...story.jira].join(' ').toLowerCase();
        return words.every(word => haystack.includes(word));
    });
};

/** How many stories have each status, in the README's order, then any other status. */
export const countByStatus = (stories: Story[]): { status: string; count: number }[] => {
    const counts = new Map<string, number>(STATUSES.map(status => [status, 0]));
    for (const story of stories) counts.set(story.status, (counts.get(story.status) ?? 0) + 1);
    return [...counts].map(([status, count]) => ({ status, count }));
};

/** The README's order first, then files added later by name. */
export const sortFiles = (files: string[]): string[] =>
    [...files].sort((a, b) => {
        const rank = (file: string) => (KNOWN_FILES.includes(file) ? KNOWN_FILES.indexOf(file) : KNOWN_FILES.length);
        return rank(a) - rank(b) || a.localeCompare(b);
    });

/** The YAML files at the top of the repository, from the GitHub contents API. */
export const yamlFiles = (listing: unknown): string[] =>
    list(listing)
        .flatMap(item => (item && typeof item === 'object' ? [item as Record<string, unknown>] : []))
        .filter(item => item.type === 'file' && /\.ya?ml$/.test(text(item.name)))
        .map(item => text(item.name))
        .sort();

/** What someone fills in to propose a story. The README asks for a reader, one goal and who asked for it and why. */
export interface Proposal {
    domain: string;
    reader: string;
    goal: string;
    doneWhen: string;
    why: string;
}

/** A kebab-case id from the reader and the goal, for the person to adjust. */
export const proposalId = ({ reader, goal }: Pick<Proposal, 'reader' | 'goal'>): string =>
    `${reader} ${goal}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
        .split(' ')
        .filter(word => word.length > 2 && !['the', 'and', 'for', 'with', 'that', 'can', 'want'].includes(word))
        .slice(0, 5)
        .join('-');

/** The story as it would be added to the domain's file, with `status: proposed`. */
export const proposalYaml = (proposal: Proposal): string => {
    const doneWhen = proposal.doneWhen
        .split('\n')
        .map(line => line.replace(/^[-*\s]+/, '').trim())
        .filter(Boolean);
    const story: Record<string, unknown> = {
        id: proposalId(proposal) || 'new-story',
        reader: proposal.reader.trim(),
        goal: proposal.goal.trim(),
        status: 'proposed',
        ...(doneWhen.length ? { done_when: doneWhen } : {}),
        notes: proposal.why.trim(),
    };
    return stringify([story], { lineWidth: 100 });
};

const newIssue = (title: string, body: string): string =>
    `${REPO_URL}/issues/new?${new URLSearchParams({ title, body }).toString()}`;

/** A new issue with the proposal in the body, for someone on the team to add to the file. */
export const proposalIssueUrl = (proposal: Proposal): string =>
    newIssue(
        `Proposed story: ${proposal.reader.trim() || 'someone'} wants to ${proposal.goal.trim() || '…'}`,
        [
            `For \`${proposal.domain}.yaml\`. Sent from the user stories guide in the Chap learning material.`,
            '',
            '```yaml',
            proposalYaml(proposal).trimEnd(),
            '```',
        ].join('\n'),
    );

/** A new issue about one story, for a question or a suggested change. */
export const changeIssueUrl = (story: Story): string =>
    newIssue(
        `Story ${story.id}: `,
        [`About \`${story.id}\` in \`${story.domain}.yaml\`:`, '', `> ${story.reader}: ${story.goal}`, '', 'What should change, and why:', ''].join('\n'),
    );

/** GitHub's editor for the domain's file. People who cannot push get a fork and a pull request. */
export const editFileUrl = (domain: string): string => `${REPO_URL}/edit/main/${domain}.yaml`;
