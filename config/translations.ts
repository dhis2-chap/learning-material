import { gettextToI18next } from 'i18next-conv';
import type { Plugin } from 'vite';

/**
 * Translations as i18next wants them, from `<lang>.po` as Transifex sends them: `{ "English": "Français" }`, with
 * untranslated text left out so it shows in English. `en.pot` gives only its plurals, the one thing English needs
 * from it (`key_plural`); every other English text is its own key.
 */
export const catalogToBundle = async (file: string, source: string): Promise<Record<string, string>> => {
    const language = file.replace(/^.*\//, '').replace(/\.pot?$/, '');
    const bundle = JSON.parse(await gettextToI18next(language, source, { skipUntranslated: true, ctxSeparator: '\u0004' })) as Record<string, string>;
    if (!file.endsWith('.pot')) return bundle;
    const plurals = Object.keys(bundle).filter(key => key.endsWith('_plural')).flatMap(key => [key, key.slice(0, -'_plural'.length)]);
    return Object.fromEntries(plurals.filter(key => key in bundle).map(key => [key, bundle[key]]));
};

/** Lets the deck `import()` a `.po` or `.pot` file (packages/deck/src/i18n.ts). */
export const translationsPlugin = (): Plugin => ({
    name: 'learning-material:translations',
    async transform(source, id) {
        if (!/\.pot?$/.test(id)) return null;
        return { code: `export default ${JSON.stringify(await catalogToBundle(id, source))};`, map: null };
    },
});
