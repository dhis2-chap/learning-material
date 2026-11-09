// Helpers shared by the scripts: find collections and presentations, read their metadata, fill the template.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'yaml';

export const FIRST_PORT = 5191;
export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Presentations are grouped in collections: `presentations/<collection>/<slug>/`. A collection folder holds
 * `collection.yaml` (title, description, order) and one folder per presentation with `presentation.yaml`.
 * Slugs are unique across collections. Throws when any metadata breaks `presentations/vocabulary.yaml`.
 */
export async function listCollections(root) {
    const folder = join(root, 'presentations');
    const vocabulary = await readYaml(join(folder, 'vocabulary.yaml'));
    if (!vocabulary) throw new Error('presentations/vocabulary.yaml is missing');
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
    const problems = checkMetadata(collections, vocabulary);
    if (problems.length) throw new Error(`Presentation metadata:\n  ${problems.join('\n  ')}`);
    return Object.assign(collections, { vocabulary });
}

/** Every presentation in every collection, collections in order and presentations in folder order. */
export const listPresentations = async root => (await listCollections(root)).flatMap(collection => collection.presentations);

/** What is wrong with the metadata, one line per problem. */
export function checkMetadata(collections, vocabulary) {
    const problems = [];
    const all = collections.flatMap(collection => collection.presentations);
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
    }
    const ports = all.map(item => item.port);
    for (const port of new Set(ports.filter((port, index) => ports.indexOf(port) !== index))) problems.push(`dev port ${port} is used twice`);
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
