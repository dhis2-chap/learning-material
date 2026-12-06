// Extraction of the text to translate, for `pnpm i18n` (scripts/i18n.mjs). The same libraries and options as
// `d2-app-scripts i18n` in the modeling app, so en.pot and the .po files Transifex sends back stay compatible.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gettextToI18next, i18nextToPot } from 'i18next-conv';
import scanner from 'i18next-scanner';
import ts from 'typescript';

/** The shared packages with text of their own; each presentation is a translation unit too. */
export const PACKAGES = ['deck', 'data', 'teaching', 'slides'];

export const sourceFiles = dir => readdirSync(dir, { recursive: true })
    .filter(file => /\.(ts|tsx)$/.test(file) && !/(\.test\.|__tests__|\.d\.ts$)/.test(file))
    .sort()
    .map(file => join(dir, file));

/** The text marked with `i18n.t('…')` or `N_('…')` in these sources: `{ English: English }`, plurals as `key_plural`. */
export const extract = sources => {
    const parser = new scanner.Parser({
        keepRemoved: false,
        keySeparator: false,
        nsSeparator: false,
        sort: true,
        func: { list: ['i18n.t', 'N_'], extensions: ['.ts', '.tsx'] },
        defaultValue: (lng, ns, key, options) => options.defaultValue || key,
    });
    for (const source of sources) parser.parseFuncFromString(source);
    return parser.get().en?.translation ?? {};
};

/**
 * i18next-conv reads a `_` in a key as the start of a context (`msgctxt`), which would cut `n_lags` or a model id
 * such as `configurable_baseline_model` out of the text translators see. Text here has no context, so the separator
 * is one that text never has (gettext's own).
 */
export const NO_CONTEXT = { ctxSeparator: '\u0004' };

export const potOf = async strings => `${await i18nextToPot('en', JSON.stringify(strings), NO_CONTEXT)}\n`;

/** The text an en.pot holds, to compare with what the sources mark now. */
export const potStrings = async pot => JSON.parse(await gettextToI18next('en', pot, NO_CONTEXT));

export const sameStrings = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

/** The Transifex resource of a unit: `learning-material-session-1-en-pot`, `learning-material-deck-en-pot`. */
export const resourceOf = unit => `learning-material-${unit.name}-en-pot`;

/** `.tx/config`: one resource per unit in the modeling app's Transifex project, as chap-frontend and chap-core have. */
export const txConfig = units => [
    '[main]',
    'host = https://www.transifex.com',
    'lang_map = fa_AF: prs, uz@Cyrl: uz_UZ_Cyrl, uz@Latn: uz_UZ_Latn',
    ...units.flatMap(unit => [
        '',
        `[o:hisp-uio:p:modeling-app:r:${resourceOf(unit)}]`,
        `file_filter  = ${unit.dir}/i18n/<lang>.po`,
        `source_file  = ${unit.dir}/i18n/en.pot`,
        'source_lang  = en',
        'type         = PO',
        'minimum_perc = 0',
    ]),
    '',
].join('\n');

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
