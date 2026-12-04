// pnpm i18n extract   write en.pot for everything that is translated, and bring every <lang>.po in step with it
// pnpm i18n status    how far each translation has come
// pnpm i18n check     fail on a translation that cannot be shown; say what is not translated yet (part of pnpm check)
// pnpm i18n build     build every translated presentation in its languages, into dist/<lang>/ (part of pnpm build)
//
// Material is translated when its presentation.yaml (or series.yaml) says `languages: [fr]`. The texts are found in
// the source (config/i18n/units.ts), so slides are written as before, in English. The catalogs are gettext files,
// the format Transifex takes: en.pot is the source file of a resource, <lang>.po its translations.
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { potOf, REPO, templates } from '../config/i18n/catalogs';
import { checkTranslation } from '../config/i18n/units';
import { listCollections } from './lib/presentations.mjs';
import { formatPo, mergePo, parsePo, progress, translationOf } from './lib/po.mjs';
import { loadTranslations } from './lib/translations.mjs';

const read = (path: string) => readFile(join(REPO, path), 'utf8').catch(() => null);
const command = process.argv[2];

const catalogs = async () => {
    const result = [];
    for (const template of await templates()) {
        const pot = formatPo(potOf(template));
        const languages = [];
        for (const lang of template.languages) {
            const path = `${template.folder}/${lang}.po`;
            const old = await read(path);
            const merged = mergePo(potOf(template), old === null ? undefined : parsePo(old), lang);
            languages.push({ lang, path, old, merged, text: formatPo(merged) });
        }
        result.push({ template, pot, potPath: `${template.folder}/en.pot`, languages });
    }
    return result;
};

const table = (rows: string[][]) => {
    const widths = rows[0].map((_, column) => Math.max(...rows.map(row => row[column].length)));
    return rows.map(row => row.map((cell, column) => (column ? cell.padStart(widths[column]) : cell.padEnd(widths[column]))).join('  ')).join('\n');
};

/**
 * .tx/config, what the Transifex client reads: one resource per catalog, en.pot as its source file and <lang>.po as
 * its translations. Written here so it always lists the catalogs there are. Nothing uses it until someone runs `tx`.
 */
const TRANSIFEX_PROJECT = 'o:hisp-uio:p:chap-learning-material';
const transifexConfig = (folders: { folder: string; project: string }[]) =>
    `# Written by pnpm i18n extract; do not edit. The project (${TRANSIFEX_PROJECT}) is set in scripts/i18n.ts.\n[main]\nhost = https://app.transifex.com\n\n` +
    folders.map(({ folder, project }) => `[${TRANSIFEX_PROJECT}:r:${project}]\nfile_filter = ${folder}/<lang>.po\nsource_file = ${folder}/en.pot\nsource_lang = en\ntype = PO\n`).join('\n');

if (command === 'extract') {
    const all = await catalogs();
    await mkdir(join(REPO, '.tx'), { recursive: true });
    await writeFile(join(REPO, '.tx/config'), transifexConfig(all.map(item => item.template)));
    for (const { template, pot, potPath, languages } of all) {
        await mkdir(join(REPO, template.folder), { recursive: true });
        const changed = (await read(potPath)) !== pot;
        await writeFile(join(REPO, potPath), pot);
        for (const { path, text } of languages) await writeFile(join(REPO, path), text);
        console.log(`${changed ? 'updated  ' : 'unchanged'} ${potPath} (${template.entries.length} texts; ${template.languages.join(', ')})`);
    }
} else if (command === 'status') {
    const rows = [['catalog', 'texts', 'translated', 'to review', 'missing']];
    for (const { languages } of await catalogs()) {
        for (const { path, merged } of languages) {
            const { total, translated, fuzzy, untranslated } = progress(merged);
            rows.push([path, String(total), `${translated} (${total ? Math.round((translated / total) * 100) : 100}%)`, String(fuzzy), String(untranslated)]);
        }
    }
    console.log(table(rows));
    console.log('\n"to review": the English text changed; the old translation is kept as a guess (fuzzy) and not shown.');
} else if (command === 'check') {
    const problems: string[] = [];
    const stale: string[] = [];
    const all = await catalogs();
    for (const { pot, potPath, languages } of all) {
        if ((await read(potPath)) !== pot) stale.push(potPath);
        for (const { path, old, merged, text } of languages) {
            if (old === null) problems.push(`${path} is missing: run pnpm i18n extract`);
            else if (old !== text) stale.push(path);
            for (const entry of merged.entries) {
                const translation = translationOf(entry);
                const problem = translation === undefined ? undefined : checkTranslation(entry.msgid, translation);
                if (problem) problems.push(`${path}: "${entry.msgid}": ${problem}`);
            }
        }
    }
    for (const lang of new Set(all.flatMap(item => item.template.languages))) {
        for (const { msgid, files, translations } of (await loadTranslations(REPO, lang)).conflicts) {
            problems.push(`"${msgid}" has two translations: "${translations[0]}" in ${files[0]} and "${translations[1]}" in ${files[1]}. One English text has one translation`);
        }
    }
    if (stale.length) console.warn(`English text has changed since these were written; the changed texts show in English until pnpm i18n extract is run and they are translated:\n  ${stale.join('\n  ')}\n`);
    if (problems.length) {
        console.error(`Translations:\n  ${problems.join('\n  ')}`);
        process.exit(1);
    }
    console.log(`translations: ${all.length} catalogs fine`);
} else if (command === 'build') {
    for (const item of (await listCollections(REPO)).flatMap(collection => collection.presentations)) {
        for (const lang of item.languages ?? []) {
            console.log(`\n${item.path} in ${lang}`);
            const { status } = spawnSync('pnpm', ['exec', 'vite', 'build', '--outDir', `dist/${lang}`], { cwd: join(REPO, 'material', item.path), stdio: 'inherit', env: { ...process.env, SITE_LANG: lang } });
            if (status) process.exit(status ?? 1);
        }
    }
} else {
    console.error('Usage: pnpm i18n extract | status | check | build');
    process.exit(1);
}
