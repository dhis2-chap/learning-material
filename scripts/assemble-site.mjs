// Combines every presentation build into site/<collection>/<slug>/ and writes the pages around them:
// site/index.html (every collection as a folder, with search), site/<collection>/index.html (one folder),
// site/topics/index.html (every topic), site/topics/<slug>/index.html (one topic with its links and material),
// site/series/index.html (every series) and site/series/<slug>/index.html (one series: its text with the material in it).
// site/<slug>/ redirects to the presentation, so short links (and links from before collections) keep working.
// The folder is plain static files: NREC nginx serves it, and any static host would work.
import { copyFile, cp, mkdir, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { escapeHtml, listCollections, SERIES, TOPICS } from './lib/presentations.mjs';
import { loadTranslations, translateSeries } from './lib/translations.mjs';
import { renderPage, renderSeriesListPage, renderSeriesPage, renderTopicPage, renderTopicsPage } from './lib/site-page.mjs';

const root = new URL('../', import.meta.url).pathname;
const site = join(root, 'site');
await rm(site, { recursive: true, force: true });
await mkdir(site);

const collections = await listCollections(root);
const { vocabulary, topics, series } = collections;
const built = [];
for (const collection of collections) {
    const ready = [];
    for (const presentation of collection.presentations) {
        const dist = join(root, 'material', presentation.path, 'dist');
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
const all = built.flatMap(collection => collection.presentations);
// Topics and series list only material that was built.
built.topics = topics.map(topic => ({ ...topic, presentations: topic.presentations.filter(item => all.includes(item)) }));
built.series = series.map(item => ({ ...item, presentations: item.presentations.filter(presentation => all.includes(presentation)) }));
await copyFile(join(root, 'packages/deck/src/assets/chap-icon.svg'), join(site, 'chap-icon.svg'));

await writeFile(join(site, 'presentations.json'), JSON.stringify({ vocabulary, collections: built, topics: built.topics, series: built.series }, null, 2));
await writeFile(join(site, 'index.html'), renderPage({ collections: built, vocabulary, depth: 0 }));
for (const collection of built) {
    await mkdir(join(site, collection.slug), { recursive: true });
    await writeFile(join(site, collection.slug, 'index.html'), renderPage({ collections: built, vocabulary, depth: 1, only: collection.slug }));
}

await mkdir(join(site, TOPICS), { recursive: true });
await writeFile(join(site, TOPICS, 'index.html'), renderTopicsPage({ collections: built, vocabulary }));
for (const topic of built.topics) {
    await mkdir(join(site, topic.path), { recursive: true });
    await writeFile(join(site, topic.path, 'index.html'), renderTopicPage({ collections: built, vocabulary, topic }));
    const assets = join(root, 'material', topic.path, 'assets');
    if ((await stat(assets).catch(() => null))?.isDirectory()) await cp(assets, join(site, topic.path, 'assets'), { recursive: true });
    console.log(`site/${topic.path}`);
}

await mkdir(join(site, SERIES), { recursive: true });
await writeFile(join(site, SERIES, 'index.html'), renderSeriesListPage({ collections: built }));
for (const item of built.series) {
    await mkdir(join(site, item.path), { recursive: true });
    const languages = item.languages ?? [];
    await writeFile(join(site, item.path, 'index.html'), renderSeriesPage({ collections: built, vocabulary, series: item, languages }));
    // The page in each language the series is translated into, at site/series/<slug>/<lang>/.
    for (const lang of languages) {
        const { translate } = await loadTranslations(root, lang);
        await mkdir(join(site, item.path, lang), { recursive: true });
        await writeFile(join(site, item.path, lang, 'index.html'), renderSeriesPage({ ...translateSeries({ series: item, collections: built, vocabulary, lang, translate }), languages }));
        console.log(`site/${item.path}/${lang}`);
    }
    const assets = join(root, 'material', item.path, 'assets');
    if ((await stat(assets).catch(() => null))?.isDirectory()) await cp(assets, join(site, item.path, 'assets'), { recursive: true });
    console.log(`site/${item.path}`);
}

const taken = new Set([TOPICS, SERIES, ...collections.map(collection => collection.slug)]);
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
console.log(`site/index.html (${all.length} presentations in ${built.filter(item => item.presentations.length).length} collections, ${built.topics.length} topics, ${built.series.length} series)`);
