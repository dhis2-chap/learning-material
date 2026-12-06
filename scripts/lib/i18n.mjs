// Extraction of the text to translate, for `pnpm i18n` (scripts/i18n.mjs): one en.pot for all learning material. The
// same scanner and options as `d2-app-scripts i18n` in the modeling app, so the .po files Transifex sends back fit.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import gettextParser from 'gettext-parser';
import scanner from 'i18next-scanner';
import ts from 'typescript';

/** The shared packages with text of their own, first in en.pot; the presentations follow in the order of the site. */
export const PACKAGES = ['deck', 'data', 'teaching', 'slides'];

export const sourceFiles = dir => readdirSync(dir, { recursive: true })
    .filter(file => /\.(ts|tsx)$/.test(file) && !/(\.test\.|__tests__|\.d\.ts$)/.test(file))
    .sort()
    .map(file => join(dir, file));

/** The text marked with `i18n.t('…')` or `N_('…')` in one source, in order: `{ English: English }`, plurals as `key_plural`. */
export const extract = source => {
    const parser = new scanner.Parser({
        keepRemoved: false,
        keySeparator: false,
        nsSeparator: false,
        sort: false,
        func: { list: ['i18n.t', 'N_'], extensions: ['.ts', '.tsx'] },
        defaultValue: (lng, ns, key, options) => options.defaultValue || key,
    });
    parser.parseFuncFromString(source);
    return parser.get().en?.translation ?? {};
};

/**
 * The entries of en.pot from `files` (`{ path, source }`, in the order translators should meet them): each text once,
 * where it first appears, with the files that use it. A plural is one entry with `msgid_plural`.
 */
export const entriesOf = files => {
    const entries = new Map();
    for (const { path, source } of files) {
        const strings = extract(source);
        for (const [key, value] of Object.entries(strings)) {
            if (key.endsWith('_plural') && `${key.slice(0, -'_plural'.length)}` in strings) continue;
            const plural = strings[`${key}_plural`];
            const entry = entries.get(key) ?? { msgid: key, ...(plural === undefined ? { msgstr: [value] } : { msgid_plural: key, msgstr: [value, plural] }), files: [] };
            if (!entry.files.includes(path)) entry.files.push(path);
            entries.set(key, entry);
        }
    }
    return [...entries.values()];
};

/**
 * en.pot: the English as the translation too (as the modeling app's), which also gives English its plurals; `#:` names
 * the files a text is in, so translators see which presentation it belongs to.
 */
export const potOf = (entries, created = new Date().toISOString()) => `${gettextParser.po.compile({
    charset: 'utf-8',
    // Lower case: gettext-parser writes the names in their usual form, and loses the charset otherwise.
    headers: {
        'project-id-version': 'learning-material',
        'mime-version': '1.0',
        'content-type': 'text/plain; charset=utf-8',
        'content-transfer-encoding': '8bit',
        'plural-forms': 'nplurals=2; plural=(n != 1)',
        'pot-creation-date': created,
    },
    translations: { '': Object.fromEntries(entries.map(({ files, ...entry }) => [entry.msgid, { ...entry, comments: { reference: files.join('\n') } }])) },
}).toString()}\n`;

/** The pot without its header, to compare what it says, not when it was made. */
export const potBody = pot => pot.slice(pot.indexOf('\n\n') + 2);

/** The creation date in a pot's header, kept when the pot is written again with the same text. */
export const potCreated = pot => /"POT-Creation-Date: ([^\\"]+)/.exec(pot)?.[1];

/** Props whose text is shown, so a plain string there is text left unmarked. */
const TEXT_PROPS = new Set([
    'title', 'lede', 'kicker', 'eyebrow', 'label', 'question', 'caption', 'note', 'help', 'missing', 'header',
    'aria-label', 'alt', 'placeholder', 'xLabel', 'yLabel', 'nameLabel',
]);

const LETTER = /\p{L}/u;

/**
 * Text written straight into JSX, which `i18n.t` cannot reach: `<p>Some text</p>` or `title="Some text"`. Write
 * `{i18n.t('Some text')}` instead, or `{'CRPS'}` for text that is the same in every language.
 */
export const unmarkedText = (file, source) => {
    const found = [];
    const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const report = (node, text) => {
        const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart());
        found.push(`${file}:${line + 1}: ${text.replace(/\s+/g, ' ').trim().slice(0, 80)}`);
    };
    const visit = node => {
        if (ts.isJsxText(node) && LETTER.test(node.text)) report(node, node.text);
        if (ts.isJsxAttribute(node) && node.initializer && ts.isStringLiteral(node.initializer)
            && TEXT_PROPS.has(node.name.getText(sourceFile)) && LETTER.test(node.initializer.text)) {
            report(node, `${node.name.getText(sourceFile)}="${node.initializer.text}"`);
        }
        ts.forEachChild(node, visit);
    };
    visit(sourceFile);
    return found;
};

const VALUE = /{{[^{}]*}}/g;
const TAG = /<(\/?)([a-zA-Z][\w-]*)\s*(\/?)>/g;
const sorted = (text, pattern) => (text.match(pattern) ?? []).map(token => token.replace(/\s+/g, '')).sort().join(' ');

/** Tags closed in another order than they were opened, `</strong>…<strong>`, which `rich` would show as text. */
const crossed = text => {
    const open = [];
    for (const [, closing, name, selfClosing] of text.matchAll(TAG)) {
        if (selfClosing || name === 'br') continue;
        if (!closing) open.push(name);
        else if (open.pop() !== name) return true;
    }
    return open.length > 0;
};

/**
 * What would break a slide in one translation of `english`: a value (`{{count}}`) or a tag (`<strong>`, `<link/>`)
 * lost, added or misspelt, or tags crossed. Word order is free: values and tags may move.
 */
export const translationProblems = (english, translation) => {
    const problems = [];
    if (sorted(english, VALUE) !== sorted(translation, VALUE)) problems.push(`values ${sorted(translation, VALUE) || 'none'}, not ${sorted(english, VALUE) || 'none'}`);
    if (sorted(english, TAG) !== sorted(translation, TAG)) problems.push(`tags ${sorted(translation, TAG) || 'none'}, not ${sorted(english, TAG) || 'none'}`);
    else if (crossed(translation) && !crossed(english)) problems.push('tags closed in the wrong order');
    return problems;
};

/** The translations in a `<lang>.po` that would break a slide, against `en.pot`: `["<msgid>: <problem>", …]`. */
export const catalogProblems = (pot, po) => {
    const sources = gettextParser.po.parse(pot).translations[''];
    return Object.values(gettextParser.po.parse(po).translations['']).flatMap(entry => {
        const source = sources[entry.msgid];
        if (!entry.msgid || !source) return [];
        return entry.msgstr.flatMap((text, form) => {
            if (!text) return [];
            const english = source.msgid_plural ? source.msgstr[Math.min(form, 1)] : source.msgid;
            return translationProblems(english, text).map(problem => `${JSON.stringify(entry.msgid)}${source.msgid_plural ? ` [${form}]` : ''}: ${problem}`);
        });
    });
};

/**
 * A `<lang>.po` from Transifex without the names of the people who translated it: the `# Translators:` comment at the
 * top and the `Last-Translator` header. The repository is public; the names stay in Transifex.
 */
export const withoutTranslatorNames = po => po.replace(/^(#.*\n)+/, '').replace(/^"Last-Translator: [^"\n]*"\n/m, '');

const translated = entry => Boolean(entry?.msgstr?.length) && entry.msgstr.every(Boolean);

/**
 * The translations of `local` (a parsed `<lang>.po`, its `translations['']`) that `remote` (what Transifex has) has
 * none for, for texts `pot` still has: `{ added: [entry], problems: ["<msgid>: <problem>"] }`, the problems being those
 * that would break a slide. A text Transifex has translated is never in `added`, whatever the repository says.
 */
export const newTranslations = (pot, local, remote) => {
    const problems = [];
    const added = Object.values(local).filter(entry => {
        const source = pot[entry.msgid];
        if (!entry.msgid || !source || !translated(entry) || translated(remote[entry.msgid])) return false;
        entry.msgstr.forEach((text, form) => {
            const english = source.msgid_plural ? source.msgstr[Math.min(form, 1)] : entry.msgid;
            for (const problem of translationProblems(english, text)) problems.push(`${JSON.stringify(entry.msgid)}: ${problem}`);
        });
        return true;
    });
    return { added, problems };
};
