// pnpm snapshot [--setup <id>] [--server master|stable|local|<url>]
// Saves one prediction setup from a Chap Core server (master by default) through the generated Chap client, with its
// dataset, backtests, predictions and alerts, to packages/data/snapshots/<server>-setup-<id>.json. Presentations
// import that file and pass it to DataSourceProvider. Without --setup it lists the server's prediction setups.
// The token is CHAP_TOKEN, in the shell or in the repository's .env (never committed; see .env.example).
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { createChapClient } from '@chap-blocks/api';
import { CHAP_SERVERS, chapServerUrl } from '../packages/data/src/servers';
import { takeSnapshot } from '../packages/data/src/snapshot';

const root = new URL('../', import.meta.url).pathname;
if (existsSync(join(root, '.env'))) process.loadEnvFile(join(root, '.env'));
const { values } = parseArgs({ options: { setup: { type: 'string' }, server: { type: 'string' } } });
const fail = (message: string): never => {
    console.error(`${message}\n\nUsage: pnpm snapshot [--setup <id>] [--server master|stable|local|<url>]`);
    process.exit(1);
};
const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));

const server = chapServerUrl(values.server);
const token = process.env.CHAP_TOKEN || undefined;
if (!token) console.warn('No CHAP_TOKEN in the shell or .env (see .env.example); servers that need one answer 401.');
const chap = createChapClient({ baseUrl: server, token });

if (!values.setup) {
    const setups = await chap.predictionSetups.listPredictionSetupsV1CrudPredictionSetupsGet().catch(error => fail(reason(error)));
    console.log(`Prediction setups on ${server}:`);
    for (const setup of setups) console.log(`  ${setup.id}\t${setup.name} (backtest ${setup.backtestId})`);
    process.exit(0);
}

const setupId = Number(values.setup);
if (!Number.isInteger(setupId)) fail('--setup is the prediction setup id; run without it to list them.');
const snapshot = await takeSnapshot(chap, setupId, server).catch(error => fail(reason(error)));
const name = Object.entries(CHAP_SERVERS).find(([, url]) => url === server)?.[0] ?? 'custom';
const file = join(root, 'packages/data/snapshots', `${name}-setup-${setupId}.json`);
await mkdir(join(root, 'packages/data/snapshots'), { recursive: true });
await writeFile(file, `${JSON.stringify(snapshot)}\n`);
console.log(`Saved "${snapshot.setup.name}" from Chap Core ${snapshot.taken.chapCoreVersion}: dataset "${snapshot.dataset.name}", ` +
    `${snapshot.backtests.length} backtests, ${snapshot.predictions.length} predictions, ${snapshot.alerts.length} alerts, to ${file.slice(root.length)}`);
