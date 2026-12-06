// The site's pages. The root (`only` unset) shows the topics, then collections as folders; a folder page (`only` = a
// collection slug) lists its presentations. Both have a search field and audience/level filters that run in the
// browser: on the root, searching or filtering swaps the folders for a flat list of matches across every collection.
// `?q=<text>&for=<audience>&level=<level>` in the URL preselects them, so a filtered view can be shared as a link.
// `renderTopicsPage` lists the topics and `renderTopicPage` shows one: its text, its links and the material on it.
// `renderSeriesListPage` lists the series and `renderSeriesPage` shows one: its links, then its text with the material
// as cards where the text puts it.
import { readdirSync } from 'node:fs';
import { marked } from 'marked';
import { escapeHtml, linkHref, linkLabel, SERIES, seriesOf, TOPICS } from './presentations.mjs';

const attr = escapeHtml;

const folderIcon = `<svg class="folder-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4.6l2 2.2h8.4A1.5 1.5 0 0 1 21 8.7v9.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/></svg>`;
const count = n => `${n} ${n === 1 ? 'item' : 'items'}`;

const styles = `
      :root { --ink: #15364e; --text: #212934; --muted: #5c6977; --line: #d5dce3; --accent: #0d47a1; --accent-soft: #e8f0fb; --practice: #1a7f4b; --practice-soft: #f3faf6; --extra: #1565c0; --extra-soft: #eef5fd; --recording: #7a3ea8; --recording-soft: #f8f4fc; }
      * { box-sizing: border-box; }
      body { margin: 0; font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: var(--text); background: #e9eef3; }
      header { display: flex; align-items: center; gap: 10px; padding: 14px 24px; background: white; border-bottom: 1px solid var(--line); color: var(--ink); }
      header a { display: flex; align-items: center; gap: 10px; color: inherit; text-decoration: none; }
      header img { height: 26px; }
      .language { display: flex; align-items: center; gap: 10px; margin-left: auto; color: var(--muted); font-size: 14px; }
      .language-box { position: relative; display: flex; align-items: center; }
      .language-box:hover, .language-box:focus-within { color: var(--accent); }
      .language-note { margin: 0; padding: 8px 24px; border-bottom: 1px solid var(--line); background: var(--accent-soft); color: var(--ink); font-size: 14px; text-align: right; }
      @media (max-width: 560px) { .language-label { display: none; } .language-note { text-align: left; } }
      .language svg { position: absolute; left: 11px; width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.6; pointer-events: none; }
      .language select { padding: 7px 30px 7px 34px; border: 1px solid var(--line); border-radius: 8px; background: white url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M5 8l5 5 5-5' fill='none' stroke='%235c6977' stroke-width='1.6'/%3E%3C/svg%3E") no-repeat right 8px center / 16px; color: inherit; font: inherit; font-size: 14px; cursor: pointer; appearance: none; -webkit-appearance: none; }
      .language select:hover { border-color: var(--accent); }
      .language select:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
      main { max-width: 1100px; margin: 0 auto; padding: 32px 16px 64px; }
      h1 { margin: 0 0 6px; color: var(--ink); font-size: 30px; }
      h2.section { margin: 36px 0 12px; color: var(--ink); font-size: 22px; }
      h2.section.first { margin-top: 0; }
      .crumb { margin: 0 0 10px; font-size: 15px; }
      .crumb a { color: var(--accent); }
      .lede { margin: 0 0 24px; color: var(--muted); font-size: 17px; max-width: 680px; line-height: 1.5; }
      .intro { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 16px 32px; margin: 0 0 28px; }
      .intro > div { flex: 1 1 340px; }
      .intro .lede { margin: 0; }
      .find { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 8px; flex: 0 0 auto; padding-top: 6px; }
      .search { width: 200px; max-width: 100%; padding: 8px 12px; border: 1px solid var(--line); border-radius: 8px; background: white; color: var(--text); font: inherit; font-size: 15px; }
      .search:focus, .filter:focus { outline: 2px solid var(--accent); outline-offset: 1px; border-color: transparent; }
      .filter { padding: 8px 32px 8px 12px; border: 1px solid var(--line); border-radius: 8px; background: white url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M5 8l5 5 5-5' fill='none' stroke='%235c6977' stroke-width='1.6'/%3E%3C/svg%3E") no-repeat right 8px center / 16px; color: var(--text); font: inherit; font-size: 15px; cursor: pointer; appearance: none; -webkit-appearance: none; }
      .filter[data-active='true'] { border-color: var(--accent); color: var(--accent); font-weight: 600; }
      @media (min-width: 761px) { .find { flex-wrap: nowrap; } }
      @media (max-width: 760px) { .find { justify-content: flex-start; } .search { width: 100%; } }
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
      .card .meta a, .card .topics a { position: relative; z-index: 1; }
      .card .meta a { color: var(--accent); }
      .label { color: var(--accent); font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; }
      .card .label { display: flex; align-items: center; gap: 8px; }
      .kind-icon { flex: none; width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
      .card .summary { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
      .card.kind-practice { border-top: 4px solid var(--practice); background: var(--practice-soft); }
      .card.kind-practice .label { color: var(--practice); }
      .card.kind-practice:hover { border-color: var(--practice); }
      .card.kind-extra { border-top: 4px solid var(--extra); background: var(--extra-soft); }
      .card.kind-extra .label { color: var(--extra); }
      .card.kind-extra:hover { border-color: var(--extra); }
      .card.kind-recording { border-top: 4px solid var(--recording); background: var(--recording-soft); }
      .card.kind-recording .label { color: var(--recording); }
      .card.kind-recording:hover { border-color: var(--recording); }
      .label .in { color: var(--muted); }
      .meta { color: var(--muted); font-size: 14px; }
      .tags, .topics { display: flex; flex-wrap: wrap; gap: 6px; }
      .tags span { padding: 2px 8px; border-radius: 999px; background: var(--accent-soft); color: var(--accent); font-size: 12px; }
      .topics a { padding: 2px 10px; border: 1px solid var(--accent); border-radius: 999px; color: var(--accent); font-size: 12px; font-weight: 600; text-decoration: none; }
      .topics a.in-series { background: var(--accent-soft); }
      .when { margin: 0 0 8px; color: var(--muted); font-size: 14px; font-weight: 600; }
      .topics a:hover { background: var(--accent); color: white; }
      .status { display: inline-block; padding: 2px 10px; border-radius: 999px; background: var(--accent-soft); color: var(--accent); font-size: 13px; font-weight: 600; vertical-align: middle; }
      .topic-head { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin: 0 0 6px; }
      .topic-head h1 { margin: 0; }
      .prose { max-width: 760px; margin: 24px 0 0; padding: 4px 28px; border: 1px solid var(--line); border-radius: 10px; background: white; line-height: 1.55; }
      .prose h2 { margin: 24px 0 8px; color: var(--ink); font-size: 20px; }
      .prose h3 { margin: 18px 0 6px; color: var(--ink); font-size: 17px; }
      .prose p, .prose li { margin: 0 0 10px; }
      .prose ul, .prose ol { padding-left: 22px; }
      .prose a { color: var(--accent); }
      .prose code { padding: 1px 5px; border-radius: 4px; background: var(--accent-soft); font-size: 0.92em; }
      .prose img { max-width: 100%; }
      .series-text { max-width: 760px; line-height: 1.55; }
      .series-text h2 { margin: 40px 0 6px; padding-top: 20px; border-top: 1px solid var(--line); color: var(--ink); font-size: 24px; }
      .series-text h2:first-child { margin-top: 28px; }
      .series-text h3 { margin: 20px 0 6px; color: var(--ink); font-size: 18px; }
      .series-text p, .series-text li { margin: 0 0 10px; }
      .series-text ul, .series-text ol { padding-left: 22px; }
      .series-text a { color: var(--accent); }
      .series-text code { padding: 1px 5px; border-radius: 4px; background: var(--accent-soft); font-size: 0.92em; }
      .series-text img { max-width: 100%; }
      .series-material { margin: 14px 0 8px; }
      .links { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 16px; }
      .links section { padding: 18px 22px; border: 1px solid var(--line); border-radius: 10px; background: white; }
      .links h3 { margin: 0 0 10px; color: var(--ink); font-size: 16px; }
      .links ul { margin: 0; padding-left: 18px; line-height: 1.5; }
      .links li { margin: 0 0 6px; }
      .links a { color: var(--accent); }
      .links .key { color: var(--muted); font-size: 13px; }
      .empty { color: var(--muted); }
      footer { max-width: 1100px; margin: 0 auto; padding: 0 16px 40px; color: var(--muted); font-size: 14px; line-height: 1.5; }
      footer a { color: var(--accent); }
      [hidden] { display: none !important; }
`;

/** The languages the presentations are translated into, `i18n/<lang>.po`, English first, as the deck offers them. */
const languages = () => ['en', ...readdirSync(new URL('../../i18n/', import.meta.url)).filter(file => file.endsWith('.po')).map(file => file.slice(0, -3)).sort()];

/** The name of a language in that language, as a menu shows it: `fr` is "Français" (packages/deck/src/i18n.ts). */
const languageName = code => {
    const tag = code.replace(/_/g, '-');
    try {
        const name = new Intl.DisplayNames([tag], { type: 'language' }).of(tag) ?? code;
        return name.charAt(0).toLocaleUpperCase(tag) + name.slice(1);
    } catch {
        return code;
    }
};

/** The name of a language in English, for the line under the header: `fr` is "French". */
const englishName = code => {
    try {
        return new Intl.DisplayNames(['en'], { type: 'language' }).of(code.replace(/_/g, '-')) ?? code;
    } catch {
        return code;
    }
};

/**
 * The language to open presentations in. The pages stay in English; the choice is kept in the browser, under the key
 * the deck's own language switch uses (LANGUAGE_KEY in packages/deck/src/i18n.ts), and added to every link to a
 * presentation as `?lang=`. `?lang=fr` on a page chooses French too.
 */
const languagePicker = () => {
    const codes = languages();
    if (codes.length < 2) return { html: '', note: '', script: '' };
    const html = `
      <label class="language">
        <span class="language-label">Presentations in</span>
        <span class="language-box">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/></svg>
          <select aria-label="Language of the presentations">${codes.map(code => `<option value="${attr(code)}" data-english="${attr(englishName(code))}">${escapeHtml(languageName(code))}</option>`).join('')}</select>
        </span>
      </label>`;
    const note = `
    <p class="language-note" hidden>The presentations open in <strong></strong>. This page is in English.</p>`;
    const script = `
    <script>
      (() => {
        const KEY = 'learning-material-language';
        const select = document.querySelector('.language select');
        const known = code => code && select.querySelector('option[value="' + CSS.escape(code) + '"]') ? code : null;
        const remember = code => { try { localStorage.setItem(KEY, code); } catch {} };
        const fromUrl = known(new URLSearchParams(location.search).get('lang')?.replace(/-/g, '_'));
        let saved = null;
        try { saved = known(localStorage.getItem(KEY)); } catch {}
        if (fromUrl) remember(fromUrl);
        const note = document.querySelector('.language-note');
        const apply = language => {
          select.value = language;
          note.hidden = language === 'en';
          note.querySelector('strong').textContent = select.selectedOptions[0]?.dataset.english ?? language;
          document.querySelectorAll('a[data-deck]').forEach(link => {
            const url = new URL(link.getAttribute('href'), location.href);
            if (language === 'en') url.searchParams.delete('lang');
            else url.searchParams.set('lang', language);
            link.href = url.href;
          });
        };
        select.addEventListener('change', () => { remember(select.value); apply(select.value); });
        apply(fromUrl ?? saved ?? 'en');
      })();
    </script>`;
    return { html, note, script };
};

/** The page around any content: head, header bar and styles. `up` is the relative path to the site root. */
const shell = ({ up, title, description, body, script = '' }) => {
    const language = languagePicker();
    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content="${attr(description)}" />
    <link rel="icon" type="image/svg+xml" href="${up}chap-icon.svg" />
    <title>${escapeHtml(title)}</title>
    <style>${styles}    </style>
  </head>
  <body>
    <header><a href="${up}"><img src="${up}chap-icon.svg" alt="" /><strong>Chap</strong> learning material</a>${language.html}</header>${language.note}
    <main>${body}
    </main>
    <footer>The material is free to reuse under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>: give credit to Chap learning material. The code is under GPL-3.0, in <a href="https://github.com/dhis2-chap/learning-material">dhis2-chap/learning-material</a>.</footer>${language.script}${script}
  </body>
</html>
`;
};

/** Line icons for each `kind` in the vocabulary, drawn on a 24-unit grid. */
const KIND_ICONS = {
    slides: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8"/>',
    practice: '<path d="M4 20h4L19 9a2.1 2.1 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    extra: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    guide: '<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
    tool: '<path d="M4 20V11M10 20V5M16 20v-6M2 20h20"/>',
    recording: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10 9v6l5-3z"/>',
};
const kindIcon = kind => `<svg class="kind-icon" viewBox="0 0 24 24" aria-hidden="true">${KIND_ICONS[kind] ?? KIND_ICONS.slides}</svg>`;

/** Short words for the card; the vocabulary's longer names stay in the filters. */
const SHORT_DELIVERY = { live: 'Live', 'self-paced': 'Self-paced' };

/**
 * A presentation's card: what it is (icon and kind), its label, title and summary, one line with length and how it is
 * run, and the series and topics it belongs to (`onSeries` leaves out the chip of the series page it is on).
 * Audience, level and tags stay out of sight: the filter and the search use them.
 */
const presentationCard = ({ item, up, vocabulary, collections, topics, onSeries }) => {
    const hrefOf = other => `${up}${other.path}/`;
    const collection = collections.find(other => other.slug === item.collection);
    const kind = item.kind ?? 'slides';
    const kindName = vocabulary.kind?.[kind] ?? 'Slides';
    const meta = [kindName, `${item.duration} min`, item.delivery.map((value, index) => { const word = SHORT_DELIVERY[value] ?? vocabulary.delivery[value]; return index ? word.toLowerCase() : word; }).join(' or ')];
    const audience = item.audience.map(value => vocabulary.audience[value]);
    const onTopics = (item.topics ?? []).map(slug => topics.find(topic => topic.slug === slug)).filter(Boolean);
    const inSeries = seriesOf(item, collections.series).filter(series => series.slug !== onSeries);
    const searchText = [item.title, item.label, item.summary, item.slug, kindName, collection?.title, ...audience, ...(item.tags ?? []), ...onTopics.map(topic => topic.title), ...inSeries.map(series => series.title)]
        .join(' ')
        .toLowerCase();
    return `
          <article class="card kind-${attr(kind)}" data-audience="${attr(item.audience.join(' '))}" data-level="${attr(item.level)}" data-search="${attr(searchText)}">
            <p class="label">${kindIcon(kind)}<span>${escapeHtml(item.label)}</span></p>
            <h3><a data-deck href="${attr(hrefOf(item))}">${escapeHtml(item.title)}</a></h3>
            <p class="summary">${escapeHtml(item.summary)}</p>
            <p class="meta">${meta.filter(Boolean).map(escapeHtml).join(' · ')}</p>${
                onTopics.length || inSeries.length
                    ? `
            <p class="topics">${inSeries.map(series => `<a class="in-series" href="${attr(`${up}${series.path}/`)}">${escapeHtml(series.title)}</a>`).join('')}${onTopics.map(topic => `<a href="${attr(`${up}${topic.path}/`)}">${escapeHtml(topic.title)}</a>`).join('')}</p>`
                    : ''
            }
          </article>`;
};

/** A recording kept elsewhere, as a card on a series page: it opens in a new tab, and says where it goes. */
const recordingCard = ({ url, title }) => {
    const host = URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, '') : '';
    return `
          <article class="card kind-recording">
            <p class="label">${kindIcon('recording')}<span>Recording</span></p>
            <h3><a href="${attr(url)}" target="_blank" rel="noopener">${escapeHtml(title)}</a></h3>
            <p class="meta">${escapeHtml(['Video', host && `opens on ${host}`].filter(Boolean).join(' · '))}</p>
          </article>`;
};

const seriesCard = ({ series, up }) => `
          <a class="folder" href="${attr(`${up}${series.path}/`)}">
            <h2>${escapeHtml(series.title)}</h2>${series.when ? `
            <p class="when">${escapeHtml(series.when)}</p>` : ''}
            <p>${escapeHtml(series.summary)}</p>
            <p class="meta">${series.presentations.length ? count(series.presentations.length) : 'Nothing listed yet'}</p>
          </a>`;

/** A topic's or a series' links, grouped by kind in the vocabulary's order. */
const linkGroups = (links, vocabulary) =>
    Object.entries(vocabulary['link-kind'] ?? {})
        .map(([kind, name]) => [name, links.filter(link => link.kind === kind)])
        .filter(([, items]) => items.length)
        .map(
            ([name, items]) => `
        <section>
          <h3>${escapeHtml(name)}</h3>
          <ul>${items
              .map(link => `
            <li><a href="${attr(linkHref(link))}">${escapeHtml(linkLabel(link))}</a>${link.title && link.key ? ` <span class="key">${escapeHtml(link.key)}</span>` : ''}</li>`)
              .join('')}
          </ul>
        </section>`,
        )
        .join('');

const topicCard = ({ topic, up, vocabulary }) => `
          <a class="folder" href="${attr(`${up}${topic.path}/`)}">
            <span class="status">${escapeHtml(vocabulary['topic-status'][topic.status] ?? topic.status)}</span>
            <h2>${escapeHtml(topic.title)}</h2>
            <p>${escapeHtml(topic.summary)}</p>
            <p class="meta">${[topic.presentations.length ? count(topic.presentations.length) : '', topic.links.length ? `${topic.links.length} ${topic.links.length === 1 ? 'link' : 'links'}` : '']
                .filter(Boolean)
                .join(' · ') || 'Nothing linked yet'}</p>
          </a>`;

/** The search field and filters, and the script that runs them. */
const finder = ({ listed, vocabulary, placeholder, hasFolders }) => {
    const filter = (key, label, everyone) => {
        const options = Object.entries(vocabulary[key]).filter(([value]) => listed.some(item => [item[key]].flat().includes(value)));
        if (options.length < 2) return '';
        return `
        <select class="filter" aria-label="${attr(label)}" data-filter="${key}">
          <option value="">${escapeHtml(label)}: ${escapeHtml(everyone)}</option>${options
              .map(([value, name]) => `<option value="${attr(value)}">${escapeHtml(label)}: ${escapeHtml(name)}</option>`)
              .join('')}
        </select>`;
    };
    const html = `
      <div class="find"${listed.length ? '' : ' hidden'}>
        <input class="search" type="search" placeholder="${attr(placeholder)}" aria-label="Search material" />${filter('audience', 'For', 'Everyone')}${filter('level', 'Level', 'Any level')}
      </div>`;
    const script = `
    <script>
      const params = new URLSearchParams(location.search);
      const search = document.querySelector('.search');
      const browse = ${hasFolders ? "document.querySelector('.browse')" : 'null'};
      const results = document.querySelector('.results');
      const chosen = { audience: params.get('for') ?? '', level: params.get('level') ?? '' };
      search.value = params.get('q') ?? '';
      const apply = () => {
        document.querySelectorAll('[data-filter]').forEach(select => {
          const key = select.dataset.filter;
          if (!select.querySelector('option[value="' + CSS.escape(chosen[key]) + '"]')) chosen[key] = '';
          select.value = chosen[key];
          select.dataset.active = String(chosen[key] !== '');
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
        if (browse) { browse.hidden = finding; results.hidden = !finding; }
        document.querySelector('.empty').hidden = visible > 0 || (browse && !finding);
        const next = new URLSearchParams();
        if (search.value.trim()) next.set('q', search.value.trim());
        if (chosen.audience) next.set('for', chosen.audience);
        if (chosen.level) next.set('level', chosen.level);
        history.replaceState(null, '', next.size ? '?' + next : location.pathname);
      };
      search.addEventListener('input', apply);
      document.querySelectorAll('[data-filter]').forEach(select =>
        select.addEventListener('change', () => { chosen[select.dataset.filter] = select.value; apply(); }));
      apply();
    </script>`;
    return { html, script };
};

/** The root page (the topics, then every collection as a folder) or one collection's folder page. */
export function renderPage({ collections, vocabulary, depth, only }) {
    const up = depth ? '../'.repeat(depth) : './';
    const topics = collections.topics ?? [];
    const series = collections.series ?? [];
    const folder = only ? collections.find(collection => collection.slug === only) : undefined;
    const all = collections.flatMap(collection => collection.presentations);
    const listed = folder ? folder.presentations : all;
    const card = item => presentationCard({ item, up, vocabulary, collections, topics });

    const folderCard = collection => `
          <a class="folder" href="${attr(`${up}${collection.slug}/`)}">
            ${folderIcon}
            <h2>${escapeHtml(collection.title)}</h2>
            <p>${escapeHtml(collection.description)}</p>
            <p class="meta">${collection.presentations.length ? count(collection.presentations.length) : 'Empty for now'}</p>
          </a>`;

    const find = finder({ listed, vocabulary, placeholder: folder ? `Search ${folder.title.toLowerCase()}` : 'Search all material', hasFolders: !folder });
    const body = `
      <div class="intro">
        <div>${
            folder
                ? `
          <p class="crumb"><a href="${up}">All folders</a> / ${escapeHtml(folder.title)}</p>
          <h1>${escapeHtml(folder.title)}</h1>
          <p class="lede">${escapeHtml(folder.description)}</p>`
                : `
          <h1>Chap learning material</h1>
          <p class="lede">Presentations, guides, quizzes and topics about Chap, in one place. Everything here is public.</p>`
        }
        </div>${find.html}
      </div>${
        folder
            ? ''
            : `
      <div class="browse">${
          series.length
              ? `
      <h2 class="section first" id="series"><a href="${up}${SERIES}/" style="color: inherit; text-decoration: none">Series</a></h2>
      <p class="lede">Webinar series and workshops: presentations that belong together, taken in order.</p>
      <div class="grid series-grid">${series.map(item => seriesCard({ series: item, up })).join('')}
      </div>`
              : ''
      }${
          topics.length
              ? `
      <h2 class="section${series.length ? '' : ' first'}" id="topics"><a href="${up}${TOPICS}/" style="color: inherit; text-decoration: none">Topics</a></h2>
      <p class="lede">Some bigger topics the team is working on, where we are happy for contributions.</p>
      <div class="grid topics-grid">${topics.map(topic => topicCard({ topic, up, vocabulary })).join('')}
      </div>`
              : ''
      }${series.length || topics.length ? `
      <h2 class="section">Material</h2>` : ''}
      <div class="grid folders">${collections.map(folderCard).join('')}
      </div>
      </div>`
    }
      <div class="grid results"${folder ? '' : ' hidden'}>${listed.map(card).join('')}
      </div>
      <p class="empty" hidden>${listed.length ? 'Nothing matches. Try another word or filter.' : 'Nothing here yet.'}</p>`;
    return shell({
        up,
        title: folder ? `${folder.title} · Chap learning material` : 'Chap learning material',
        description: folder?.description ?? 'Every piece of Chap learning material, in one place',
        body,
        script: find.script,
    });
}

/** The list of every topic, at /topics/. */
export function renderTopicsPage({ collections, vocabulary }) {
    const up = '../';
    const topics = collections.topics ?? [];
    const body = `
      <p class="crumb"><a href="${up}">All folders</a> / Topics</p>
      <h1>Topics</h1>
      <p class="lede">Some bigger topics the team is working on, where we are happy for contributions.</p>${
          topics.length
              ? `
      <div class="grid">${topics.map(topic => topicCard({ topic, up, vocabulary })).join('')}
      </div>`
              : `
      <p class="empty">No topics yet.</p>`
      }`;
    return shell({ up, title: 'Topics · Chap learning material', description: 'What the Chap team is working on', body });
}

/** One topic, at /topics/<slug>/: its links grouped by kind first, then its short text, then the material that points at it. */
export function renderTopicPage({ collections, vocabulary, topic }) {
    const up = '../../';
    const topics = collections.topics ?? [];
    const groups = linkGroups(topic.links, vocabulary);
    const related = topic.related.map(slug => topics.find(other => other.slug === slug)).filter(Boolean);
    const cards = topic.presentations.map(item => presentationCard({ item, up, vocabulary, collections, topics })).join('');
    const body = `
      <p class="crumb"><a href="${up}">All folders</a> / <a href="${up}${TOPICS}/">Topics</a> / ${escapeHtml(topic.title)}</p>
      <div class="topic-head"><h1>${escapeHtml(topic.title)}</h1><span class="status">${escapeHtml(vocabulary['topic-status'][topic.status] ?? topic.status)}</span></div>
      <p class="lede">${escapeHtml(topic.summary)}</p>${
          topic.objective
              ? `
      <p class="meta">Roadmap objective: <code>${escapeHtml(topic.objective)}</code></p>`
              : ''
      }
${
          groups
              ? `
      <div class="links">${groups}
      </div>`
              : ''
      }
      <article class="prose">
${marked.parse(topic.text, { async: false })}
      </article>
      <h2 class="section">Material on this topic</h2>${
          cards
              ? `
      <div class="grid">${cards}
      </div>`
              : `
      <p class="empty">No presentation points at this topic yet. Add <code>topics: [${escapeHtml(topic.slug)}]</code> to a presentation.yaml.</p>`
      }${
          related.length
              ? `
      <h2 class="section">Related topics</h2>
      <div class="grid">${related.map(other => topicCard({ topic: other, up, vocabulary })).join('')}
      </div>`
              : ''
      }`;
    return shell({ up, title: `${topic.title} · Chap learning material`, description: topic.summary, body });
}

/** The list of every series, at /series/. */
export function renderSeriesListPage({ collections }) {
    const up = '../';
    const series = collections.series ?? [];
    const body = `
      <p class="crumb"><a href="${up}">All folders</a> / Series</p>
      <h1>Series</h1>
      <p class="lede">Webinar series and workshops: presentations that belong together, taken in order.</p>${
          series.length
              ? `
      <div class="grid">${series.map(item => seriesCard({ series: item, up })).join('')}
      </div>`
              : `
      <p class="empty">No series yet.</p>`
      }`;
    return shell({ up, title: 'Series · Chap learning material', description: 'Webinar series and workshops about Chap', body });
}

/**
 * One series, at /series/<slug>/: when it runs and its links, then its text (series.md) with the material as cards
 * where a `{{material slug, slug}}` line puts it, and a recording as a card where a `{{recording url, title}}` line
 * puts it. Material that was not built is left out.
 */
export function renderSeriesPage({ collections, vocabulary, series }) {
    const up = '../../';
    const topics = collections.topics ?? [];
    const groups = linkGroups(series.links, vocabulary);
    const card = item => presentationCard({ item, up, vocabulary, collections, topics, onSeries: series.slug });
    // Blocks that follow each other share a row of cards: a session's material, then its recording.
    const rows = [];
    for (const part of series.parts) {
        const last = rows[rows.length - 1];
        if (part.kind === 'markdown') rows.push(part);
        else if (last?.kind === 'cards') last.blocks.push(part);
        else rows.push({ kind: 'cards', blocks: [part] });
    }
    const cardsOf = block =>
        block.kind === 'recording' ? [recordingCard(block)] : block.slugs.map(slug => series.presentations.find(item => item.slug === slug)).filter(Boolean).map(card);
    const content = rows
        .map(row => {
            if (row.kind === 'markdown') return `
      <div class="series-text">
${marked.parse(row.text, { async: false })}
      </div>`;
            const cards = row.blocks.flatMap(cardsOf).join('');
            return cards ? `
      <div class="grid series-material">${cards}
      </div>` : '';
        })
        .join('');
    const body = `
      <p class="crumb"><a href="${up}">All folders</a> / <a href="${up}${SERIES}/">Series</a> / ${escapeHtml(series.title)}</p>
      <h1>${escapeHtml(series.title)}</h1>${series.when ? `
      <p class="when">${escapeHtml(series.when)}</p>` : ''}
      <p class="lede">${escapeHtml(series.summary)}</p>${
          groups
              ? `
      <div class="links">${groups}
      </div>`
              : ''
      }${
          content ||
          `
      <p class="empty">Nothing here yet. Write series.md, with <code>{{material &lt;slug&gt;}}</code> where the material goes.</p>`
      }`;
    return shell({ up, title: `${series.title} · Chap learning material`, description: series.summary, body });
}
