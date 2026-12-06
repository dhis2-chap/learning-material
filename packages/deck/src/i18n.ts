import i18n from '@dhis2/d2-i18n';

/**
 * Translation, as in the modeling app and chap-blocks: `i18n` is the one `@dhis2/d2-i18n` instance they share, the
 * English text is the key, and a missing translation shows the English. `pnpm i18n` extracts the text marked with
 * `i18n.t('…')` and `N_('…')` to `i18n/en.pot` in each presentation and package; translators work on it in Transifex,
 * which sends back `i18n/<lang>.po`. `?lang=fr` shows a presentation in French, when it has French.
 */

// React escapes what it renders; i18next's own escaping would show `&amp;` for `&` in a value.
i18n.services.interpolator.init({ interpolation: { ...i18n.options.interpolation, escapeValue: false } });

export { i18n };

/**
 * Marks text for translation without translating it: for text set when a module loads (slide titles, parts, questions,
 * constants), before the language is known. Translate it where it is shown, with `i18n.t(value)`. Slide titles stay
 * English in the code, since `takeSlides` and the slide feedback find slides by them.
 */
export const N_ = (text: string) => text;

/**
 * The translations: the shared packages' and every presentation's, since a deck shows slides and questions taken
 * from other presentations (takeSlides, imported questions) and their text is in those catalogs. Each `.po` is its own
 * chunk, loaded only for the language asked for.
 */
const CATALOGS = Object.entries({
    ...import.meta.glob('../../*/i18n/*.po'),
    ...import.meta.glob('../../../material/*/*/i18n/*.po'),
} as Record<string, () => Promise<{ default: Record<string, string> }>>);

/** English: only the plurals of each `en.pot` (config/translations.ts), small enough to come with the deck. */
const ENGLISH = Object.values({
    ...import.meta.glob('../../*/i18n/en.pot', { eager: true, import: 'default' }),
    ...import.meta.glob('../../../material/*/*/i18n/en.pot', { eager: true, import: 'default' }),
} as Record<string, Record<string, string>>);
for (const bundle of ENGLISH) i18n.addResourceBundle('en', 'translation', bundle, true, false);

const codeOf = (path: string) => path.replace(/^.*\//, '').replace(/\.po$/, '');

/**
 * The languages, `fr` or `pt_BR`, that the presentation `slug` itself is translated to, English first: the text of
 * the packages (buttons, shared views) or of slides it takes from others is not worth a switch on its own.
 */
export const languages = (slug: string) =>
    ['en', ...new Set(CATALOGS.map(([path]) => path).filter(path => path.includes(`/${slug}/i18n/`)).map(codeOf).sort())];

/** `?lang=` of the page, as Transifex names languages (`pt_BR`; `pt-BR` works too). */
export const languageFromUrl = (search = window.location.search) => new URLSearchParams(search).get('lang')?.replace(/-/g, '_') || 'en';

/** The query that keeps the language when a link drops the rest of the URL: `&lang=fr`, or nothing in English. */
export const languageQuery = (prefix: '?' | '&' = '&') => (i18n.language && i18n.language !== 'en' ? `${prefix}lang=${i18n.language}` : '');

/** A dev-only check that all text is marked: `?lang=pseudo` puts ⟦ ⟧ around every translated text. */
const PSEUDO = 'pseudo';

/**
 * Loads the language of the page (`?lang=`) before anything is shown. `pt_BR` also loads `pt`, which fills what
 * `pt_BR` has not translated.
 */
export const setLanguage = async (language = languageFromUrl()) => {
    const wanted = [...new Set([language.split('_')[0], language])];
    await Promise.all(CATALOGS.filter(([path]) => wanted.includes(codeOf(path))).map(async ([path, load]) => {
        i18n.addResourceBundle(codeOf(path), 'translation', (await load()).default, true, false);
    }));
    if (import.meta.env.DEV && language === PSEUDO) {
        // Once: in development main.tsx runs again after an edit, and this with it.
        const pseudo = i18n as typeof i18n & { pseudo?: boolean };
        if (pseudo.pseudo) return;
        pseudo.pseudo = true;
        const translate = i18n.t.bind(i18n);
        i18n.t = ((...args: Parameters<typeof translate>) => `⟦${translate(...args)}⟧`) as typeof i18n.t;
        return;
    }
    await i18n.changeLanguage(language);
    const tag = language.replace(/_/g, '-');
    document.documentElement.lang = tag;
    // i18next knows right-to-left languages by their BCP 47 tag (`ar-IQ`, not `ar_IQ`), but not Sorani Kurdish.
    document.documentElement.dir = language.split('_')[0] === 'ckb' ? 'rtl' : i18n.dir(tag);
};

/** The name of a language in that language: `fr` is "français". */
export const languageName = (code: string) => {
    try {
        return new Intl.DisplayNames([code.replace(/_/g, '-')], { type: 'language' }).of(code.replace(/_/g, '-')) ?? code;
    } catch {
        return code;
    }
};
