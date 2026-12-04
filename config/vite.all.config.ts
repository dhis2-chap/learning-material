import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ConfigEnv, Plugin, UserConfig } from 'vite';
import { listCollections, SERIES, TOPICS } from '../scripts/lib/presentations.mjs';
import { loadTranslations, translateSeries } from '../scripts/lib/translations.mjs';
import { siteLanguage } from './i18n/plugin';
import { renderPage, renderSeriesListPage, renderSeriesPage, renderTopicPage, renderTopicsPage } from '../scripts/lib/site-page.mjs';
import { presentationConfig } from './vite';

/**
 * `pnpm dev` without a slug: every presentation in one dev server, at the same paths as the built site
 * (/learning-material/<collection>/<slug>/), with the overview, topic and series pages around them. The presentations live in
 * `material/`, so anything else under /learning-material/ is served from there.
 */
const repo = join(import.meta.dirname, '..');
export const ALL_PORT = 5190;
/** `pnpm dev --lang fr`: every deck and the series pages in that language, at the usual paths. */
const lang = siteLanguage();

const allPresentations = (): Plugin => ({
    name: 'learning-material:all-presentations',
    // Each index.html loads /src/main.tsx, which is relative to its own folder when one presentation is the root.
    transformIndexHtml: { order: 'pre', handler: html => html.replace('src="/src/main.tsx"', 'src="./src/main.tsx"') },
    configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
            const path = req.url?.split('?')[0] ?? '';
            if (path === '/') {
                res.writeHead(302, { Location: '/learning-material/' });
                return res.end();
            }
            // The site was served at /presentations/ until November 2026; keep old links working, as the server does.
            if (path === '/presentations' || path.startsWith('/presentations/')) {
                res.writeHead(301, { Location: `/learning-material${req.url!.slice('/presentations'.length)}` });
                return res.end();
            }
            if (path === '/learning-material/chap-icon.svg') {
                res.setHeader('Content-Type', 'image/svg+xml');
                return res.end(await readFile(join(repo, 'packages/deck/src/assets/chap-icon.svg')));
            }
            const page = /^\/learning-material\/(?:([a-z0-9-]+)\/(?:([a-z0-9-]+)\/)?)?$/.exec(path);
            const collections = page && (await listCollections(repo));
            if (page && collections) {
                const [, first, second] = page;
                const { vocabulary } = collections;
                const topic = first === TOPICS && second ? collections.topics.find(item => item.slug === second) : undefined;
                const series = first === SERIES && second ? collections.series.find(item => item.slug === second) : undefined;
                const html =
                    first === TOPICS && !second
                        ? renderTopicsPage({ collections, vocabulary })
                        : topic
                          ? renderTopicPage({ collections, vocabulary, topic })
                          : first === SERIES && !second
                            ? renderSeriesListPage({ collections })
                            : series
                              ? renderSeriesPage(lang ? { ...translateSeries({ series, collections, vocabulary, lang, translate: (await loadTranslations(repo, lang)).translate, folder: false }), lang: undefined } : { collections, vocabulary, series })
                              : !second && (!first || collections.some(collection => collection.slug === first))
                                ? renderPage({ collections, vocabulary, depth: first ? 1 : 0, only: first })
                                : undefined;
                if (html) {
                    res.setHeader('Content-Type', 'text/html');
                    return res.end(html);
                }
            }
            if (path.startsWith('/learning-material/')) req.url = `/material/${req.url!.slice('/learning-material/'.length)}`;
            next();
        });
    },
});

export default (env: ConfigEnv): UserConfig => {
    const config = presentationConfig({ port: ALL_PORT })(env);
    return { ...config, root: repo, appType: 'mpa', plugins: [...(config.plugins ?? []), allPresentations()] };
};
