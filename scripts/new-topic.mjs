// pnpm new:topic <slug> --title "..." [--summary "..."]
// Copies templates/topic to material/topics/<slug> and fills in the names. Then edit topic.yaml (status, links) and
// topic.md (the text), and add `topics: [<slug>]` to the presentation.yaml of the material it is about.
import { cp, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { escaperFor, fill, listCollections, SLUG, TOPICS } from './lib/presentations.mjs';

const root = new URL('../', import.meta.url).pathname;
const { values, positionals } = parseArgs({ allowPositionals: true, options: { title: { type: 'string' }, summary: { type: 'string' } } });
const collections = await listCollections(root);
const fail = message => {
    console.error(`${message}

Usage: pnpm new:topic <slug> --title "Title" [--summary "One sentence"]

Topics so far: ${collections.topics.map(topic => topic.slug).join(', ') || '(none)'}
Names are lowercase words joined by hyphens, e.g. explainability.`);
    process.exit(1);
};

const slug = positionals[0] ?? '';
if (!SLUG.test(slug)) fail('Give the slug, e.g. explainability.');
const target = join(root, 'material', TOPICS, slug);
if (await stat(target).catch(() => null)) fail(`material/${TOPICS}/${slug} already exists.`);

const title = values.title ?? slug.replace(/-/g, ' ').replace(/^./, char => char.toUpperCase());
const text = { TITLE: title, SUMMARY: values.summary ?? 'One sentence on what this topic is about.' };
await cp(join(root, 'templates/topic'), target, { recursive: true });
for (const entry of await readdir(target)) {
    const path = join(target, entry);
    const escape = escaperFor(path);
    await writeFile(path, fill(await readFile(path, 'utf8'), { SLUG: slug, ...Object.fromEntries(Object.entries(text).map(([key, value]) => [key, escape(value)])) }));
}

console.log(`Created material/${TOPICS}/${slug}.

Next:
  edit material/${TOPICS}/${slug}/topic.yaml (status, objective, links to Jira epics, slides, documents, code)
  edit material/${TOPICS}/${slug}/topic.md (what it is, why it matters, where we are, how to contribute)
  add "topics: [${slug}]" to the presentation.yaml of the material it is about
  pnpm check`);
