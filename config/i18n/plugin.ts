import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { parse } from 'yaml';
import { loadTranslations } from '../../scripts/lib/translations.mjs';
import { REPO } from './catalogs';
import { translateSource } from './units';

/** The language this build or dev server is in (`SITE_LANG=fr`), or undefined for English. */
export const siteLanguage = () => process.env.SITE_LANG || undefined;

/** The languages the presentation in `dir` is translated into (`languages` in its presentation.yaml). */
export const languagesOf = (dir: string): string[] => {
    try {
        return parse(readFileSync(join(dir, 'presentation.yaml'), 'utf8'))?.languages ?? [];
    } catch {
        return [];
    }
};

/**
 * Builds a deck in another language: every source file of this repository goes through `translateSource` before it
 * is compiled, with the translations of all catalogs (`<lang>.po`). A text without a translation stays English.
 * The source files are not changed, and the English build never runs this.
 */
export const translatePlugin = (lang: string): Plugin => {
    let translations: Awaited<ReturnType<typeof loadTranslations>> | undefined;
    const problems = new Set<string>();
    return {
        name: 'learning-material:translate',
        enforce: 'pre',
        async buildStart() {
            translations = await loadTranslations(REPO, lang);
            for (const { msgid, files } of translations.conflicts) this.warn(`"${msgid}" is translated differently in ${files.join(' and ')}; the first is used`);
        },
        transformIndexHtml: html => html.replace('<html lang="en">', `<html lang="${lang}">`),
        async transform(code, id) {
            const file = id.split('?')[0];
            if (!/\.tsx?$/.test(file) || !file.startsWith(REPO) || /node_modules|\/vendor\/|\/__tests__\//.test(file)) return;
            translations ??= await loadTranslations(REPO, lang);
            const { source, count } = translateSource(code, file, translations.translate, message => {
                if (!problems.has(message)) this.warn(`${lang}: ${message}`);
                problems.add(message);
            });
            return count ? { code: source, map: null } : undefined;
        },
        // A saved translation shows at once in `pnpm dev --lang <lang>`.
        configureServer(server) {
            server.watcher.add(join(REPO, 'material/**/i18n/*.po'));
            server.watcher.add(join(REPO, 'packages/*/i18n/*.po'));
            server.watcher.on('change', path => {
                if (!path.endsWith(`${lang}.po`)) return;
                translations = undefined;
                server.moduleGraph.invalidateAll();
                server.ws.send({ type: 'full-reload' });
            });
        },
    };
};
