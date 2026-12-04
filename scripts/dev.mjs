// pnpm dev: every presentation in one dev server, with the overview page (config/vite.all.config.ts).
// pnpm dev <slug>: start one presentation's dev server. An unknown slug lists them by collection.
// pnpm dev --lang fr: the same, in French (what is translated; the rest stays English).
// Options after it go to Vite, e.g. `pnpm dev session-1 --host` so phones on the same wifi can open live questions.
import { spawn } from 'node:child_process';
import { listCollections } from './lib/presentations.mjs';

const root = new URL('../', import.meta.url).pathname;
const collections = await listCollections(root);
// `--lang fr` serves the material in that language (config/i18n): a saved translation shows at once.
const given = process.argv.slice(2);
const at = given.findIndex(arg => arg === '--lang' || arg.startsWith('--lang='));
const lang = at < 0 ? undefined : given[at].includes('=') ? given[at].split('=')[1] : given[at + 1];
const args = at < 0 ? given : given.filter((_, index) => index !== at && (given[at].includes('=') || index !== at + 1));
if (lang) process.env.SITE_LANG = lang;
const slug = args.find(arg => !arg.startsWith('-'));
const viteArgs = args.filter(arg => arg !== slug);
const match = collections.flatMap(collection => collection.presentations).find(item => item.slug === slug);
if (!slug) {
    console.log('All presentations: http://127.0.0.1:5190/learning-material/\n');
    spawn('pnpm', ['exec', 'vite', '--config', 'config/vite.all.config.ts', ...viteArgs], { stdio: 'inherit', cwd: root }).on('exit', code => process.exit(code ?? 0));
} else if (!match) {
    console.log('Usage: pnpm dev           every presentation, with the overview page\n       pnpm dev <slug>    one presentation\n');
    for (const collection of collections) {
        console.log(`${collection.title}  (material/${collection.slug})`);
        if (!collection.presentations.length) console.log('  (empty)');
        for (const item of collection.presentations) {
            console.log(`  ${item.slug.padEnd(26)} http://127.0.0.1:${item.port}  ${item.title} · ${item.audience.join(', ')}`);
        }
        console.log('');
    }
    process.exit(1);
} else {
    spawn('pnpm', ['--filter', match.name, 'dev', ...viteArgs], { stdio: 'inherit', cwd: root }).on('exit', code => process.exit(code ?? 0));
}
