// pnpm blocks:update [ref]: move the chap-blocks submodule to the tip of its tracked branch (or `ref`),
// show what changed, reinstall and run the checks. Commit the result yourself after reading the log.
import { execFileSync } from 'node:child_process';

const root = new URL('../', import.meta.url).pathname;
const run = (command, args, options = {}) => execFileSync(command, args, { cwd: root, stdio: 'inherit', ...options });
const read = (command, args) => execFileSync(command, args, { cwd: root, encoding: 'utf8' }).trim();

const branch = read('git', ['config', '-f', '.gitmodules', 'submodule.vendor/chap-blocks.branch']) || 'main';
const ref = process.argv[2] ?? `origin/${branch}`;
const before = read('git', ['-C', 'vendor/chap-blocks', 'rev-parse', 'HEAD']);

run('git', ['-C', 'vendor/chap-blocks', 'fetch', '--quiet', 'origin']);
run('git', ['-C', 'vendor/chap-blocks', 'checkout', '--quiet', ref]);
const after = read('git', ['-C', 'vendor/chap-blocks', 'rev-parse', 'HEAD']);
if (before === after) {
    console.log(`chap-blocks is already at ${ref} (${after.slice(0, 7)}).`);
    process.exit(0);
}

console.log(`\nchap-blocks ${before.slice(0, 7)} → ${after.slice(0, 7)} (${ref}):\n`);
run('git', ['-C', 'vendor/chap-blocks', 'log', '--oneline', `${before}..${after}`]);
console.log('\nChanged packages:');
run('git', ['-C', 'vendor/chap-blocks', 'diff', '--stat', before, after, '--', 'packages', 'api', 'deploy']);

run('pnpm', ['install']);
try {
    run('pnpm', ['check']);
} catch {
    console.error(`\nThe checks fail on the new chap-blocks. Fix the presentations, or go back with:\n  git -C vendor/chap-blocks checkout ${before}`);
    process.exit(1);
}
console.log(`\nAll checks pass. Commit with:\n  git add vendor/chap-blocks pnpm-lock.yaml && git commit -m "chore: update chap-blocks to ${after.slice(0, 7)}"`);
