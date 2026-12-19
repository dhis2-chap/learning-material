import { mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { checkMetadata, escaperFor, escapeHtml, escapeJson, escapeTs, fill, FIRST_PORT, linkHref, linkLabel, listCollections, listSeries, listTopics, nextPort, packagesImported, providerWithoutFallback, seriesOf, SLUG, splitSeriesText, withoutComments } from './presentations.mjs';

const vocabulary = {
    audience: { 'hmis-staff': 'HMIS staff', trainer: 'Trainers' },
    level: { intro: 'Introductory' },
    delivery: { live: 'Presented live' },
    data: { synthetic: 'Synthetic data' },
    kind: { slides: 'Slides', practice: 'Practice' },
    'topic-status': { active: 'Active' },
    'link-kind': { 'jira-epic': 'Jira epics', doc: 'Documents' },
    'private-links': ['github.com/dhis2-chap/chap-first-brain'],
};
const topic = (slug, extra = {}) => ({ slug, path: `topics/${slug}`, title: 'T', summary: 'S', status: 'active', text: '## What it is\n', links: [], related: [], ...extra });
const series = (slug, extra = {}) => ({ slug, path: `series/${slug}`, title: 'T', summary: 'S', links: [], text: '## Session 1\n', presentations: [], ...extra });
const valid = (slug, extra = {}) => ({
    slug, path: `c/${slug}`, title: 'T', label: 'L', summary: 'S', audience: ['trainer'], level: 'intro',
    duration: 30, delivery: ['live'], data: 'synthetic', port: 5191, ...extra,
});

describe('presentation scripts', () => {
    it('accept lowercase hyphenated slugs only', () => {
        expect(['session-2', 'covariates', 'laos-2026'].every(slug => SLUG.test(slug))).toBe(true);
        expect(['Session-2', 'a--b', '-a', '../x', 'a b'].some(slug => SLUG.test(slug))).toBe(false);
    });

    it('pick the next free port', () => {
        expect(nextPort([])).toBe(FIRST_PORT);
        expect(nextPort([{ port: 5191 }, { port: 5194 }])).toBe(5195);
    });

    it('fill known placeholders and leave others', () => {
        expect(fill('__TITLE__ on __PORT__ and __OTHER__', { TITLE: 'Hi', PORT: '1' })).toBe('Hi on 1 and __OTHER__');
    });

    it('escape values for strings and HTML', () => {
        expect(JSON.parse(`"${escapeJson(`It's "new"`)}"`)).toBe(`It's "new"`);
        expect(escapeTs(`It's "new"`)).toBe(`It\\'s \\"new\\"`);
        expect(escapeHtml('<b> & "x"')).toBe('&lt;b&gt; &amp; &quot;x&quot;');
    });
});

describe('presentation metadata', () => {
    it('accepts metadata that uses the vocabulary', () => {
        expect(checkMetadata([{ presentations: [valid('a'), valid('b', { port: 5192, 'builds-on': ['a'] })] }], vocabulary)).toEqual([]);
    });

    it('takes a kind from the vocabulary, or none for slides', () => {
        expect(checkMetadata([{ presentations: [valid('a', { kind: 'practice' }), valid('b', { port: 5192 })] }], vocabulary)).toEqual([]);
        expect(checkMetadata([{ presentations: [valid('a', { kind: 'exercise' })] }], vocabulary)).toEqual([
            'c/a/presentation.yaml: kind "exercise" is not in vocabulary.yaml',
        ]);
    });

    it('names each problem with its file', () => {
        const problems = checkMetadata(
            [{ presentations: [valid('a', { audience: ['nurse'], level: 'expert', duration: '1 hour', 'builds-on': ['zzz'] })] },
             { presentations: [valid('a')] }],
            vocabulary,
        );
        expect(problems).toEqual(expect.arrayContaining([
            'c/a/presentation.yaml: audience "nurse" is not in vocabulary.yaml',
            'c/a/presentation.yaml: level "expert" is not in vocabulary.yaml',
            'c/a/presentation.yaml: duration is whole minutes, e.g. 60',
            'c/a/presentation.yaml: builds-on "zzz" is not a presentation',
            'c/a/presentation.yaml: slug "a" is used in two collections',
            'dev port 5191 is used twice',
        ]));
    });

    it('needs new material to take its data from Chap, or to say what custom data it uses and who cleared it', () => {
        const rule = { ...vocabulary, data: { ...vocabulary.data, either: 'Either' }, 'before-chap-data': ['old'] };
        const check = item => checkMetadata([{ presentations: [item] }], rule);
        expect(check(valid('old'))).toEqual([]);
        const fromChap = { chapData: true, chapSaved: true, data: 'either' };
        expect(check(valid('new', fromChap))).toEqual([]);
        expect(check(valid('new'))).toEqual([expect.stringContaining('c/new/presentation.yaml: has no src/chap-data.ts')]);
        expect(check(valid('new', { ...fromChap, chapSaved: false }))).toEqual([expect.stringContaining('has no Chap snapshot')]);
        expect(check(valid('new', { ...fromChap, data: 'synthetic' }))).toEqual([expect.stringContaining('says data: synthetic')]);
        expect(check(valid('new', { ...fromChap, synthetic: true }))).toEqual([expect.stringContaining('made-up SYNTHETIC_* data')]);
        expect(check(valid('new', { ...fromChap, noFallback: true }))).toEqual([expect.stringContaining('without fallback')]);
        expect(check(valid('new', { synthetic: true, 'custom-data': 'Made-up district for a quiz, cleared with the trainer team' }))).toEqual([]);
        expect(check(valid('new', { 'custom-data': 'Invented numbers for a quiz, cleared with the trainer team' }))).toEqual([]);
        expect(check(valid('new', { 'custom-data': ' ' }))).toHaveLength(1);
    });

    it('keeps research notes in the research collection, pinned to their code and data', () => {
        const rule = {
            ...vocabulary, data: { ...vocabulary.data, research: 'Research results' }, kind: { ...vocabulary.kind, 'research-note': 'Research note' },
            'research-status': { early: 'Early result' }, 'before-chap-data': [],
        };
        const check = item => checkMetadata([{ presentations: [item] }], rule);
        const research = { status: 'early', version: 2, date: '2026-12-19', code: `https://github.com/dhis2-chap/validation-evaluation/tree/${'a'.repeat(40)}`, data: 'https://chap-sandbox.dhis2.org/research-data/note/v2/' };
        const note = (extra = {}) => valid('note', { path: 'research/note', collection: 'research', kind: 'research-note', data: 'research', research, ...extra });
        expect(check(note())).toEqual([]);
        expect(check(note({ kind: 'slides' }))).toEqual([expect.stringContaining('a research note is in material/research/')]);
        expect(check(valid('elsewhere', { data: 'research', research }))).toEqual([expect.stringContaining('a research note is in material/research/')]);
        expect(check(note({ research: undefined }))).toEqual([expect.stringContaining('needs a research block')]);
        expect(check(note({ research: { ...research, code: 'https://github.com/dhis2-chap/validation-evaluation/tree/main' } }))).toEqual([expect.stringContaining('the code at one commit')]);
        expect(check(note({ research: { ...research, data: 'https://chap-sandbox.dhis2.org/research-data/note/v1/' } }))).toEqual([expect.stringContaining('research-data/note/v2/')]);
        expect(check(note({ research: { ...research, status: 'final', version: 0, date: 'today', data: 'https://chap-sandbox.dhis2.org/research-data/note/v0/' } }))).toEqual([
            expect.stringContaining('research.status'), expect.stringContaining('research.version'), expect.stringContaining('research.date'),
        ]);
        expect(check(note({ synthetic: true }))).toEqual([expect.stringContaining('made-up SYNTHETIC_* data')]);
    });

    it('finds a DataSourceProvider with no fallback, which shows the made-up dataset', () => {
        expect(providerWithoutFallback('wrap: deck => <DataSourceProvider>{deck}</DataSourceProvider>')).toBe(true);
        expect(providerWithoutFallback('<DataSourceProvider fallback={chap.data.dataset}>{deck}</DataSourceProvider>')).toBe(false);
        expect(providerWithoutFallback('<ChapDataProvider data={chap.data}>{deck}</ChapDataProvider>')).toBe(false);
    });

    // The check reads only a presentation's own src, so the shared packages it builds on must not bring the made-up data
    // in behind it: a view takes its data from the presentation instead.
    // Recordings live in git next to the slides that show them, so each one is kept short and compressed: about 20 to
    // 45 seconds of H.264 at 1280x800, no sound. A bigger file is a longer or less compressed clip than a slide needs.
    it('keeps each video in the material under 4 MB', async () => {
        const root = fileURLToPath(new URL('../../material/', import.meta.url));
        const large = [];
        for (const entry of await readdir(root, { withFileTypes: true, recursive: true })) {
            const folder = entry.parentPath ?? entry.path;
            if (!entry.isFile() || !/\.(mp4|webm|mov)$/i.test(entry.name) || /node_modules|dist/.test(folder)) continue;
            const { size } = await stat(join(folder, entry.name));
            if (size > 4 * 1024 * 1024) large.push(`${join(folder, entry.name).slice(root.length)} (${(size / 1024 / 1024).toFixed(1)} MB)`);
        }
        expect(large).toEqual([]);
    });

    it('keeps the made-up SYNTHETIC_* data out of the shared slide, view and deck packages', async () => {
        const root = fileURLToPath(new URL('../../packages/', import.meta.url));
        const users = [];
        for (const name of ['deck', 'slides', 'teaching']) {
            for (const entry of await readdir(join(root, name, 'src'), { withFileTypes: true, recursive: true })) {
                const folder = entry.parentPath ?? entry.path;
                if (!entry.isFile() || !/\.tsx?$/.test(entry.name) || /__tests__/.test(folder)) continue;
                if (/\bSYNTHETIC_[A-Z]+\b/.test(withoutComments(await readFile(join(folder, entry.name), 'utf8')))) users.push(join(name, entry.name));
            }
        }
        expect(users).toEqual([]);
    });

    it('names a package of this repository that a presentation imports without listing it', () => {
        expect(checkMetadata([{ presentations: [valid('a', { undeclared: ['@learning-material/session-1'] })] }], vocabulary))
            .toEqual([expect.stringContaining('c/a/package.json: src imports @learning-material/session-1 but does not list it')]);
    });

    it('finds imports of this repository in code, not in comments', () => {
        const code = withoutComments([
            `import { presentation as old } from '@learning-material/old/slides';`,
            `// import { presentation as session1 } from '@learning-material/session-1/slides';`,
            `/* import { x } from '@learning-material/hidden'; */`,
            `import '@learning-material/styles';`,
            `const later = import('@learning-material/later');`,
        ].join('\n'));
        expect(packagesImported(code)).toEqual(['@learning-material/old', '@learning-material/styles', '@learning-material/later']);
    });

    it('escapes template values for YAML files as JSON strings', () => {
        expect(escaperFor('presentation.yaml')).toBe(escapeJson);
    });
});

describe('topic metadata', () => {
    it('accepts topics that use the vocabulary, and material that points at them', () => {
        const topics = [topic('a', { links: [{ kind: 'jira-epic', key: 'CLIM-1' }, { kind: 'doc', url: 'https://x', title: 'X' }] }), topic('b', { related: ['a'] })];
        expect(checkMetadata([{ presentations: [valid('p', { topics: ['a', 'b'] })] }], vocabulary, topics)).toEqual([]);
    });

    it('names each problem with its file', () => {
        const topics = [
            topic('a', { status: 'hot', text: '', related: ['a', 'zzz'], links: [{ kind: 'jira-epic', key: 'nope' }, { kind: 'doc' }, { kind: 'song', url: 'https://x' }] }),
        ];
        const problems = checkMetadata([{ slug: 'topics', presentations: [valid('p', { topics: ['zzz'] })] }], vocabulary, topics);
        expect(problems).toEqual(expect.arrayContaining([
            'c/p/presentation.yaml: topics "zzz" is not a folder in material/topics',
            '"topics" is reserved for topics: it cannot be a collection or a presentation slug',
            'topics/a/topic.yaml: status "hot" is not in vocabulary.yaml',
            'topics/a/topic.md: needs the text (what it is, why it matters, where we are, how to contribute)',
            'topics/a/topic.yaml: related lists the topic itself',
            'topics/a/topic.yaml: related "zzz" is not a topic',
            'topics/a/topic.yaml: links[0]: a jira-epic link needs a key such as CLIM-1234',
            'topics/a/topic.yaml: links[1]: a doc link needs a url',
            'topics/a/topic.yaml: links[2]: kind "song" is not in vocabulary.yaml',
        ]));
    });

    it('rejects links readers of the site cannot open', () => {
        const topics = [topic('a', { links: [{ kind: 'doc', url: 'https://github.com/dhis2-chap/chap-first-brain/blob/main/x.md' }] })];
        expect(checkMetadata([{ presentations: [] }], vocabulary, topics)).toEqual([
            'topics/a/topic.yaml: links[0]: github.com/dhis2-chap/chap-first-brain is private, readers of the site cannot open it. Copy what they need into topics/a/assets/ or leave it out',
        ]);
    });

    it('needs the topic vocabulary before any topic', () => {
        expect(checkMetadata([{ presentations: [] }], { audience: {}, level: {}, delivery: {}, data: {} }, [topic('a')])).toEqual([
            'vocabulary.yaml needs topic-status and link-kind before topics can be used',
        ]);
    });

    it('resolves Jira links from their key and names links by title, key or url', () => {
        expect(linkHref({ kind: 'jira-epic', key: 'CLIM-7' })).toBe('https://dhis2.atlassian.net/browse/CLIM-7');
        expect(linkHref({ kind: 'doc', url: 'https://x' })).toBe('https://x');
        expect(linkLabel({ kind: 'jira-epic', key: 'CLIM-7', title: 'Seven' })).toBe('Seven');
        expect(linkLabel({ kind: 'jira-epic', key: 'CLIM-7' })).toBe('CLIM-7');
        expect(linkLabel({ kind: 'doc', url: 'https://x' })).toBe('https://x');
    });
});

describe('series metadata', () => {
    it('accepts a series whose text shows material from any collection', () => {
        const all = [series('w', { when: 'Thursdays', links: [{ kind: 'jira-epic', key: 'CLIM-1' }], text: '## Session 1, 12 November 2026\n\n{{material p, q}}\n{{recording https://example.org/video, Recording of Session 1}}\n\n## Session 2\n\nSee [the notes](https://example.org).\n' })];
        const collections = [{ presentations: [valid('p')] }, { presentations: [valid('q', { port: 5192 })] }];
        expect(checkMetadata(collections, vocabulary, [], all)).toEqual([]);
    });

    it('names each problem with its file and line', () => {
        const text = 'Intro\n{{material p, zzz}}\n{{material p}}\n{{material}}\n{{agenda p}}\nSee [notes](https://github.com/dhis2-chap/chap-first-brain/x.md).\n{{recording}}\n{{recording Session 1}}\n{{recording https://github.com/dhis2-chap/chap-first-brain/video.mp4}}\n';
        const all = [series('w', { title: '', when: 3, items: [], links: [{ kind: 'doc' }], text })];
        const problems = checkMetadata([{ slug: 'series', presentations: [valid('p', { series: ['w'] })] }], vocabulary, [], all);
        expect(problems).toEqual(expect.arrayContaining([
            'c/p/presentation.yaml: remove series. A series lists its material in material/series/<slug>/series.md, with a line {{material p}}',
            '"series" is reserved for series: it cannot be a collection or a presentation slug',
            'series/w/series.yaml: needs title',
            'series/w/series.yaml: when is text, e.g. "Thursdays 13:00–14:00 Oslo time, from 12 November 2026"',
            'series/w/series.yaml: items are gone. Put material from elsewhere in series.md as a Markdown link, where it belongs in the series',
            'series/w/series.yaml: links[0]: a doc link needs a url',
            'series/w/series.md:2: "zzz" is not a presentation',
            'series/w/series.md:3: "p" is shown twice in this series',
            'series/w/series.md:4: {{material}} needs at least one presentation slug',
            'series/w/series.md:5: unknown block {{agenda}}. The blocks are {{material <slug>, <slug>}} and {{recording <url>, <title>}}, each on a line of its own',
            'series/w/series.md:7: {{recording}} needs the url of the recording, then a comma and a title if it should have one',
            'series/w/series.md:8: {{recording}} needs the url of the recording, then a comma and a title if it should have one',
            'series/w/series.md:9: github.com/dhis2-chap/chap-first-brain is private, readers of the site cannot open it',
            'series/w/series.md: links to github.com/dhis2-chap/chap-first-brain, which is private: readers of the site cannot open it. Copy what they need into series/w/assets/ or leave it out',
        ]));
        expect(checkMetadata([{ presentations: [valid('p', { series: [] })] }], vocabulary, [], [])).toEqual([]);
    });

    it('needs the page text', () => {
        expect(checkMetadata([{ presentations: [] }], vocabulary, [], [series('w', { text: ' \n' })])).toEqual([
            'series/w/series.md: needs the page: a heading per session with its date, a few lines on it, and {{material <slug>}} where its material goes',
        ]);
    });

    it('splits the text into Markdown and material, in order', () => {
        expect(splitSeriesText('## Session 1\n\nText.\n\n  {{ material a, b }}\n## Session 2\n{{material c}}')).toEqual([
            { kind: 'markdown', text: '## Session 1\n\nText.\n' },
            { kind: 'material', slugs: ['a', 'b'] },
            { kind: 'markdown', text: '## Session 2' },
            { kind: 'material', slugs: ['c'] },
        ]);
        expect(splitSeriesText('Inline {{material a}} is text.')).toEqual([{ kind: 'markdown', text: 'Inline {{material a}} is text.' }]);
    });

    it('splits out a recording, with its title or a plain one', () => {
        expect(splitSeriesText('{{material a}}\n\n{{recording https://example.org/v?x=1, Recording of Session 1, part one}}\nText.\n{{ recording https://example.org/w }}')).toEqual([
            { kind: 'material', slugs: ['a'] },
            { kind: 'recording', url: 'https://example.org/v?x=1', title: 'Recording of Session 1, part one' },
            { kind: 'markdown', text: 'Text.' },
            { kind: 'recording', url: 'https://example.org/w', title: 'Recording of the session' },
        ]);
    });

    it('finds the series a presentation is in', () => {
        const all = [series('w', { presentations: [{ slug: 'p' }] }), series('v')];
        expect(seriesOf({ slug: 'p' }, all).map(item => item.slug)).toEqual(['w']);
        expect(seriesOf({ slug: 'q' }, all)).toEqual([]);
    });
});

describe('topic text', () => {
    it('rejects Markdown links to private places', () => {
        const topics = [topic('a', { text: '## What it is\n\n[Diagram](https://github.com/dhis2-chap/chap-first-brain/x.png)\n' })];
        expect(checkMetadata([{ presentations: [] }], vocabulary, topics)).toEqual([
            'topics/a/topic.md: links to github.com/dhis2-chap/chap-first-brain, which is private: readers of the site cannot open it. Copy what they need into topics/a/assets/ or leave it out',
        ]);
    });
});

describe('collections on disk', () => {
    let root;
    afterAll(() => root && rm(root, { recursive: true, force: true }));
    const put = async (path, text) => {
        await mkdir(join(root, path, '..'), { recursive: true });
        await writeFile(join(root, path), text);
    };

    it('reads collections in order with their presentations, skipping folders without metadata', async () => {
        root = await mkdtemp(join(tmpdir(), 'collections-'));
        await put('material/vocabulary.yaml', 'audience: { trainer: Trainers }\nlevel: { intro: Intro }\ndelivery: { live: Live }\ndata: { synthetic: Synthetic }\n');
        await put('material/b-second/collection.yaml', 'title: Second\norder: 2\n');
        await put('material/a-first/collection.yaml', 'title: First\ndescription: Start here\norder: 1\n');
        await put('material/not-a-collection/readme.txt', '');
        const yaml = port => `title: T\nlabel: L\nsummary: S\naudience: [trainer]\nlevel: intro\nduration: 30\ndelivery: [live]\ndata: synthetic\nport: ${port}\n`;
        await put('material/a-first/session-10/presentation.yaml', yaml(5192));
        await put('material/a-first/session-2/presentation.yaml', yaml(5191));
        await put('material/a-first/session-2/package.json', '{ "name": "@learning-material/session-2" }');
        await put('material/a-first/no-metadata/package.json', '{}');

        const collections = await listCollections(root);
        expect(collections.map(item => [item.slug, item.title])).toEqual([['a-first', 'First'], ['b-second', 'Second']]);
        expect(collections[0].presentations.map(item => item.path)).toEqual(['a-first/session-2', 'a-first/session-10']);
        expect(collections[0].presentations[0].name).toBe('@learning-material/session-2');
        expect(collections.vocabulary.audience.trainer).toBe('Trainers');
        expect(collections.topics).toEqual([]);
        expect(collections.series).toEqual([]);
    });

    it('reads topics with their text and the presentations that point at them', async () => {
        await put('material/vocabulary.yaml', "audience: { trainer: Trainers }\nlevel: { intro: Intro }\ndelivery: { live: Live }\ndata: { synthetic: Synthetic }\ntopic-status: { active: Active }\nlink-kind: { jira-epic: Jira epics }\n");
        await put('material/topics/flow/topic.yaml', 'title: Flow\nsummary: S\nstatus: active\nlinks:\n  - kind: jira-epic\n    key: CLIM-1\n');
        await put('material/topics/flow/topic.md', '## What it is\n\nText.\n');
        await put('material/topics/no-metadata/topic.md', 'ignored');
        await put('material/a-first/session-2/presentation.yaml', "title: T\nlabel: L\nsummary: S\naudience: [trainer]\nlevel: intro\nduration: 30\ndelivery: [live]\ndata: synthetic\nport: 5191\ntopics: [flow]\n");

        const collections = await listCollections(root);
        expect(collections.topics.map(item => item.slug)).toEqual(['flow']);
        expect(collections.topics[0].path).toBe('topics/flow');
        expect(collections.topics[0].text).toContain('Text.');
        expect(collections.topics[0].presentations.map(item => item.slug)).toEqual(['session-2']);
        expect((await listTopics(root)).length).toBe(1);
    });

    it('reads series with their text and the presentations it shows, in the order it shows them', async () => {
        await put('material/series/w/series.yaml', 'title: W\nsummary: S\nwhen: Thursdays\n');
        await put('material/series/w/series.md', '## Session 1\n\n{{material session-10, session-2}}\n\n## Session 2\n\nTo be announced.\n');
        await put('material/series/no-metadata/readme.txt', '');
        const yaml = (label, port) => `title: T\nlabel: ${label}\nsummary: S\naudience: [trainer]\nlevel: intro\nduration: 30\ndelivery: [live]\ndata: synthetic\nport: ${port}\n`;
        await put('material/a-first/session-2/presentation.yaml', yaml('Session 2', 5191));
        await put('material/a-first/session-10/presentation.yaml', yaml('Session 10', 5192));

        const collections = await listCollections(root);
        expect(collections.series.map(item => item.slug)).toEqual(['w']);
        expect(collections.series[0].path).toBe('series/w');
        expect(collections.series[0].presentations.map(item => item.slug)).toEqual(['session-10', 'session-2']);
        expect(collections.series[0].parts.map(part => part.kind)).toEqual(['markdown', 'material', 'markdown']);
        expect((await listSeries(root)).length).toBe(1);
    });
});
