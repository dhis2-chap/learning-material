// pnpm new <collection>/<slug> --title "..." --audience a,b [--label "Session 2"] [--summary "..."] [--collection-title "..."]
// Copies templates/presentation to material/<collection>/<slug> and fills in the names and a free dev port.
// A collection that does not exist yet is created with a collection.yaml.
import { cp, mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { stringify } from 'yaml';
import { escaperFor, fill, listCollections, nextPort, SLUG } from './lib/presentations.mjs';

const root = new URL('../', import.meta.url).pathname;
const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
        title: { type: 'string' },
        label: { type: 'string' },
        summary: { type: 'string' },
        audience: { type: 'string' },
        'collection-title': { type: 'string' },
    },
});
const collections = await listCollections(root);
const audiences = Object.keys(collections.vocabulary.audience);
const fail = message => {
    console.error(`${message}

Usage: pnpm new <collection>/<slug> --title "Title" --audience ${audiences[0]},${audiences[1]}
         [--label "Session 2"] [--summary "One sentence"] [--collection-title "Title of a new collection"]

Collections: ${collections.map(item => item.slug).join(', ')}
Audiences:   ${audiences.join(', ')}
Names are lowercase words joined by hyphens, e.g. presentations/session-2.`);
    process.exit(1);
};

const [collection, slug] = (positionals[0] ?? '').split('/');
if (!collection || !slug || !SLUG.test(collection) || !SLUG.test(slug)) fail('Give the collection and the slug, e.g. presentations/session-2.');
if (collections.some(item => item.presentations.some(presentation => presentation.slug === slug))) fail(`A presentation called ${slug} already exists.`);
const audience = (values.audience ?? '').split(',').map(value => value.trim()).filter(Boolean);
if (!audience.length) fail('Say who it is for with --audience.');
const unknown = audience.filter(value => !audiences.includes(value));
if (unknown.length) fail(`Unknown audience: ${unknown.join(', ')}. Add new ones to material/vocabulary.yaml first.`);

const existing = collections.find(item => item.slug === collection);
if (!existing) {
    const name = values['collection-title'] ?? collection.replace(/-/g, ' ').replace(/^./, char => char.toUpperCase());
    await mkdir(join(root, 'material', collection), { recursive: true });
    await writeFile(
        join(root, 'material', collection, 'collection.yaml'),
        stringify({ title: name, description: 'One sentence on what this collection is for.', order: collections.length + 1 }),
    );
    console.log(`Created the collection material/${collection} ("${name}"). Edit its collection.yaml.`);
}
const target = join(root, 'material', collection, slug);
if (await stat(target).catch(() => null)) fail(`material/${collection}/${slug} already exists.`);

const port = nextPort(collections.flatMap(item => item.presentations));
const title = values.title ?? slug.replace(/-/g, ' ').replace(/^./, char => char.toUpperCase());
const text = {
    TITLE: title,
    LABEL: values.label ?? title,
    SUMMARY: values.summary ?? 'One sentence on what participants will take away.',
};
/** Placeholder values escaped for the file they land in: HTML, or JSON, YAML and TypeScript strings. */
const placeholdersFor = path => {
    const escape = escaperFor(path);
    return {
        SLUG: slug,
        COLLECTION: collection,
        PORT: String(port),
        AUDIENCE: audience.join(', '),
        ...Object.fromEntries(Object.entries(text).map(([key, value]) => [key, escape(value)])),
    };
};

await cp(join(root, 'templates/presentation'), target, { recursive: true });
const fillAll = async folder => {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
        const path = join(folder, entry.name);
        if (entry.isDirectory()) await fillAll(path);
        else await writeFile(path, fill(await readFile(path, 'utf8'), placeholdersFor(path)));
    }
};
await fillAll(target);
// Every new presentation starts from the same data: its own copy of the shared snapshot in packages/data.
await cp(join(root, 'packages/data/src/data/chap.json'), join(target, 'src/data/chap.json'));

console.log(`Created material/${collection}/${slug} (dev port ${port}).

Next:
  pnpm install
  pnpm dev ${slug}
  edit material/${collection}/${slug}/presentation.yaml (level, duration, delivery, data, builds-on, tags)
  edit material/${collection}/${slug}/src/slides.tsx, and src/chap-data.ts for the data its slides show

src/data/chap.json is a copy of the shared Chap snapshot. After adding a request to src/chap-data.ts:
  pnpm snapshot ${collection}/${slug}   (needs CHAP_TOKEN in .env)`);
