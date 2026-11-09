// pnpm dev <slug>: start one presentation's dev server. Without a slug, list them by collection.
import { spawn } from 'node:child_process';
import { listCollections } from './lib/presentations.mjs';

const root = new URL('../', import.meta.url).pathname;
const collections = await listCollections(root);
const slug = process.argv[2];
const match = collections.flatMap(collection => collection.presentations).find(item => item.slug === slug);
if (!match) {
    console.log('Usage: pnpm dev <slug>      (pnpm preview shows the whole site with its overview)\n');
    for (const collection of collections) {
        console.log(`${collection.title}  (presentations/${collection.slug})`);
        if (!collection.presentations.length) console.log('  (empty)');
        for (const item of collection.presentations) {
            console.log(`  ${item.slug.padEnd(26)} http://127.0.0.1:${item.port}  ${item.title} · ${item.audience.join(', ')}`);
        }
        console.log('');
    }
    process.exit(slug ? 1 : 0);
}
spawn('pnpm', ['--filter', match.name, 'dev'], { stdio: 'inherit', cwd: root }).on('exit', code => process.exit(code ?? 0));
