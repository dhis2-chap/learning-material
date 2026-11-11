// pnpm new:series <slug> --title "..." [--summary "..."] [--when "..."]
// Copies templates/series to material/series/<slug> and fills in the names. Then write series.md: a heading per
// session, a few lines on it, and {{material <slug>}} where its material goes.
import { cp, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { escaperFor, fill, listCollections, SERIES, SLUG } from './lib/presentations.mjs';

const root = new URL('../', import.meta.url).pathname;
const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { title: { type: 'string' }, summary: { type: 'string' }, when: { type: 'string' } },
});
const collections = await listCollections(root);
const fail = message => {
    console.error(`${message}

Usage: pnpm new:series <slug> --title "Title" [--summary "One sentence"] [--when "Weekly from 13 November 2026"]

Series so far: ${collections.series.map(item => item.slug).join(', ') || '(none)'}
Names are lowercase words joined by hyphens, e.g. autumn-2026-webinars.`);
    process.exit(1);
};

const slug = positionals[0] ?? '';
if (!SLUG.test(slug)) fail('Give the slug, e.g. autumn-2026-webinars.');
const target = join(root, 'material', SERIES, slug);
if (await stat(target).catch(() => null)) fail(`material/${SERIES}/${slug} already exists.`);

const title = values.title ?? slug.replace(/-/g, ' ').replace(/^./, char => char.toUpperCase());
const text = { TITLE: title, SUMMARY: values.summary ?? 'One sentence on what this series is.' };
await cp(join(root, 'templates/series'), target, { recursive: true });
for (const entry of await readdir(target)) {
    const path = join(target, entry);
    const escape = escaperFor(path);
    let filled = fill(await readFile(path, 'utf8'), { SLUG: slug, ...Object.fromEntries(Object.entries(text).map(([key, value]) => [key, escape(value)])) });
    if (values.when) filled = filled.replace(/^# when: .*$/m, `when: "${escape(values.when)}"`);
    await writeFile(path, filled);
}

console.log(`Created material/${SERIES}/${slug}.

Next:
  edit material/${SERIES}/${slug}/series.yaml (when it runs, links such as the sign-up page)
  write material/${SERIES}/${slug}/series.md (a heading per session with its date, a few lines on it,
    and a line {{material <slug>, <slug>}} where its slides and exercises go)
  pnpm check`);
