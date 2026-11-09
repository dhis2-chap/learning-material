import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { checkMetadata, escaperFor, escapeHtml, escapeJson, escapeTs, fill, FIRST_PORT, listCollections, nextPort, SLUG } from './presentations.mjs';

const vocabulary = {
    audience: { 'hmis-staff': 'HMIS staff', trainer: 'Trainers' },
    level: { intro: 'Introductory' },
    delivery: { live: 'Presented live' },
    data: { synthetic: 'Synthetic data' },
};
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

    it('escapes template values for YAML files as JSON strings', () => {
        expect(escaperFor('presentation.yaml')).toBe(escapeJson);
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
        await put('presentations/vocabulary.yaml', 'audience: { trainer: Trainers }\nlevel: { intro: Intro }\ndelivery: { live: Live }\ndata: { synthetic: Synthetic }\n');
        await put('presentations/b-second/collection.yaml', 'title: Second\norder: 2\n');
        await put('presentations/a-first/collection.yaml', 'title: First\ndescription: Start here\norder: 1\n');
        await put('presentations/not-a-collection/readme.txt', '');
        const yaml = port => `title: T\nlabel: L\nsummary: S\naudience: [trainer]\nlevel: intro\nduration: 30\ndelivery: [live]\ndata: synthetic\nport: ${port}\n`;
        await put('presentations/a-first/session-10/presentation.yaml', yaml(5192));
        await put('presentations/a-first/session-2/presentation.yaml', yaml(5191));
        await put('presentations/a-first/session-2/package.json', '{ "name": "@learning-material/session-2" }');
        await put('presentations/a-first/no-metadata/package.json', '{}');

        const collections = await listCollections(root);
        expect(collections.map(item => [item.slug, item.title])).toEqual([['a-first', 'First'], ['b-second', 'Second']]);
        expect(collections[0].presentations.map(item => item.path)).toEqual(['a-first/session-2', 'a-first/session-10']);
        expect(collections[0].presentations[0].name).toBe('@learning-material/session-2');
        expect(collections.vocabulary.audience.trainer).toBe('Trainers');
    });
});
