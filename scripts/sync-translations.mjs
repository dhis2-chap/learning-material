// pnpm translations:sync: brings i18n/ and Transifex (hisp-uio/modeling-app, learning-material-en-pot) in step.
//
//   1. Uploads i18n/en.pot, so translators see new texts (tx push -s --branch main).
//   2. Uploads the translations in i18n/<lang>.po for texts Transifex has not translated yet: those made in the
//      repository, with the translate skill, by someone without Transifex access. A text Transifex has a translation
//      for keeps it: what people translate and review there is never overwritten from here. To change it, change it in
//      Transifex.
//   3. Downloads every language in i18n/ back into i18n/<lang>.po, without the names of the translators (no personal
//      details in the repository), and checks that nothing uploaded in step 2 went missing.
//
// It needs a Transifex token: ~/.transifexrc, or TX_TOKEN (the workflow .github/workflows/sync-translations.yml).
// `--dry-run` downloads and says what it would upload, and changes nothing.
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import gettextParser from 'gettext-parser';
import { newTranslations, withoutTranslatorNames } from './lib/i18n.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dryRun = process.argv.includes('--dry-run');
const BRANCH = ['--branch', 'main'];

const tx = (cwd, ...args) => {
    console.log(`$ tx ${args.join(' ')}`);
    const run = spawnSync('tx', args, { cwd, stdio: 'inherit' });
    if (run.error?.code === 'ENOENT') throw new Error('The Transifex CLI (tx) is not installed: https://developers.transifex.com/docs/cli');
    if (run.status !== 0) throw new Error(`tx ${args.join(' ')} failed`);
};
class DryRun extends Error {}
const parse = path => gettextParser.po.parse(readFileSync(path));
const translated = entry => Boolean(entry?.msgstr?.length) && entry.msgstr.every(Boolean);

const languages = readdirSync(join(root, 'i18n')).filter(file => file.endsWith('.po')).map(file => file.slice(0, -3)).sort();
if (!languages.length) {
    console.log('No i18n/<lang>.po: nothing to sync.');
    process.exit(0);
}
const pot = parse(join(root, 'i18n', 'en.pot')).translations[''];

// A copy of the setup in a folder of its own, where Transifex's files can be downloaded and uploaded without touching
// i18n/.
const work = mkdtempSync(join(tmpdir(), 'learning-material-tx-'));
try {
    mkdirSync(join(work, '.tx'));
    mkdirSync(join(work, 'i18n'));
    copyFileSync(join(root, '.tx', 'config'), join(work, '.tx', 'config'));
    copyFileSync(join(root, 'i18n', 'en.pot'), join(work, 'i18n', 'en.pot'));

    if (!dryRun) tx(root, 'push', '-s', ...BRANCH);
    tx(work, 'pull', ...BRANCH, '-l', languages.join(','), '-f');

    const uploaded = {};
    for (const language of languages) {
        const remotePath = join(work, 'i18n', `${language}.po`);
        const remote = parse(remotePath);
        const remoteCatalog = remote.translations[''] ?? (remote.translations[''] = {});
        const local = parse(join(root, 'i18n', `${language}.po`)).translations[''] ?? {};
        const { added, problems } = newTranslations(pot, local, remoteCatalog);
        if (problems.length) throw new Error(`i18n/${language}.po would break a slide; fix these first:\n  ${problems.join('\n  ')}`);
        console.log(`${language}: ${added.length} translation${added.length === 1 ? '' : 's'} Transifex does not have yet`);
        for (const entry of added.slice(0, 5)) console.log(`  ${JSON.stringify(entry.msgid).slice(0, 100)}`);
        if (added.length > 5) console.log(`  … and ${added.length - 5} more`);
        if (!added.length) continue;
        // Transifex's own file with the new translations put in: what it has stays as it is.
        for (const entry of added) {
            const { comments, ...source } = pot[entry.msgid];
            remoteCatalog[entry.msgid] = { ...source, comments, msgstr: entry.msgstr };
        }
        writeFileSync(remotePath, gettextParser.po.compile(remote));
        uploaded[language] = added.map(entry => entry.msgid);
    }

    if (dryRun) throw new DryRun();
    const upload = Object.keys(uploaded);
    if (upload.length) tx(work, 'push', '-t', ...BRANCH, '-f', '-l', upload.join(','));

    // Download into the copy first, so i18n/ changes only when everything uploaded came back.
    tx(work, 'pull', ...BRANCH, '-l', languages.join(','), '-f');
    for (const language of languages) {
        const path = join(work, 'i18n', `${language}.po`);
        const catalog = parse(path).translations[''] ?? {};
        const missing = (uploaded[language] ?? []).filter(msgid => !translated(catalog[msgid]));
        if (missing.length) throw new Error(`${language}: Transifex did not keep ${missing.length} uploaded translations, e.g. ${JSON.stringify(missing[0])}; i18n/ is unchanged`);
    }
    for (const language of languages) {
        const text = withoutTranslatorNames(readFileSync(join(work, 'i18n', `${language}.po`), 'utf8'));
        writeFileSync(join(root, 'i18n', `${language}.po`), text);
    }
    console.log(`i18n/: ${languages.join(', ')} as Transifex has them now.`);
} catch (error) {
    if (error instanceof DryRun) console.log('Dry run: nothing uploaded, i18n/ unchanged.');
    else {
        console.error(error.message);
        process.exitCode = 1;
    }
} finally {
    rmSync(work, { recursive: true, force: true });
}
