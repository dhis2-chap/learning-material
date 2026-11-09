// The site's pages. The root (`only` unset) shows collections as folders; a folder page (`only` = a collection slug)
// lists its presentations. Both have a search field and audience/level filters that run in the browser: on the root,
// searching or filtering swaps the folders for a flat list of matches across every collection.
// `?q=<text>&for=<audience>&level=<level>` in the URL preselects them, so a filtered view can be shared as a link.
import { escapeHtml } from './presentations.mjs';

const attr = escapeHtml;

const folderIcon = `<svg class="folder-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4.6l2 2.2h8.4A1.5 1.5 0 0 1 21 8.7v9.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/></svg>`;
const count = n => `${n} ${n === 1 ? 'presentation' : 'presentations'}`;

export function renderPage({ collections, vocabulary, depth, only }) {
    const up = depth ? '../'.repeat(depth) : './';
    const folder = only ? collections.find(collection => collection.slug === only) : undefined;
    const all = collections.flatMap(collection => collection.presentations);
    const listed = folder ? folder.presentations : all;
    const hrefOf = item => `${up}${item.path}/`;
    const collectionOf = item => collections.find(collection => collection.slug === item.collection);

    const filter = (key, label, everyone) => {
        const options = Object.entries(vocabulary[key]).filter(([value]) => listed.some(item => [item[key]].flat().includes(value)));
        if (options.length < 2) return '';
        return `
        <div class="filter" role="group" aria-label="${attr(label)}" data-filter="${key}">
          <span class="filter-label">${escapeHtml(label)}</span>
          <button type="button" data-value="" aria-pressed="true">${escapeHtml(everyone)}</button>${options
              .map(([value, name]) => `<button type="button" data-value="${attr(value)}" aria-pressed="false">${escapeHtml(name)}</button>`)
              .join('')}
        </div>`;
    };

    const card = item => {
        const meta = [
            vocabulary.level[item.level],
            `${item.duration} min`,
            item.delivery.map((value, index) => (index ? vocabulary.delivery[value].toLowerCase() : vocabulary.delivery[value])).join(' or '),
            vocabulary.data[item.data],
        ];
        const audience = item.audience.map(value => vocabulary.audience[value]);
        const before = (item['builds-on'] ?? []).map(slug => all.find(other => other.slug === slug)).filter(Boolean);
        const collection = collectionOf(item);
        const searchText = [item.title, item.label, item.summary, item.slug, collection?.title, ...audience, ...(item.tags ?? [])].join(' ').toLowerCase();
        return `
          <article class="card" data-audience="${attr(item.audience.join(' '))}" data-level="${attr(item.level)}" data-search="${attr(searchText)}">
            <p class="label">${folder ? '' : `<span class="in">${escapeHtml(collection?.title ?? '')}</span> · `}${escapeHtml(item.label)}</p>
            <h3><a href="${attr(hrefOf(item))}">${escapeHtml(item.title)}</a></h3>
            <p>${escapeHtml(item.summary)}</p>
            <p class="for">For ${audience.map(escapeHtml).join(', ')}</p>
            <p class="meta">${meta.filter(Boolean).map(escapeHtml).join(' · ')}</p>${
                before.length
                    ? `
            <p class="meta">After ${before.map(other => `<a href="${attr(hrefOf(other))}">${escapeHtml(other.label)}: ${escapeHtml(other.title)}</a>`).join(', ')}</p>`
                    : ''
            }${(item.tags ?? []).length ? `
            <p class="tags">${item.tags.map(tag => `<span>${escapeHtml(tag)}</span>`).join('')}</p>` : ''}
          </article>`;
    };

    const folderCard = collection => `
          <a class="folder" href="${attr(`${up}${collection.slug}/`)}">
            ${folderIcon}
            <h2>${escapeHtml(collection.title)}</h2>
            <p>${escapeHtml(collection.description)}</p>
            <p class="meta">${collection.presentations.length ? count(collection.presentations.length) : 'Empty for now'}</p>
          </a>`;

    const title = folder ? `${folder.title} · Chap presentations` : 'Chap presentations';
    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content="${attr(folder?.description ?? 'Every Chap presentation and piece of learning material, in one place')}" />
    <link rel="icon" type="image/svg+xml" href="${up}chap-icon.svg" />
    <title>${escapeHtml(title)}</title>
    <style>
      :root { --ink: #15364e; --text: #212934; --muted: #5c6977; --line: #d5dce3; --accent: #0d47a1; --accent-soft: #e8f0fb; }
      * { box-sizing: border-box; }
      body { margin: 0; font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: var(--text); background: #e9eef3; }
      header { display: flex; align-items: center; gap: 10px; padding: 14px 24px; background: white; border-bottom: 1px solid var(--line); color: var(--ink); }
      header a { display: flex; align-items: center; gap: 10px; color: inherit; text-decoration: none; }
      header img { height: 26px; }
      main { max-width: 1100px; margin: 0 auto; padding: 32px 16px 64px; }
      h1 { margin: 0 0 6px; color: var(--ink); font-size: 30px; }
      .crumb { margin: 0 0 10px; font-size: 15px; }
      .crumb a { color: var(--accent); }
      .lede { margin: 0 0 24px; color: var(--muted); font-size: 17px; max-width: 680px; line-height: 1.5; }
      .find { display: grid; gap: 10px; margin: 0 0 28px; }
      .search { width: 100%; max-width: 520px; padding: 10px 14px; border: 1px solid var(--line); border-radius: 8px; background: white; color: var(--text); font: inherit; font-size: 16px; }
      .search:focus { outline: 2px solid var(--accent); outline-offset: 1px; border-color: transparent; }
      .filter { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
      .filter-label { min-width: 52px; color: var(--muted); font-size: 14px; font-weight: 600; }
      .filter button { padding: 5px 12px; border: 1px solid var(--line); border-radius: 999px; background: white; color: var(--text); font: inherit; font-size: 14px; cursor: pointer; }
      .filter button[aria-pressed='true'] { border-color: var(--accent); background: var(--accent); color: white; }
      .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 16px; }
      .folder { display: block; padding: 20px 22px; border: 1px solid var(--line); border-radius: 10px; background: white; color: inherit; text-decoration: none; }
      .folder:hover { border-color: var(--accent); box-shadow: 0 6px 18px rgba(13, 71, 161, 0.12); }
      .folder h2 { margin: 6px 0 6px; color: var(--ink); font-size: 20px; }
      .folder p { margin: 0 0 8px; line-height: 1.45; }
      .folder-icon { width: 30px; height: 30px; fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.4; }
      .card { position: relative; padding: 22px; border: 1px solid var(--line); border-radius: 10px; background: white; }
      .card:hover { border-color: var(--accent); box-shadow: 0 6px 18px rgba(13, 71, 161, 0.12); }
      .card h3 { margin: 4px 0 8px; font-size: 20px; }
      .card h3 a { color: var(--ink); text-decoration: none; }
      .card h3 a::after { content: ''; position: absolute; inset: 0; }
      .card p { margin: 0 0 10px; line-height: 1.45; }
      .card .meta a { position: relative; z-index: 1; color: var(--accent); }
      .label { color: var(--accent); font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; }
      .label .in { color: var(--muted); }
      .for { font-weight: 600; color: var(--ink); }
      .meta { color: var(--muted); font-size: 14px; }
      .tags { display: flex; flex-wrap: wrap; gap: 6px; }
      .tags span { padding: 2px 8px; border-radius: 999px; background: var(--accent-soft); color: var(--accent); font-size: 12px; }
      .empty { color: var(--muted); }
      [hidden] { display: none !important; }
    </style>
  </head>
  <body>
    <header><a href="${up}"><img src="${up}chap-icon.svg" alt="" /><strong>Chap</strong> presentations</a></header>
    <main>${
        folder
            ? `
      <p class="crumb"><a href="${up}">All folders</a> / ${escapeHtml(folder.title)}</p>
      <h1>${escapeHtml(folder.title)}</h1>
      <p class="lede">${escapeHtml(folder.description)}</p>`
            : `
      <h1>Chap presentations</h1>
      <p class="lede">All Chap presentations and learning material, in one place. Everything here is public.</p>`
    }
      <div class="find"${listed.length ? '' : ' hidden'}>
        <input class="search" type="search" placeholder="${folder ? `Search ${attr(folder.title.toLowerCase())}` : 'Search all presentations'}" aria-label="Search presentations" />${filter('audience', 'For', 'Everyone')}${filter('level', 'Level', 'Any level')}
      </div>${
          folder
              ? ''
              : `
      <div class="grid folders">${collections.map(folderCard).join('')}
      </div>`
      }
      <div class="grid results"${folder ? '' : ' hidden'}>${listed.map(card).join('')}
      </div>
      <p class="empty" hidden>${listed.length ? 'Nothing matches. Try another word or filter.' : 'Nothing here yet.'}</p>
    </main>
    <script>
      const params = new URLSearchParams(location.search);
      const search = document.querySelector('.search');
      const folders = document.querySelector('.folders');
      const results = document.querySelector('.results');
      const chosen = { audience: params.get('for') ?? '', level: params.get('level') ?? '' };
      search.value = params.get('q') ?? '';
      const apply = () => {
        document.querySelectorAll('[data-filter]').forEach(group => {
          const key = group.dataset.filter;
          if (!group.querySelector('[data-value="' + CSS.escape(chosen[key]) + '"]')) chosen[key] = '';
          group.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.value === chosen[key])));
        });
        const words = search.value.toLowerCase().split(/\\s+/).filter(Boolean);
        const finding = words.length > 0 || chosen.audience !== '' || chosen.level !== '';
        let visible = 0;
        results.querySelectorAll('.card').forEach(card => {
          const show = words.every(word => card.dataset.search.includes(word))
            && (!chosen.audience || card.dataset.audience.split(' ').includes(chosen.audience))
            && (!chosen.level || card.dataset.level === chosen.level);
          card.hidden = !show;
          if (show) visible += 1;
        });
        if (folders) { folders.hidden = finding; results.hidden = !finding; }
        document.querySelector('.empty').hidden = visible > 0 || (folders && !finding);
        const next = new URLSearchParams();
        if (search.value.trim()) next.set('q', search.value.trim());
        if (chosen.audience) next.set('for', chosen.audience);
        if (chosen.level) next.set('level', chosen.level);
        history.replaceState(null, '', next.size ? '?' + next : location.pathname);
      };
      search.addEventListener('input', apply);
      document.querySelectorAll('[data-filter] button').forEach(button =>
        button.addEventListener('click', () => { chosen[button.closest('[data-filter]').dataset.filter] = button.dataset.value; apply(); }));
      apply();
    </script>
  </body>
</html>
`;
}
