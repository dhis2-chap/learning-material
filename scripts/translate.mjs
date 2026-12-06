// Translating the learning material into one language with agents (.claude/skills/translate):
//
//   node scripts/translate.mjs batches <lang> <dir> [--all]
//     The texts of i18n/en.pot that i18n/<lang>.po (from `tx pull --branch main -l <lang>`) has not translated, or all
//     of them with their translation now with --all, in the order of the site and split by presentation, as
//     <dir>/b01.json, b02.json, …: [{ msgid, english, files, now? }], `english` being { one, other } for a plural.
//   node scripts/translate.mjs po <lang> <dir> [b01 …] [--check]
//     Puts the translations <dir>/b01.<lang>.json, … ({ "<msgid>": "…", "<plural msgid>": ["one", "many", "other"] },
//     as many forms as the language has) into i18n/<lang>.po, for `tx push -t --branch main -l <lang>`. Writes
//     nothing if a translation would break a slide, or is missing. With batches named, only those; --check only checks.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import gettextParser from 'gettext-parser';
import { translationProblems } from './lib/i18n.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const [command, language, dir, ...only] = process.argv.slice(2).filter(arg => !arg.startsWith('--'));
if (!['batches', 'po'].includes(command) || !language || !dir) {
    console.error('Usage: node scripts/translate.mjs batches <lang> <dir> [--all] | po <lang> <dir> [b01 …] [--check]');
    process.exit(1);
}

const poPath = join(root, 'i18n', `${language}.po`);
const pot = gettextParser.po.parse(readFileSync(join(root, 'i18n', 'en.pot'))).translations[''];
let po;
try {
    po = gettextParser.po.parse(readFileSync(poPath));
} catch {
    console.error(`No i18n/${language}.po: run tx pull --branch main -l ${language} first.`);
    process.exit(1);
}
const forms = Number(/nplurals\s*=\s*(\d+)/.exec(po.headers['plural-forms'] ?? '')?.[1] ?? 2);
const sources = Object.values(pot).filter(entry => entry.msgid);

/** About this many characters of English a batch: one agent translates and checks it with care. */
const BATCH = 9000;
const presentation = file => /^(material\/[^/]+\/[^/]+|packages\/[^/]+)/.exec(file)?.[1] ?? file;

if (command === 'batches') {
    const all = process.argv.includes('--all');
    const batches = [];
    for (const entry of sources) {
        const now = po.translations['']?.[entry.msgid]?.msgstr ?? [];
        const translated = now.length > 0 && now.every(Boolean);
        if (translated && !all) continue;
        const files = (entry.comments?.reference ?? '').split(/\s+/).filter(Boolean);
        const item = {
            msgid: entry.msgid,
            english: entry.msgid_plural ? { one: entry.msgstr[0], other: entry.msgstr[1] } : entry.msgid,
            files,
            ...(translated ? { now: entry.msgid_plural ? now : now[0] } : {}),
        };
        const last = batches.at(-1);
        const size = last?.reduce((sum, { msgid }) => sum + msgid.length, 0) ?? Infinity;
        // A new batch when this one is full, or at a new presentation once it is more than half full.
        if (size + entry.msgid.length > BATCH || (size > BATCH / 2 && presentation(files[0] ?? '') !== presentation(last.at(-1).files[0] ?? ''))) batches.push([]);
        batches.at(-1).push(item);
    }
    mkdirSync(dir, { recursive: true });
    batches.forEach((batch, i) => writeFileSync(join(dir, `b${String(i + 1).padStart(2, '0')}.json`), `${JSON.stringify(batch, null, 1)}\n`));
    console.log(`${batches.reduce((sum, batch) => sum + batch.length, 0)} texts in ${batches.length} batches in ${dir}; ${language} has ${forms} plural forms.`);
}

if (command === 'po') {
    const names = only.length ? only : readdirSync(dir).filter(file => /^b\d+\.json$/.test(file)).map(file => file.replace(/\.json$/, '')).sort();
    const read = file => JSON.parse(readFileSync(join(dir, file), 'utf8'));
    const problems = [];
    const translations = Object.assign({}, ...names.map(name => {
        try {
            return read(`${name}.${language}.json`);
        } catch (error) {
            problems.push(`${name}.${language}.json: ${error.message}`);
            return {};
        }
    }));
    const batched = new Set(names.flatMap(name => read(`${name}.json`).map(item => item.msgid)));
    for (const msgid of batched) if (!(msgid in translations)) problems.push(`${JSON.stringify(msgid)}: not translated`);
    for (const [msgid, translation] of Object.entries(translations)) {
        const source = pot[msgid];
        if (!source) {
            problems.push(`${JSON.stringify(msgid)}: not in en.pot`);
            continue;
        }
        const texts = source.msgid_plural ? translation : [translation];
        if (!Array.isArray(texts) || texts.length !== (source.msgid_plural ? forms : 1) || texts.some(text => typeof text !== 'string' || !text.trim())) {
            problems.push(`${JSON.stringify(msgid)}: needs ${source.msgid_plural ? `${forms} forms` : 'one text'}`);
            continue;
        }
        texts.forEach((text, form) => {
            const english = source.msgid_plural ? source.msgstr[Math.min(form, 1)] : msgid;
            for (const problem of translationProblems(english, text)) problems.push(`${JSON.stringify(msgid)}: ${problem}`);
        });
    }
    if (problems.length) {
        console.error(`Nothing written; fix these first:\n  ${problems.join('\n  ')}`);
        process.exit(1);
    }
    if (process.argv.includes('--check')) {
        console.log(`${Object.keys(translations).length} translations, nothing to fix.`);
        process.exit(0);
    }
    const catalog = po.translations[''] ?? (po.translations[''] = {});
    for (const [msgid, translation] of Object.entries(translations)) {
        const { comments, ...source } = pot[msgid];
        catalog[msgid] = { ...source, comments, msgstr: source.msgid_plural ? translation : [translation] };
    }
    writeFileSync(poPath, gettextParser.po.compile(po));
    console.log(`i18n/${language}.po: ${Object.keys(translations).length} translations put in. Upload them with tx push -t --branch main -l ${language}.`);
}
