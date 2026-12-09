import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { changeIssueUrl, countByStatus, domainTitle, filterStories, parseStoryFile, proposalId, proposalIssueUrl, proposalYaml, sortFiles, yamlFiles } from '../stories';

const FILE = `
# A comment, as at the top of every file.
- id: newcomer-first-eval
  reader: newcomer model developer
  goal: get a first model running and evaluated with \`chap eval\`
  status: current
  starts_at:
    - repo: dhis2-chap/chap-core
      path: docs/external_models/newcomer.md
  jira: [CLIM-374]

- id: decision-maker-act-on-prediction
  reader: decision maker
  goal: see this period's prediction for my area
  status: planned
  need: observed
  importance: primary
  starts_at: []
  done_when:
    - the prediction is on a dashboard
  notes: >-
    Where this person works is open.

- id: half-written
  reader: someone
`;

describe('parseStoryFile', () => {
    const stories = parseStoryFile(FILE, 'cross-domain.yaml');

    it('reads every story with an id and a goal, and skips the rest', () => {
        expect(stories.map(story => story.id)).toEqual(['newcomer-first-eval', 'decision-maker-act-on-prediction']);
    });

    it('keeps the fields, links the starting pages and fills in the optional ones', () => {
        expect(stories[0]).toEqual({
            id: 'newcomer-first-eval',
            domain: 'cross-domain',
            reader: 'newcomer model developer',
            goal: 'get a first model running and evaluated with `chap eval`',
            status: 'current',
            need: 'plausible',
            importance: 'secondary',
            startsAt: [
                {
                    repo: 'dhis2-chap/chap-core',
                    path: 'docs/external_models/newcomer.md',
                    url: 'https://github.com/dhis2-chap/chap-core/blob/HEAD/docs/external_models/newcomer.md',
                },
            ],
            doneWhen: [],
            jira: ['CLIM-374'],
            notes: '',
        });
        expect(stories[1]).toMatchObject({ need: 'observed', importance: 'primary' });
        expect(stories[1].doneWhen).toEqual(['the prediction is on a dashboard']);
        expect(stories[1].notes).toBe('Where this person works is open.');
        expect(stories[1].startsAt).toEqual([]);
    });

    it('reads an empty file as no stories', () => {
        expect(parseStoryFile('# nothing yet\n', 'new.yaml')).toEqual([]);
    });
});

describe('filtering and counting', () => {
    const stories = parseStoryFile(FILE, 'cross-domain.yaml');

    it('filters on domain, status and every word of the search', () => {
        expect(filterStories(stories, { domain: null, status: 'planned', query: '' })).toHaveLength(1);
        expect(filterStories(stories, { domain: null, status: null, query: '', primary: true }).map(story => story.id)).toEqual([
            'decision-maker-act-on-prediction',
        ]);
        expect(filterStories(stories, { domain: 'modeling', status: null, query: '' })).toHaveLength(0);
        expect(filterStories(stories, { domain: null, status: null, query: 'CHAP eval' }).map(story => story.id)).toEqual([
            'newcomer-first-eval',
        ]);
        expect(filterStories(stories, { domain: null, status: null, query: 'dashboard' })).toHaveLength(1);
    });

    it('counts the three statuses in order, including those with none', () => {
        expect(countByStatus(stories)).toEqual([
            { status: 'current', count: 1 },
            { status: 'planned', count: 1 },
            { status: 'proposed', count: 0 },
        ]);
    });
});

describe('files and names', () => {
    it('picks the YAML files from a GitHub contents listing', () => {
        const listing = [
            { name: 'README.md', type: 'file' },
            { name: 'modeling.yaml', type: 'file' },
            { name: 'docs', type: 'dir' },
            { name: 'new-domain.yml', type: 'file' },
        ];
        expect(yamlFiles(listing)).toEqual(['modeling.yaml', 'new-domain.yml']);
        expect(yamlFiles({ message: 'API rate limit exceeded' })).toEqual([]);
    });

    it('orders the files as the README does, new ones last', () => {
        expect(sortFiles(['climate-data.yaml', 'zebra.yaml', 'cross-domain.yaml', 'apple.yaml', 'modeling.yaml'])).toEqual([
            'modeling.yaml',
            'climate-data.yaml',
            'cross-domain.yaml',
            'apple.yaml',
            'zebra.yaml',
        ]);
    });

    it('names known domains and makes a name for new files', () => {
        expect(domainTitle('modeling-app')).toBe('Modeling App');
        expect(domainTitle('health-facilities')).toBe('Health facilities');
    });
});

describe('proposals', () => {
    const proposal = {
        domain: 'modeling-app',
        reader: 'district health officer',
        goal: 'see which districts are likely to have more cases next month',
        doneWhen: '- the prediction is on my dashboard\n\n* I know how sure it is',
        why: 'Asked for at a workshop: officers plan stock a month ahead.',
    };

    it('makes a kebab-case id from the reader and the goal', () => {
        expect(proposalId(proposal)).toBe('district-health-officer-see-which');
    });

    it('writes a proposed story the files can take as it is, and parse back', () => {
        const yaml = proposalYaml(proposal);
        const [story] = parseStoryFile(yaml, 'modeling-app.yaml');
        expect(story).toMatchObject({
            id: 'district-health-officer-see-which',
            status: 'proposed',
            goal: proposal.goal,
            doneWhen: ['the prediction is on my dashboard', 'I know how sure it is'],
            notes: proposal.why,
        });
        expect(parse(yaml)[0]).not.toHaveProperty('starts_at');
    });

    it('puts the proposal in a new issue on the user-stories repository', () => {
        const url = new URL(proposalIssueUrl(proposal));
        expect(url.origin + url.pathname).toBe('https://github.com/dhis2-chap/user-stories/issues/new');
        expect(url.searchParams.get('title')).toBe(`Proposed story: district health officer wants to ${proposal.goal}`);
        expect(url.searchParams.get('body')).toContain('status: proposed');
        expect(url.searchParams.get('body')).toContain('`modeling-app.yaml`');
    });

    it('opens an issue about one story', () => {
        const [story] = parseStoryFile(FILE, 'cross-domain.yaml');
        const url = new URL(changeIssueUrl(story));
        expect(url.searchParams.get('title')).toBe('Story newcomer-first-eval: ');
        expect(url.searchParams.get('body')).toContain('`newcomer-first-eval` in `cross-domain.yaml`');
    });
});
