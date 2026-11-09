// pnpm new <slug> --title "..." [--label "Session 2"] [--summary "..."] [--audience "..."]
// Copies templates/presentation to presentations/<slug> and fills in the names and a free dev port.
import { cp, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { escaperFor, fill, listPresentations, nextPort, SLUG } from './lib/presentations.mjs';

const root = new URL('../', import.meta.url).pathname;
const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { title: { type: 'string' }, label: { type: 'string' }, summary: { type: 'string' }, audience: { type: 'string' } },
});
const [slug] = positionals;
if (!slug || !SLUG.test(slug)) {
    console.error('Usage: pnpm new <slug> --title "Title" [--label "Session 2"] [--summary "One sentence"] [--audience "Who it is for"]');
    console.error('The slug is lowercase words joined by hyphens, e.g. session-2 or covariates-intro.');
    process.exit(1);
}
const target = join(root, 'presentations', slug);
if (await stat(target).catch(() => null)) {
    console.error(`presentations/${slug} already exists.`);
    process.exit(1);
}

const port = nextPort(await listPresentations(root));
const title = values.title ?? slug.replace(/-/g, ' ').replace(/^./, char => char.toUpperCase());
const text = {
    TITLE: title,
    LABEL: values.label ?? title,
    SUMMARY: values.summary ?? 'One sentence on what participants will take away.',
    AUDIENCE: values.audience ?? 'Who this is for',
};
/** Placeholder values escaped for the file they land in: HTML, or JSON and TypeScript strings. */
const placeholdersFor = path => {
    const escape = escaperFor(path);
    return { SLUG: slug, PORT: String(port), ...Object.fromEntries(Object.entries(text).map(([key, value]) => [key, escape(value)])) };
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

console.log(`Created presentations/${slug} (dev port ${port}).

Next:
  pnpm install
  pnpm dev ${slug}
  edit presentations/${slug}/src/slides.tsx`);
