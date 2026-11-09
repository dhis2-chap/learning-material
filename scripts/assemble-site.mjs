// Combines every presentation build into site/<collection>/<slug>/ and writes the pages around them:
// site/index.html (every collection as a folder, with search) and site/<collection>/index.html (one folder).
// site/<slug>/ redirects to the presentation, so short links (and links from before collections) keep working.
// The same folder deploys to Vercel or to any static host (NREC nginx, GitHub Pages).
import { copyFile, cp, mkdir, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { escapeHtml, listCollections } from './lib/presentations.mjs';
import { renderPage } from './lib/site-page.mjs';

const root = new URL('../', import.meta.url).pathname;
const site = join(root, 'site');
await rm(site, { recursive: true, force: true });
await mkdir(site);

const collections = await listCollections(root);
const { vocabulary } = collections;
const built = [];
for (const collection of collections) {
    const ready = [];
    for (const presentation of collection.presentations) {
        const dist = join(root, 'presentations', presentation.path, 'dist');
        if (!(await stat(dist).catch(() => null))?.isDirectory()) {
            console.warn(`skip ${presentation.path}: no dist (run pnpm build)`);
            continue;
        }
        await cp(dist, join(site, presentation.path), { recursive: true });
        ready.push(presentation);
        console.log(`site/${presentation.path}`);
    }
    built.push({ ...collection, presentations: ready });
}
await copyFile(join(root, 'packages/deck/src/assets/chap-icon.svg'), join(site, 'chap-icon.svg'));

const all = built.flatMap(collection => collection.presentations);
await writeFile(join(site, 'presentations.json'), JSON.stringify({ vocabulary, collections: built }, null, 2));
await writeFile(join(site, 'index.html'), renderPage({ collections: built, vocabulary, depth: 0 }));
for (const collection of built) {
    await mkdir(join(site, collection.slug), { recursive: true });
    await writeFile(join(site, collection.slug, 'index.html'), renderPage({ collections: built, vocabulary, depth: 1, only: collection.slug }));
}

const taken = new Set(collections.map(collection => collection.slug));
for (const presentation of all) {
    if (taken.has(presentation.slug)) continue;
    const href = `../${presentation.path}/`;
    await mkdir(join(site, presentation.slug));
    await writeFile(
        join(site, presentation.slug, 'index.html'),
        `<!doctype html><meta charset="utf-8"><title>${escapeHtml(presentation.title)}</title>` +
            `<meta http-equiv="refresh" content="0; url=${href}"><script>location.replace('${href}' + location.hash)</script>` +
            `<a href="${href}">${escapeHtml(presentation.title)}</a>\n`,
    );
}
console.log(`site/index.html (${all.length} presentations in ${built.filter(item => item.presentations.length).length} collections)`);
