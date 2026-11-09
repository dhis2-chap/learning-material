// Helpers shared by the scripts: find presentations, read their metadata, fill the template.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const FIRST_PORT = 5191;
export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Every presentation folder with its `chapPresentation` metadata from package.json, in folder order. */
export async function listPresentations(root) {
    const folder = join(root, 'presentations');
    const entries = (await readdir(folder, { withFileTypes: true })).filter(entry => entry.isDirectory());
    const presentations = [];
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))) {
        const manifest = JSON.parse(await readFile(join(folder, entry.name, 'package.json'), 'utf8').catch(() => 'null'));
        if (!manifest?.chapPresentation) continue;
        presentations.push({ slug: entry.name, name: manifest.name, summary: manifest.description ?? '', ...manifest.chapPresentation });
    }
    return presentations;
}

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
export const escaperFor = path => (path.endsWith('.html') ? escapeHtml : path.endsWith('.json') ? escapeJson : escapeTs);
