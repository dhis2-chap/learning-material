// pnpm snapshot <collection>/<slug> [--server master|stable|local|<url>]
// Runs the requests in the presentation's src/chap-data.ts against a Chap Core server (master by default), through the
// generated Chap client, and saves what they return to src/data/chap.json. Slides read that file, so they show real
// Chap data offline and the file holds only what the slides use. `pnpm snapshot` alone lists the prediction setups.
// The token is CHAP_TOKEN, in the shell or in the repository's .env (never committed; see .env.example).
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { createChapClient } from '@chap-blocks/api';
import { takeChapData, type ChapRequests } from '../packages/data/src/chapData';
import { chapServerUrl } from '../packages/data/src/servers';

const root = new URL('../', import.meta.url).pathname;
if (existsSync(join(root, '.env'))) process.loadEnvFile(join(root, '.env'));
const { values, positionals } = parseArgs({ allowPositionals: true, options: { server: { type: 'string' } } });
const fail = (message: string): never => {
    console.error(`${message}\n\nUsage: pnpm snapshot <collection>/<slug> [--server master|stable|local|<url>]`);
    process.exit(1);
};
const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));

const server = chapServerUrl(values.server);
const token = process.env.CHAP_TOKEN || undefined;
if (!token) console.warn('No CHAP_TOKEN in the shell or .env (see .env.example); servers that need one answer 401.');
const chap = createChapClient({ baseUrl: server, token });

const presentation = positionals[0];
if (!presentation) {
    const setups = await chap.predictionSetups.listPredictionSetupsV1CrudPredictionSetupsGet().catch(error => fail(reason(error)));
    console.log(`Prediction setups on ${server}:`);
    for (const setup of setups) console.log(`  ${setup.id}\t${setup.name} (backtest ${setup.backtestId})`);
    process.exit(0);
}

const source = join(root, 'material', presentation, 'src/chap-data.ts');
if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(presentation) || !existsSync(source)) fail(`material/${presentation}/src/chap-data.ts not found.`);
const file = join(root, 'material', presentation, 'src/data/chap.json');
// chap-data.ts reads the file it is about to fill; give it an empty one the first time.
if (!existsSync(file)) {
    await mkdir(join(root, 'material', presentation, 'src/data'), { recursive: true });
    await writeFile(file, '{"taken":null,"data":{}}\n');
}
const { requests } = (await import(pathToFileURL(source).href)) as { requests: ChapRequests };
const saved = await takeChapData(chap, requests, server).catch(error => fail(reason(error)));
const text = `${JSON.stringify(saved)}\n`;
await writeFile(file, text);
console.log(`Saved ${Object.keys(saved.data).join(', ')} from Chap Core ${saved.taken.chapCoreVersion} on ${server} ` +
    `to ${file.slice(root.length)} (${Math.round(text.length / 1024)} KB)`);
