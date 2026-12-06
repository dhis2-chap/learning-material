// pnpm i18n [--check]: extract the text to translate. Each presentation, and each shared package with text, gets
// i18n/en.pot with the text its sources mark with i18n.t('…') or N_('…'), rewritten only when that text changes.
// Translators work on it in Transifex (project modeling-app of hisp-uio, as the modeling app and Chap Core), which
// sends back i18n/<lang>.po; .tx/config, written here too, lists the resources. Text written straight into JSX is
// reported, since it cannot be translated. --check changes nothing and fails when en.pot or .tx/config is behind the
// sources, or when text is left unmarked. A folder (`pnpm i18n --check material/presentations/session-1`) checks only
// the units in it.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeck } from './lib/export.mjs';
import { extract, PACKAGES, potOf, potStrings, sameStrings, sourceFiles, txConfig, unmarkedText } from './lib/i18n.mjs';
import { listPresentations } from './lib/presentations.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const check = process.argv.includes('--check');
const only = process.argv.slice(2).find(arg => !arg.startsWith('--'))?.replace(/\/+$/, '');

// Only decks load translations: other pages (the glossary, whose terms are translated where they are defined) do not.
const presentations = [];
for (const presentation of await listPresentations(root)) {
    if (await isDeck(root, presentation)) presentations.push({ name: presentation.slug, dir: `material/${presentation.path}` });
}
const candidates = [...PACKAGES.map(name => ({ name, dir: `packages/${name}` })), ...presentations]
    .filter(unit => !only || unit.dir === only || unit.dir.startsWith(`${only}/`));
if (only && !candidates.length) {
    console.error(`No presentation or package with text in ${only}.`);
    process.exit(1);
}

const units = [];
const stale = [];
const unmarked = [];
for (const unit of candidates) {
    const files = sourceFiles(join(root, unit.dir, 'src'));
    const sources = files.map(file => readFileSync(file, 'utf8'));
    files.forEach((file, i) => unmarked.push(...unmarkedText(relative(root, file), sources[i])));
    const strings = extract(sources);
    const potPath = join(root, unit.dir, 'i18n', 'en.pot');
    const saved = existsSync(potPath) ? await potStrings(readFileSync(potPath, 'utf8')) : {};
    if (Object.keys(strings).length > 0 || existsSync(potPath)) units.push(unit);
    if (sameStrings(strings, saved)) continue;
    stale.push(`${unit.dir}/i18n/en.pot`);
    if (check) continue;
    mkdirSync(join(root, unit.dir, 'i18n'), { recursive: true });
    writeFileSync(potPath, await potOf(strings));
    console.log(`${unit.dir}/i18n/en.pot: ${Object.keys(strings).length} texts`);
}

const txPath = join(root, '.tx', 'config');
const tx = txConfig(units);
if (!only && (existsSync(txPath) ? readFileSync(txPath, 'utf8') : '') !== tx) {
    stale.push('.tx/config');
    if (!check) {
        mkdirSync(join(root, '.tx'), { recursive: true });
        writeFileSync(txPath, tx);
        console.log(`.tx/config: ${units.length} resources`);
    }
}

if (unmarked.length > 0) {
    console.error(`Text not marked for translation: write {i18n.t('…')}, or {'…'} for text that is the same in every language.\n  ${unmarked.join('\n  ')}`);
}
if (check && stale.length > 0) console.error(`Behind the sources; run pnpm i18n and commit:\n  ${stale.join('\n  ')}`);
if (unmarked.length > 0 || (check && stale.length > 0)) process.exit(1);
