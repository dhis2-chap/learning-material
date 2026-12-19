// Helpers shared by the scripts: find collections, presentations, topics and series, read their metadata, fill the templates.
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'yaml';

export const FIRST_PORT = 5191;
export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const JIRA_BROWSE = 'https://dhis2.atlassian.net/browse/';
const JIRA_KEY = /^[A-Z][A-Z0-9]+-[0-9]+$/;
/** The folder under material/ that holds topics, and the site path they are served at. Not a collection. */
export const TOPICS = 'topics';
/** The folder under material/ that holds series, and the site path they are served at. Not a collection. */
export const SERIES = 'series';
/** The collection of research notes, the only one whose material is `kind: research-note` with `data: research`. */
export const RESEARCH = 'research';
/** Where a research note's data is published, one folder per note and version: `<RESEARCH_DATA><slug>/v<version>/`. */
export const RESEARCH_DATA = 'https://chap-sandbox.dhis2.org/research-data/';
const PINNED_CODE = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/tree\/[0-9a-f]{40}(\/.*)?$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Presentations are grouped in collections: `material/<collection>/<slug>/`. A collection folder holds
 * `collection.yaml` (title, description, order) and one folder per presentation with `presentation.yaml`.
 * Slugs are unique across collections. The result also carries `vocabulary`, `topics` (see `listTopics`) and
 * `series` (see `listSeries`). Throws when any metadata breaks `material/vocabulary.yaml`.
 */
export async function listCollections(root) {
    const folder = join(root, 'material');
    const vocabulary = await readYaml(join(folder, 'vocabulary.yaml'));
    if (!vocabulary) throw new Error('material/vocabulary.yaml is missing');
    const collections = [];
    for (const entry of await sortedFolders(folder)) {
        const meta = await readYaml(join(folder, entry, 'collection.yaml'));
        if (!meta) continue;
        const presentations = [];
        for (const slug of await sortedFolders(join(folder, entry))) {
            const metadata = await readYaml(join(folder, entry, slug, 'presentation.yaml'));
            if (!metadata) continue;
            const manifest = await readJson(join(folder, entry, slug, 'package.json'));
            const src = join(folder, entry, slug, 'src');
            const chapData = existsSync(join(src, 'chap-data.ts'));
            // Where its numbers come from: a snapshot saved from a Chap server, and any import of the made-up data.
            const chapSaved = Boolean((await readJson(join(src, 'data/chap.json')))?.taken?.server);
            const { synthetic, noFallback, imports } = await scanSource(src);
            // Packages of this repository it imports without listing them in package.json, so they would not resolve.
            const declared = { ...manifest?.dependencies, ...manifest?.devDependencies };
            const undeclared = imports.filter(name => !(name in declared));
            presentations.push({ ...metadata, slug, collection: entry, path: `${entry}/${slug}`, name: manifest?.name, chapData, chapSaved, synthetic, noFallback, undeclared });
        }
        collections.push({ slug: entry, title: meta.title ?? entry, description: meta.description ?? '', order: meta.order, presentations });
    }
    collections.sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || compareNames(a.slug, b.slug));
    const all = collections.flatMap(collection => collection.presentations);
    const topics = await listTopics(root, all);
    const series = await listSeries(root, all);
    const problems = checkMetadata(collections, vocabulary, topics, series);
    if (problems.length) throw new Error(`Presentation metadata:\n  ${problems.join('\n  ')}`);
    return Object.assign(collections, { vocabulary, topics, series });
}

/** Every presentation in every collection, collections in order and presentations in folder order. */
export const listPresentations = async root => (await listCollections(root)).flatMap(collection => collection.presentations);

/**
 * A topic is a hub for one thing the team works on (a subdomain, a change under way). `material/topics/<slug>/`
 * holds `topic.yaml` (summary, status, links to what lives elsewhere: Jira epics, slides, documents, code),
 * `topic.md` (a short text) and, if needed, `assets/` (images the text shows). A topic owns nothing else: material points at it with `topics: [slug]` in its
 * presentation.yaml, and the topic lists that material by reverse lookup, so a topic never has to be updated when
 * material is added.
 */
export async function listTopics(root, presentations = []) {
    const folder = join(root, 'material', TOPICS);
    const topics = [];
    for (const slug of await sortedFolders(folder)) {
        const meta = await readYaml(join(folder, slug, 'topic.yaml'));
        if (!meta) continue;
        const text = (await readText(join(folder, slug, 'topic.md'))) ?? '';
        topics.push({
            ...meta,
            slug,
            path: `${TOPICS}/${slug}`,
            text,
            links: meta.links ?? [],
            related: meta.related ?? [],
            presentations: presentations.filter(item => (item.topics ?? []).includes(slug)),
        });
    }
    return topics;
}

/** A line in series.md that shows material from this repo as cards: `{{material session-1, session-1-practice}}`. */
export const MATERIAL_LINE = /^[ \t]*\{\{\s*material\b([^}]*)\}\}[ \t]*$/;
/**
 * A line in series.md that shows a recording kept elsewhere as a card: `{{recording <url>, Recording of Session 1}}`.
 * The title is optional. Right after a `{{material …}}` line, the card joins that row of cards.
 */
export const RECORDING_LINE = /^[ \t]*\{\{\s*recording\b([^}]*)\}\}[ \t]*$/;
const RECORDING_TITLE = 'Recording of the session';
/** The url and the title of a recording line: everything up to the first comma, and what follows it. */
const recordingOf = body => {
    const [url, ...title] = body.split(',');
    return { url: url.trim(), title: title.join(',').trim() || RECORDING_TITLE };
};
const ANY_BLOCK = /^[ \t]*\{\{\s*([^\s}]*)/;

/**
 * Splits a series' text into Markdown, material blocks and recording blocks, in order. A material block is a line of
 * its own, `{{material slug, slug}}`, and stands where the series page shows those presentations as cards; a
 * recording block, `{{recording url, title}}`, where it shows a card that opens the recording.
 */
export function splitSeriesText(text) {
    const parts = [];
    let markdown = [];
    const flush = () => {
        if (markdown.join('').trim()) parts.push({ kind: 'markdown', text: markdown.join('\n') });
        markdown = [];
    };
    for (const line of text.split('\n')) {
        const match = MATERIAL_LINE.exec(line);
        const recording = RECORDING_LINE.exec(line);
        if (!match && !recording) {
            markdown.push(line);
            continue;
        }
        flush();
        if (recording) parts.push({ kind: 'recording', ...recordingOf(recording[1]) });
        else parts.push({ kind: 'material', slugs: match[1].split(',').map(slug => slug.trim()).filter(Boolean) });
    }
    flush();
    return parts;
}

/**
 * A series is material taken together, such as a webinar series or a workshop. `material/series/<slug>/` holds
 * `series.yaml` (title, summary, when it runs, links such as a sign-up page or the Jira epic), `series.md` (the page:
 * a heading per session with its date, a few lines on it, what to have done first) and, if needed, `assets/`.
 * Unlike a topic, a series owns its list: `series.md` says what is in it, and in which order, with lines such as
 * `{{material session-1, session-1-practice}}` where the cards go. A recording kept elsewhere gets a card of its own
 * with `{{recording <url>, <title>}}`; other material from elsewhere (a document) is a plain Markdown link in the text.
 */
export async function listSeries(root, presentations = []) {
    const folder = join(root, 'material', SERIES);
    const series = [];
    for (const slug of await sortedFolders(folder)) {
        const meta = await readYaml(join(folder, slug, 'series.yaml'));
        if (!meta) continue;
        const text = (await readText(join(folder, slug, 'series.md'))) ?? '';
        const parts = splitSeriesText(text);
        const named = parts.filter(part => part.kind === 'material').flatMap(part => part.slugs);
        series.push({
            ...meta,
            slug,
            path: `${SERIES}/${slug}`,
            text,
            parts,
            links: meta.links ?? [],
            // The presentations the text shows, in the order it shows them.
            presentations: [...new Set(named)].map(name => presentations.find(item => item.slug === name)).filter(Boolean),
        });
    }
    series.sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || compareNames(a.slug, b.slug));
    return series;
}

/** The series a presentation is in: the ones whose text shows it. */
export const seriesOf = (item, series = []) => series.filter(entry => entry.presentations.some(other => other.slug === item.slug));

/** Where a topic link goes: Jira links are written as keys, everything else as a URL. */
export const linkHref = link => (link.kind?.startsWith('jira-') ? `${JIRA_BROWSE}${link.key}` : link.url);
/** What a topic link is called on the page. */
export const linkLabel = link => link.title ?? link.key ?? link.url;

/** What is wrong with a list of links (a topic's or a series'), one line per problem. `copyTo` says where private material could go instead. */
function checkLinks(at, links, vocabulary, copyTo) {
    const problems = [];
    if (!Array.isArray(links)) return [`${at}: links is a list`];
    links.forEach((link, index) => {
        const here = `${at}: links[${index}]`;
        if (!link || typeof link !== 'object') return problems.push(`${here}: needs kind and url (or key for Jira)`);
        if (!(link.kind in vocabulary['link-kind'])) problems.push(`${here}: kind "${link.kind}" is not in vocabulary.yaml`);
        else if (link.kind.startsWith('jira-')) {
            if (!JIRA_KEY.test(link.key ?? '')) problems.push(`${here}: a ${link.kind} link needs a key such as CLIM-1234`);
        } else if (!/^https?:\/\//.test(link.url ?? '')) problems.push(`${here}: a ${link.kind} link needs a url`);
        else {
            const bare = link.url.replace(/^https?:\/\//, '');
            const closed = (vocabulary['private-links'] ?? []).find(prefix => bare.startsWith(prefix));
            if (closed) problems.push(`${here}: ${closed} is private, readers of the site cannot open it. Copy what they need into ${copyTo} or leave it out`);
        }
        if (link.title !== undefined && typeof link.title !== 'string') problems.push(`${here}: title is text`);
    });
    return problems;
}

/** Markdown links in a topic's or a series' text that point at private places, one line per link. */
function checkTextLinks(at, text, vocabulary, copyTo) {
    const problems = [];
    for (const [, url] of text.matchAll(/\]\(\s*<?(https?:\/\/[^)\s>]+)/g)) {
        const bare = url.replace(/^https?:\/\//, '');
        const closed = (vocabulary['private-links'] ?? []).find(prefix => bare.startsWith(prefix));
        if (closed) problems.push(`${at}: links to ${closed}, which is private: readers of the site cannot open it. Copy what they need into ${copyTo} or leave it out`);
    }
    return problems;
}

/**
 * A research note shows early results of the team's research, from data and code published with it, not from Chap.
 * It lives in the research collection, is `kind: research-note` and says `data: research`, and nothing else does.
 * Its `research` block pins what it shows: a `status` from vocabulary.yaml, a whole `version`, a `date`, the `code` at
 * one commit (a GitHub tree url with the full hash) and the `data` it was made from, published at
 * `RESEARCH_DATA<slug>/v<version>/`. A new version of the results is a new version of the note, so a link to an old
 * one keeps showing what it showed.
 */
function checkResearch(at, item, vocabulary) {
    const inCollection = item.collection === RESEARCH;
    const note = item.kind === 'research-note';
    const research = item.data === 'research';
    if (!inCollection && !note && !research) return [];
    if (!(inCollection && note && research)) {
        return [`${at}: a research note is in material/${RESEARCH}/, with kind: research-note and data: research, and nothing else is`];
    }
    const meta = item.research;
    if (!meta || typeof meta !== 'object') return [`${at}: a research note needs a research block: status, version, date, code, data`];
    const problems = [];
    if (!(meta.status in (vocabulary['research-status'] ?? {}))) problems.push(`${at}: research.status "${meta.status}" is not in vocabulary.yaml`);
    if (!Number.isInteger(meta.version) || meta.version < 1) problems.push(`${at}: research.version is a whole number from 1`);
    if (!DATE.test(String(meta.date ?? ''))) problems.push(`${at}: research.date is a date, e.g. 2026-12-19`);
    if (!PINNED_CODE.test(meta.code ?? '')) problems.push(`${at}: research.code is the code at one commit: https://github.com/<owner>/<repo>/tree/<full commit hash>`);
    const data = `${RESEARCH_DATA}${item.slug}/v${meta.version}/`;
    if (meta.data !== data) problems.push(`${at}: research.data is where this version's data is published: ${data}`);
    return problems;
}

/**
 * New material takes its data from Chap: `src/chap-data.ts` (the shared CHAP_REQUESTS from packages/data, its own
 * requests, or both) and its own snapshot of them in `src/data/chap.json`, saved from a Chap server. It does not use
 * the made-up `SYNTHETIC_*` data. Material that does needs `custom-data` in presentation.yaml: what data, why, and who
 * cleared it, so a reviewer checks it before approving. Material made before the rule is listed in vocabulary.yaml
 * under `before-chap-data`.
 */
function checkCustomData(at, item, vocabulary) {
    const before = vocabulary['before-chap-data'];
    if (!Array.isArray(before) || before.includes(item.slug)) return [];
    const custom = typeof item['custom-data'] === 'string' && item['custom-data'].trim();
    if (custom) return [];
    // A research note's data is its research.data, checked by checkResearch; it still may not use the made-up data.
    if (item.data === 'research') {
        return item.synthetic ? [`${at}: uses the made-up SYNTHETIC_* data. A research note shows its own results; add custom-data: "<what data, why, who cleared it>" if it must`] : [];
    }
    const why = !item.chapData ? 'has no src/chap-data.ts'
        : !item.chapSaved ? 'has no Chap snapshot in src/data/chap.json (run pnpm snapshot <collection>/<slug>)'
        : item.data === 'synthetic' ? 'says data: synthetic'
        : item.synthetic ? 'uses the made-up SYNTHETIC_* data'
        : item.noFallback ? 'renders <DataSourceProvider> without fallback, so its slides show the made-up SYNTHETIC_DATASET (pass fallback={chap.data.dataset})'
        : null;
    return why ? [`${at}: ${why}. Take the data from Chap, or add custom-data: "<what data, why, who cleared it>" once the user has cleared it`] : [];
}

/**
 * What the source files under `folder` use: the made-up data (`SYNTHETIC_DISTRICT`, `SYNTHETIC_REGION`, ...), a
 * `<DataSourceProvider>` with no `fallback` (it then falls back to the made-up dataset), and the packages of this
 * repository they import (`@learning-material/<name>`), each once.
 */
async function scanSource(folder) {
    let synthetic = false;
    let noFallback = false;
    const imports = new Set();
    for (const entry of await readdir(folder, { withFileTypes: true, recursive: true }).catch(() => [])) {
        const folderPath = entry.parentPath ?? entry.path;
        if (!entry.isFile() || !/\.tsx?$/.test(entry.name) || /\.test\.tsx?$/.test(entry.name) || /__tests__/.test(folderPath)) continue;
        const code = withoutComments((await readText(join(folderPath, entry.name))) ?? '');
        if (/\bSYNTHETIC_[A-Z]+\b/.test(code)) synthetic = true;
        if (providerWithoutFallback(code)) noFallback = true;
        for (const name of packagesImported(code)) imports.add(name);
    }
    return { synthetic, noFallback, imports: [...imports].sort() };
}

/** Whether a source renders `<DataSourceProvider>` without a `fallback`, which then shows the made-up dataset. */
export const providerWithoutFallback = code =>
    [...code.matchAll(/<DataSourceProvider\b([^>]*)>/g)].some(([, props]) => !/\bfallback\s*=/.test(props));

/** Source without its comments, so an example in a comment is not taken for code. */
export const withoutComments = text => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/** The packages of this repository a source imports: `import ... from`, `export ... from`, `import '...'` and `import('...')`. */
export const packagesImported = code =>
    [...code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"](@learning-material\/[a-z0-9-]+)/g)].map(([, name]) => name);

/** What is wrong with the metadata, one line per problem. */
export function checkMetadata(collections, vocabulary, topics = [], series = []) {
    const problems = [];
    const all = collections.flatMap(collection => collection.presentations);
    const topicSlugs = new Set(topics.map(topic => topic.slug));
    const slugs = new Set();
    for (const item of all) {
        const at = `${item.path}/presentation.yaml`;
        if (slugs.has(item.slug)) problems.push(`${at}: slug "${item.slug}" is used in two collections`);
        slugs.add(item.slug);
        for (const key of ['title', 'label', 'summary']) if (typeof item[key] !== 'string' || !item[key].trim()) problems.push(`${at}: needs ${key}`);
        if (!Number.isInteger(item.duration) || item.duration <= 0) problems.push(`${at}: duration is whole minutes, e.g. 60`);
        if (!Number.isInteger(item.port)) problems.push(`${at}: needs a dev port`);
        for (const key of ['audience', 'delivery']) {
            const values = item[key];
            if (!Array.isArray(values) || !values.length) problems.push(`${at}: ${key} is a list, e.g. [${Object.keys(vocabulary[key])[0]}]`);
            else for (const value of values) if (!(value in vocabulary[key])) problems.push(`${at}: ${key} "${value}" is not in vocabulary.yaml`);
        }
        for (const key of ['level', 'data']) if (!(item[key] in vocabulary[key])) problems.push(`${at}: ${key} "${item[key]}" is not in vocabulary.yaml`);
        if (item.kind !== undefined && !(item.kind in (vocabulary.kind ?? {}))) problems.push(`${at}: kind "${item.kind}" is not in vocabulary.yaml`);
        for (const slug of item['builds-on'] ?? []) if (!all.some(other => other.slug === slug)) problems.push(`${at}: builds-on "${slug}" is not a presentation`);
        if (item.tags !== undefined && !Array.isArray(item.tags)) problems.push(`${at}: tags is a list`);
        if (item.topics !== undefined && !Array.isArray(item.topics)) problems.push(`${at}: topics is a list`);
        else for (const slug of item.topics ?? []) if (!topicSlugs.has(slug)) problems.push(`${at}: topics "${slug}" is not a folder in material/${TOPICS}`);
        if (Array.isArray(item.series) ? item.series.length : item.series !== undefined) {
            problems.push(`${at}: remove series. A series lists its material in material/${SERIES}/<slug>/series.md, with a line {{material ${item.slug}}}`);
        }
        problems.push(...checkResearch(at, item, vocabulary));
        problems.push(...checkCustomData(at, item, vocabulary));
        for (const name of item.undeclared ?? []) problems.push(`${item.path}/package.json: src imports ${name} but does not list it. Add "${name}": "workspace:*" to dependencies and run pnpm install`);
    }
    const ports = all.map(item => item.port);
    for (const port of new Set(ports.filter((port, index) => ports.indexOf(port) !== index))) problems.push(`dev port ${port} is used twice`);

    if (collections.some(collection => collection.slug === TOPICS) || all.some(item => item.slug === TOPICS)) {
        problems.push(`"${TOPICS}" is reserved for topics: it cannot be a collection or a presentation slug`);
    }
    if (collections.some(collection => collection.slug === SERIES) || all.some(item => item.slug === SERIES)) {
        problems.push(`"${SERIES}" is reserved for series: it cannot be a collection or a presentation slug`);
    }
    for (const item of series) {
        const at = `${item.path}/series.yaml`;
        const page = `${item.path}/series.md`;
        for (const key of ['title', 'summary']) if (typeof item[key] !== 'string' || !item[key].trim()) problems.push(`${at}: needs ${key}`);
        if (item.when !== undefined && typeof item.when !== 'string') problems.push(`${at}: when is text, e.g. "Thursdays 13:00–14:00 Oslo time, from 12 November 2026"`);
        if (item.items !== undefined) problems.push(`${at}: items are gone. Put material from elsewhere in series.md as a Markdown link, where it belongs in the series`);
        if (item.links.length && !vocabulary['link-kind']) problems.push(`${at}: vocabulary.yaml needs link-kind before a series can have links`);
        else problems.push(...checkLinks(at, item.links, vocabulary, `${item.path}/assets/`));
        if (!item.text.trim()) problems.push(`${page}: needs the page: a heading per session with its date, a few lines on it, and {{material <slug>}} where its material goes`);
        problems.push(...checkTextLinks(page, item.text, vocabulary, `${item.path}/assets/`));
        const seen = new Set();
        item.text.split('\n').forEach((line, index) => {
            const here = `${page}:${index + 1}`;
            const match = MATERIAL_LINE.exec(line);
            const recording = RECORDING_LINE.exec(line);
            if (recording) {
                const { url } = recordingOf(recording[1]);
                const bare = url.replace(/^https?:\/\//, '');
                const closed = (vocabulary['private-links'] ?? []).find(prefix => bare.startsWith(prefix));
                if (!/^https?:\/\/\S+$/.test(url)) problems.push(`${here}: {{recording}} needs the url of the recording, then a comma and a title if it should have one`);
                else if (closed) problems.push(`${here}: ${closed} is private, readers of the site cannot open it`);
                return;
            }
            if (!match) {
                const block = ANY_BLOCK.exec(line);
                if (block) problems.push(`${here}: unknown block {{${block[1]}}}. The blocks are {{material <slug>, <slug>}} and {{recording <url>, <title>}}, each on a line of its own`);
                return;
            }
            const slugs = match[1].split(',').map(slug => slug.trim()).filter(Boolean);
            if (!slugs.length) problems.push(`${here}: {{material}} needs at least one presentation slug`);
            for (const slug of slugs) {
                if (!all.some(other => other.slug === slug)) problems.push(`${here}: "${slug}" is not a presentation`);
                else if (seen.has(slug)) problems.push(`${here}: "${slug}" is shown twice in this series`);
                seen.add(slug);
            }
        });
    }
    if (topics.length && !(vocabulary['topic-status'] && vocabulary['link-kind'])) {
        problems.push('vocabulary.yaml needs topic-status and link-kind before topics can be used');
        return problems;
    }
    for (const topic of topics) {
        const at = `${topic.path}/topic.yaml`;
        for (const key of ['title', 'summary']) if (typeof topic[key] !== 'string' || !topic[key].trim()) problems.push(`${at}: needs ${key}`);
        if (!(topic.status in vocabulary['topic-status'])) problems.push(`${at}: status "${topic.status}" is not in vocabulary.yaml`);
        if (!topic.text.trim()) problems.push(`${topic.path}/topic.md: needs the text (what it is, why it matters, where we are, how to contribute)`);
        if (!Array.isArray(topic.related)) problems.push(`${at}: related is a list of topic slugs`);
        else for (const slug of topic.related) {
            if (slug === topic.slug) problems.push(`${at}: related lists the topic itself`);
            else if (!topicSlugs.has(slug)) problems.push(`${at}: related "${slug}" is not a topic`);
        }
        problems.push(...checkLinks(at, topic.links, vocabulary, `${topic.path}/assets/`));
        problems.push(...checkTextLinks(`${topic.path}/topic.md`, topic.text, vocabulary, `${topic.path}/assets/`));
    }
    return problems;
}

const compareNames = (a, b) => a.localeCompare(b, undefined, { numeric: true });
const sortedFolders = async folder =>
    (await readdir(folder, { withFileTypes: true }).catch(() => []))
        .filter(entry => entry.isDirectory())
        .map(entry => entry.name)
        .sort(compareNames);
const readText = path => readFile(path, 'utf8').catch(() => null);
const readJson = async path => JSON.parse((await readText(path)) ?? 'null');
const readYaml = async path => {
    const text = await readText(path);
    return text === null ? null : parse(text);
};

export const nextPort = presentations => Math.max(FIRST_PORT - 1, ...presentations.map(item => Number(item.port) || 0)) + 1;

/** Replaces `__KEY__` placeholders. Values are JSON-escaped where they land inside JSON or TS strings. */
export const fill = (text, values) => text.replace(/__([A-Z]+)__/g, (match, key) => (key in values ? values[key] : match));

export const escapeHtml = value =>
    String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

/** Text safe inside a JSON string. */
export const escapeJson = value => JSON.stringify(String(value)).slice(1, -1);

/** Text safe inside a single-quoted TypeScript string or a JSX attribute in double quotes. */
export const escapeTs = value => escapeJson(value).replace(/'/g, "\\'");

/** The escaper for a template file, by its extension. */
export const escaperFor = path => (path.endsWith('.html') ? escapeHtml : /\.(json|ya?ml)$/.test(path) ? escapeJson : escapeTs);
