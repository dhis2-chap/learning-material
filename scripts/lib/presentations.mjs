// Helpers shared by the scripts: find collections, presentations and topics, read their metadata, fill the templates.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'yaml';

export const FIRST_PORT = 5191;
export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const JIRA_BROWSE = 'https://dhis2.atlassian.net/browse/';
const JIRA_KEY = /^[A-Z][A-Z0-9]+-[0-9]+$/;
/** The folder under material/ that holds topics, and the site path they are served at. Not a collection. */
export const TOPICS = 'topics';

/**
 * Presentations are grouped in collections: `material/<collection>/<slug>/`. A collection folder holds
 * `collection.yaml` (title, description, order) and one folder per presentation with `presentation.yaml`.
 * Slugs are unique across collections. The result also carries `vocabulary` and `topics` (see `listTopics`).
 * Throws when any metadata breaks `material/vocabulary.yaml`.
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
            presentations.push({ ...metadata, slug, collection: entry, path: `${entry}/${slug}`, name: manifest?.name });
        }
        collections.push({ slug: entry, title: meta.title ?? entry, description: meta.description ?? '', order: meta.order, presentations });
    }
    collections.sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || compareNames(a.slug, b.slug));
    const topics = await listTopics(root, collections.flatMap(collection => collection.presentations));
    const problems = checkMetadata(collections, vocabulary, topics);
    if (problems.length) throw new Error(`Presentation metadata:\n  ${problems.join('\n  ')}`);
    return Object.assign(collections, { vocabulary, topics });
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

/** Where a topic link goes: Jira links are written as keys, everything else as a URL. */
export const linkHref = link => (link.kind?.startsWith('jira-') ? `${JIRA_BROWSE}${link.key}` : link.url);
/** What a topic link is called on the page. */
export const linkLabel = link => link.title ?? link.key ?? link.url;

/** What is wrong with the metadata, one line per problem. */
export function checkMetadata(collections, vocabulary, topics = []) {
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
        for (const slug of item['builds-on'] ?? []) if (!all.some(other => other.slug === slug)) problems.push(`${at}: builds-on "${slug}" is not a presentation`);
        if (item.tags !== undefined && !Array.isArray(item.tags)) problems.push(`${at}: tags is a list`);
        if (item.topics !== undefined && !Array.isArray(item.topics)) problems.push(`${at}: topics is a list`);
        else for (const slug of item.topics ?? []) if (!topicSlugs.has(slug)) problems.push(`${at}: topics "${slug}" is not a folder in material/${TOPICS}`);
    }
    const ports = all.map(item => item.port);
    for (const port of new Set(ports.filter((port, index) => ports.indexOf(port) !== index))) problems.push(`dev port ${port} is used twice`);

    if (collections.some(collection => collection.slug === TOPICS) || all.some(item => item.slug === TOPICS)) {
        problems.push(`"${TOPICS}" is reserved for topics: it cannot be a collection or a presentation slug`);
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
        if (!Array.isArray(topic.links)) problems.push(`${at}: links is a list`);
        else topic.links.forEach((link, index) => {
            const here = `${at}: links[${index}]`;
            if (!link || typeof link !== 'object') return problems.push(`${here}: needs kind and url (or key for Jira)`);
            if (!(link.kind in vocabulary['link-kind'])) problems.push(`${here}: kind "${link.kind}" is not in vocabulary.yaml`);
            else if (link.kind.startsWith('jira-')) {
                if (!JIRA_KEY.test(link.key ?? '')) problems.push(`${here}: a ${link.kind} link needs a key such as CLIM-1234`);
            } else if (!/^https?:\/\//.test(link.url ?? '')) problems.push(`${here}: a ${link.kind} link needs a url`);
            else {
                const bare = link.url.replace(/^https?:\/\//, '');
                const closed = (vocabulary['private-links'] ?? []).find(prefix => bare.startsWith(prefix));
                if (closed) problems.push(`${here}: ${closed} is private, readers of the site cannot open it. Copy what they need into ${topic.path}/assets/ or leave it out`);
            }
            if (link.title !== undefined && typeof link.title !== 'string') problems.push(`${here}: title is text`);
        });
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
