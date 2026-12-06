// pnpm i18n [--check] [<folder>]: extract the text to translate to i18n/en.pot, one file for all learning material:
// the text the sources mark with i18n.t('…') or N_('…'), the shared packages first, then the presentations in the
// order of the site, each text once with the files it is in. Translators work on it in Transifex (resource
// learning-material-en-pot of project modeling-app of hisp-uio, see .tx/config), which sends back i18n/<lang>.po.
// Text written straight into JSX is reported, since it cannot be translated. --check changes nothing and fails when
// en.pot is behind the sources or text is left unmarked; with a folder it only reports unmarked text there. It also
// fails on a translation in i18n/<lang>.po that would break a slide: a {{value}} or <tag> lost or misspelt.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeck } from './lib/export.mjs';
import { catalogProblems, entriesOf, PACKAGES, potBody, potCreated, potOf, sourceFiles, unmarkedText } from './lib/i18n.mjs';
import { listPresentations } from './lib/presentations.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const check = process.argv.includes('--check');
const only = process.argv.slice(2).find(arg => !arg.startsWith('--'))?.replace(/\/+$/, '');

// Only decks load translations: other pages (the glossary, whose terms are translated where they are defined) do not.
const dirs = PACKAGES.map(name => `packages/${name}`);
for (const presentation of await listPresentations(root)) {
    if (await isDeck(root, presentation)) dirs.push(`material/${presentation.path}`);
}

const files = dirs.flatMap(dir => sourceFiles(join(root, dir, 'src'))).map(file => ({ path: relative(root, file), source: readFileSync(file, 'utf8') }));
const inFolder = files.filter(file => !only || file.path.startsWith(`${only}/`));
if (only && !inFolder.length) {
    console.error(`No presentation or package with text in ${only}.`);
    process.exit(1);
}
const unmarked = inFolder.flatMap(file => unmarkedText(file.path, file.source));
if (unmarked.length > 0) {
    console.error(`Text not marked for translation: write {i18n.t('…')}, or {'…'} for text that is the same in every language.\n  ${unmarked.join('\n  ')}`);
}

let stale = false;
if (!only) {
    const potPath = join(root, 'i18n', 'en.pot');
    const saved = existsSync(potPath) ? readFileSync(potPath, 'utf8') : '';
    const entries = entriesOf(files);
    const pot = potOf(entries, potCreated(saved));
    stale = potBody(pot) !== potBody(saved);
    if (stale && check) console.error('i18n/en.pot is behind the sources; run pnpm i18n and commit it.');
    if (stale && !check) {
        mkdirSync(join(root, 'i18n'), { recursive: true });
        writeFileSync(potPath, potOf(entries));
        console.log(`i18n/en.pot: ${entries.length} texts`);
    }
}
let broken = 0;
if (!only) {
    const pot = readFileSync(join(root, 'i18n', 'en.pot'), 'utf8');
    for (const file of readdirSync(join(root, 'i18n')).filter(name => name.endsWith('.po')).sort()) {
        const problems = catalogProblems(pot, readFileSync(join(root, 'i18n', file), 'utf8'));
        if (problems.length) console.error(`i18n/${file}: translations that would break a slide; fix them in Transifex and pull again.\n  ${problems.join('\n  ')}`);
        broken += problems.length;
    }
}
if (unmarked.length > 0 || (check && stale) || broken > 0) process.exit(1);
