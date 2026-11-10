// pnpm snapshot <collection>/<slug> [--dataset <id>] [--server master|stable|local|<url>] [--name <file>]
// Saves one dataset from a Chap Core server (master by default) as JSON in the presentation's src/data/, through the
// API, so slides can show real Chap data offline. Without --dataset it lists the server's datasets.
// The token comes from CHAP_TOKEN, in the shell or in the repository's .env (never committed; see .env.example).
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chapServerUrl, listServerDatasets, takeSnapshot } from '../packages/data/src/snapshot.ts';

const root = new URL('../', import.meta.url).pathname;
if (await stat(join(root, '.env')).catch(() => null)) process.loadEnvFile(join(root, '.env'));
const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { dataset: { type: 'string' }, server: { type: 'string' }, name: { type: 'string' } },
});
const fail = (message: string) => {
    console.error(`${message}\n\nUsage: pnpm snapshot <collection>/<slug> [--dataset <id>] [--server master|stable|local|<url>] [--name <file>]`);
    process.exit(1);
};

const presentation = positionals[0] ?? '';
const folder = join(root, 'material', presentation);
if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(presentation) || !(await stat(join(folder, 'presentation.yaml')).catch(() => null))) {
    fail('Give an existing presentation, e.g. presentations/session-3.');
}
const server = chapServerUrl(values.server);
const token = process.env.CHAP_TOKEN || undefined;
if (!token) console.warn('No CHAP_TOKEN in the shell or .env (see .env.example); servers that need one answer 401.');

if (!values.dataset) {
    const datasets = await listServerDatasets(fetch, server, token).catch(error => fail(String(error.message)));
    console.log(`Datasets on ${server}:`);
    for (const dataset of datasets ?? []) console.log(`  ${dataset.id}\t${dataset.name}`);
    process.exit(0);
}

const datasetId = Number(values.dataset);
if (!Number.isInteger(datasetId)) fail('--dataset is the dataset id; run without it to list them.');
const snapshot = await takeSnapshot(fetch, server, datasetId, token).catch(error => fail(String(error.message)));
const file = join(folder, 'src/data', `${values.name ?? `chap-dataset-${datasetId}`}.json`);
await mkdir(join(folder, 'src/data'), { recursive: true });
await writeFile(file, `${JSON.stringify(snapshot)}\n`);
console.log(`Saved "${snapshot!.name}" (${snapshot!.observations.length} rows, Chap Core ${snapshot!.snapshot!.chapCoreVersion}) to ${file.slice(root.length)}`);
