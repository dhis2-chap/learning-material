// Combines every presentation build into site/<slug>/ and writes site/index.html, the list of presentations.
// The same folder deploys to Vercel or to any static host (NREC nginx, GitHub Pages).
import { copyFile, cp, mkdir, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { escapeHtml, listPresentations } from './lib/presentations.mjs';

const root = new URL('../', import.meta.url).pathname;
const site = join(root, 'site');
await rm(site, { recursive: true, force: true });
await mkdir(site);

const built = [];
for (const presentation of await listPresentations(root)) {
    const dist = join(root, 'presentations', presentation.slug, 'dist');
    if (!(await stat(dist).catch(() => null))?.isDirectory()) {
        console.warn(`skip ${presentation.slug}: no dist (run pnpm build)`);
        continue;
    }
    await cp(dist, join(site, presentation.slug), { recursive: true });
    built.push(presentation);
    console.log(`site/${presentation.slug}`);
}
await copyFile(join(root, 'packages/deck/src/assets/chap-icon.svg'), join(site, 'chap-icon.svg'));

const card = item => `
      <a class="card" href="./${escapeHtml(item.slug)}/">
        <p class="label">${escapeHtml(item.label)}</p>
        <h2>${escapeHtml(item.title)}</h2>
        <p>${escapeHtml(item.summary)}</p>
        <p class="meta">${[item.audience, item.duration, item.data === 'synthetic' ? 'Synthetic data' : item.data === 'chap' ? 'Chap Core data' : 'Synthetic or Chap Core data']
            .filter(Boolean).map(escapeHtml).join(' · ')}</p>
        ${(item.tags ?? []).length ? `<p class="tags">${item.tags.map(tag => `<span>${escapeHtml(tag)}</span>`).join('')}</p>` : ''}
      </a>`;

await writeFile(join(site, 'presentations.json'), JSON.stringify(built, null, 2));
await writeFile(join(site, 'index.html'), `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content="Interactive Chap presentations for training and capacity building" />
    <link rel="icon" type="image/svg+xml" href="./chap-icon.svg" />
    <title>Chap presentations</title>
    <style>
      :root { --ink: #15364e; --text: #212934; --muted: #5c6977; --line: #d5dce3; --accent: #0d47a1; --accent-soft: #e8f0fb; }
      * { box-sizing: border-box; }
      body { margin: 0; font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: var(--text); background: #e9eef3; }
      header { display: flex; align-items: center; gap: 10px; padding: 14px 24px; background: white; border-bottom: 1px solid var(--line); color: var(--ink); }
      header img { height: 26px; }
      main { max-width: 1100px; margin: 0 auto; padding: 40px 16px 64px; }
      h1 { margin: 0 0 8px; color: var(--ink); font-size: 32px; }
      .lede { margin: 0 0 32px; color: var(--muted); font-size: 18px; max-width: 680px; line-height: 1.5; }
      .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); gap: 16px; }
      .card { display: block; padding: 22px; border: 1px solid var(--line); border-radius: 10px; background: white; color: inherit; text-decoration: none; }
      .card:hover { border-color: var(--accent); box-shadow: 0 6px 18px rgba(13, 71, 161, 0.12); }
      .card h2 { margin: 4px 0 8px; color: var(--ink); font-size: 21px; }
      .card p { margin: 0 0 10px; line-height: 1.45; }
      .label { color: var(--accent); font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; }
      .meta { color: var(--muted); font-size: 14px; }
      .tags { display: flex; flex-wrap: wrap; gap: 6px; }
      .tags span { padding: 2px 8px; border-radius: 999px; background: var(--accent-soft); color: var(--accent); font-size: 12px; }
    </style>
  </head>
  <body>
    <header><img src="./chap-icon.svg" alt="" /><strong>Chap</strong> presentations</header>
    <main>
      <h1>Learn Chap, hands on</h1>
      <p class="lede">Interactive sessions for training and capacity building on climate-informed disease forecasting. Every chart is live: change a choice and the slide recalculates.</p>
      <div class="grid">${built.map(card).join('')}
      </div>
    </main>
  </body>
</html>
`);
console.log(`site/index.html (${built.length} presentations)`);
