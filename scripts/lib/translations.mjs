// Where the catalogs are and what they say, for the site scripts and the translate plugin (config/i18n).
// A catalog sits next to what it translates: material/<collection>/<slug>/i18n/, packages/<name>/i18n/,
// material/series/<slug>/i18n/ and material/i18n/ (the words around the cards: kinds, "min", the vocabulary).
// Each holds en.pot (the English texts, written by `pnpm i18n extract`) and <lang>.po (the translations).
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { MATERIAL_LINE, RECORDING_LINE } from './presentations.mjs';
import { parsePo, translationOf } from './po.mjs';

const SKIP = new Set(['node_modules', 'dist', 'site', 'vendor', '.git']);

/** Every `i18n` folder under material/ and packages/. */
export async function catalogFolders(root) {
    const found = [];
    const walk = async folder => {
        for (const entry of await readdir(folder, { withFileTypes: true }).catch(() => [])) {
            if (!entry.isDirectory() || SKIP.has(entry.name)) continue;
            const path = join(folder, entry.name);
            if (entry.name === 'i18n') found.push(path);
            else if (entry.name !== 'src') await walk(path);
        }
    };
    await walk(join(root, 'material'));
    await walk(join(root, 'packages'));
    return found.sort();
}

/**
 * Every translation into `lang`, from all catalogs: English text to translated text. One English text has one
 * translation everywhere, so a slide another deck takes by its title is found under the same title there.
 * `conflicts` lists the texts two catalogs translate differently; the first one read wins.
 */
export async function loadTranslations(root, lang) {
    const texts = new Map();
    const from = new Map();
    const conflicts = [];
    for (const folder of await catalogFolders(root)) {
        const text = await readFile(join(folder, `${lang}.po`), 'utf8').catch(() => null);
        if (text === null) continue;
        const file = relative(root, join(folder, `${lang}.po`));
        for (const entry of parsePo(text).entries) {
            const translation = translationOf(entry);
            if (translation === undefined) continue;
            if (texts.has(entry.msgid) && texts.get(entry.msgid) !== translation) {
                conflicts.push({ msgid: entry.msgid, files: [from.get(entry.msgid), file], translations: [texts.get(entry.msgid), translation] });
                continue;
            }
            texts.set(entry.msgid, translation);
            from.set(entry.msgid, file);
        }
    }
    return { texts, conflicts, translate: msgid => texts.get(msgid) };
}

const squash = text => text.replace(/\s+/g, ' ').trim();

/** The fields of presentation.yaml a reader sees on a card. */
export const PRESENTATION_FIELDS = ['title', 'label', 'summary'];
/** The fields of series.yaml a reader sees. */
export const SERIES_FIELDS = ['title', 'summary', 'when'];

/** The blocks of a Markdown text: paragraphs and headings between empty lines. `{{material …}}` lines are not text. */
const markdownBlocks = text => {
    const blocks = [];
    let lines = [];
    const flush = () => {
        if (lines.length) blocks.push({ text: lines.join('\n'), block: true });
        lines = [];
    };
    for (const line of text.split('\n')) {
        if (!line.trim() || MATERIAL_LINE.test(line) || RECORDING_LINE.test(line)) {
            flush();
            blocks.push({ text: line, block: false });
        } else lines.push(line);
    }
    flush();
    return blocks;
};

/** A block as a translator sees it: a heading without its `#`, a paragraph on one line. */
const blockText = text => {
    const [, mark = '', body] = /^(\s*#+\s+)?([\s\S]*)$/.exec(text);
    return { mark, msgid: squash(body) };
};

/** The texts of a Markdown page, in order. */
export const markdownTexts = text => markdownBlocks(text).filter(item => item.block).map(item => blockText(item.text).msgid);

/** A Markdown page with every block that `translate` knows in the other language. */
export const translateMarkdown = (text, translate) =>
    markdownBlocks(text)
        .map(item => {
            if (!item.block) return item.text;
            const { mark, msgid } = blockText(item.text);
            return mark + (translate(msgid) ?? msgid);
        })
        .join('\n');

/** The texts of one presentation's card. */
export const presentationTexts = item => PRESENTATION_FIELDS.map(key => item[key]).filter(value => typeof value === 'string' && value.trim()).map(squash);

/** The texts of a series: what series.yaml shows, then the page. */
export const seriesTexts = series => [...SERIES_FIELDS.map(key => series[key]).filter(value => typeof value === 'string' && value.trim()).map(squash), ...markdownTexts(series.text)];

const translateFields = (item, fields, translate) =>
    Object.fromEntries(fields.filter(key => typeof item[key] === 'string').map(key => [key, translate(squash(item[key])) ?? item[key]]));

/**
 * A presentation as its card shows it in another language. Its link goes to the deck in that language, which the
 * built site has one folder down (`<slug>/fr/`); `pnpm dev --lang fr` serves it in the deck's own place (`folder: false`).
 */
export const translatePresentation = (item, lang, translate, folder = true) =>
    (item.languages ?? []).includes(lang) ? { ...item, ...translateFields(item, PRESENTATION_FIELDS, translate), path: folder ? `${item.path}/${lang}` : item.path } : item;

/** The words of the vocabulary a card shows. */
export const VOCABULARY_SHOWN = ['kind', 'delivery'];
export const vocabularyTexts = vocabulary => VOCABULARY_SHOWN.flatMap(key => Object.values(vocabulary[key] ?? {}));
export const translateVocabulary = (vocabulary, translate) => ({
    ...vocabulary,
    ...Object.fromEntries(VOCABULARY_SHOWN.map(key => [key, Object.fromEntries(Object.entries(vocabulary[key] ?? {}).map(([value, label]) => [value, translate(label) ?? label]))])),
});

/**
 * A series as its page shows it in another language: its title, summary and text, the cards of its material (each
 * linking to the deck in that language, when it has one) and the words around them. What is not translated yet stays English.
 */
export function translateSeries({ series, collections, vocabulary, lang, translate, folder = true }) {
    const inLang = item => translatePresentation(item, lang, translate, folder);
    return {
        lang,
        t: text => translate(text) ?? text,
        vocabulary: translateVocabulary(vocabulary, translate),
        series: {
            ...series,
            ...translateFields(series, SERIES_FIELDS, translate),
            parts: series.parts.map(part => (part.kind === 'markdown' ? { ...part, text: translateMarkdown(part.text, translate) } : part)),
            presentations: series.presentations.map(inLang),
        },
        collections,
    };
}
