// pnpm dev <slug>: start one presentation's dev server. Without a slug, list them.
import { spawn } from 'node:child_process';
import { listPresentations } from './lib/presentations.mjs';

const root = new URL('../', import.meta.url).pathname;
const presentations = await listPresentations(root);
const slug = process.argv[2];
const match = presentations.find(item => item.slug === slug);
if (!match) {
    console.log('Usage: pnpm dev <slug>\n');
    for (const item of presentations) console.log(`  ${item.slug.padEnd(28)} http://127.0.0.1:${item.port}  ${item.title}`);
    process.exit(slug ? 1 : 0);
}
spawn('pnpm', ['--filter', match.name, 'dev'], { stdio: 'inherit', cwd: root }).on('exit', code => process.exit(code ?? 0));
