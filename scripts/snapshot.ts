// pnpm snapshot <collection>/<slug> [--server master|stable|local|<url>]
// pnpm snapshot data: the shared dataset in packages/data (CHAP_REQUESTS), read by the slide library.
// Runs the requests in the presentation's src/chap-data.ts against a Chap Core server (CHAP_PROXY_TARGET in .env, master by default), through the
// generated Chap client, and saves what they return to src/data/chap.json. Slides read that file, so they show real
// Chap data offline and the file holds only what the slides use. `pnpm snapshot` alone shows what the server has: datasets, their backtests, and the prediction setups.
// The server and its token are CHAP_PROXY_TARGET and CHAP_TOKEN, in the shell or the repository's .env (never
// committed; see .env.example). --server picks another server for one run and sends it no token.
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs, parseEnv } from 'node:util';
import { createChapClient } from '@chap-blocks/api';
import { SNAPSHOT_RUNNING, takeChapData, type ChapRequests } from '../packages/data/src/chapData';
import { chapConnection } from '../packages/data/src/servers';

const root = fileURLToPath(new URL('../', import.meta.url));
// The shell, then the repository's .env: the same settings `pnpm dev` uses for /chap-api.
const env = { ...(existsSync(join(root, '.env')) ? parseEnv(readFileSync(join(root, '.env'), 'utf8')) : {}), ...process.env };
const { values, positionals } = parseArgs({ allowPositionals: true, options: { server: { type: 'string' } } });
const fail = (message: string): never => {
    console.error(`${message}\n\nUsage: pnpm snapshot <collection>/<slug> [--server master|stable|local|<url>]`);
    process.exit(1);
};
const reason = (error: unknown) => {
    const text = error instanceof Error ? error.message : String(error);
    return /unauthori[sz]ed|401|403/i.test(text) ? `${text} by ${server}: CHAP_TOKEN in .env must be the token for the server in CHAP_PROXY_TARGET (see .env.example).` : text;
};

// The server chosen in .env (master if none) with its token; --server picks another and sends no token to it.
const { server, token } = chapConnection(env, values.server);
if (!token) {
    console.warn(values.server
        ? `No token sent to ${server}: CHAP_TOKEN in .env is for the server in CHAP_PROXY_TARGET. To use ${server}, set both in .env (see .env.example).`
        : 'No CHAP_TOKEN in the shell or .env (see .env.example); servers that need one answer 401.');
}
const chap = createChapClient({ baseUrl: server, token });

const presentation = positionals[0]?.replace(/\/+$/, '');
if (!presentation) {
    // What the server has, to pick data that fits the slides: datasets with what was run on them, and the setups.
    const [datasets, backtests, predictions, setups, alerts] = await Promise.all([
        chap.datasets.getDatasetsV1CrudDatasetsGet(),
        chap.backtests.getBacktestsV1CrudBacktestsGet(),
        chap.predictions.getPredictionsV1CrudPredictionsGet(),
        chap.predictionSetups.listPredictionSetupsV1CrudPredictionSetupsGet(),
        chap.alerts.listAlertsV1CrudAlertsGet(),
    ]).catch(error => fail(reason(error)));
    console.log(`Chap Core on ${server}\n\nDatasets (id, name, period, org units, range, features):`);
    for (const dataset of datasets) {
        const own = backtests.filter(backtest => backtest.datasetId === dataset.id);
        console.log(`  ${dataset.id}\t${dataset.name}\n\t${dataset.periodType}, ${dataset.orgUnits?.length ?? '?'} org units, ` +
            `${dataset.firstPeriod ?? '?'}–${dataset.lastPeriod ?? '?'}, ${(dataset.covariates ?? []).join(', ')}`);
        for (const backtest of own) {
            const metrics = backtest.aggregateMetrics;
            console.log(`\tbacktest ${backtest.id}: ${backtest.configuredModel?.name ?? backtest.modelId}, ${backtest.nSplits ?? '?'} splits, CRPS ${metrics.crps?.toFixed(2) ?? '?'}`);
        }
        const used = predictions.filter(prediction => prediction.datasetId === dataset.id).length;
        if (used) console.log(`\tinput to ${used} prediction${used > 1 ? 's' : ''}`);
    }
    console.log('\nPrediction setups (id, name, model, backtest, predictions, alerts):');
    for (const setup of setups) {
        const own = predictions.filter(prediction => prediction.predictionSetupId === setup.id).map(prediction => prediction.id);
        const raised = alerts.filter(alert => own.includes(alert.predictionId ?? -1)).length;
        console.log(`  ${setup.id}\t${setup.name}\n\t${setup.configuredModel.name}, backtest ${setup.backtestId}, ${own.length} predictions (${own.join(', ')}), ${raised} alerts`);
    }
    process.exit(0);
}

// `data` is the shared dataset in packages/data; anything else is one presentation's own requests.
const shared = presentation === 'data';
const folder = shared ? join(root, 'packages/data/src') : join(root, 'material', presentation, 'src');
const source = join(folder, shared ? 'chapRequests.ts' : 'chap-data.ts');
if (!shared && (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(presentation) || !existsSync(source))) fail(`material/${presentation}/src/chap-data.ts not found.`);
const file = join(folder, 'data/chap.json');
// chap-data.ts reads the file it is about to fill; give it an empty one the first time (SNAPSHOT_RUNNING lets it load).
if (!existsSync(file)) {
    await mkdir(join(folder, 'data'), { recursive: true });
    await writeFile(file, '{"taken":null,"data":{}}\n');
}
(globalThis as Record<string, unknown>)[SNAPSHOT_RUNNING] = true;
const module = (await import(pathToFileURL(source).href)) as { requests?: ChapRequests; CHAP_REQUESTS?: ChapRequests };
const requests = (shared ? module.CHAP_REQUESTS : module.requests) as ChapRequests;
const saved = await takeChapData(chap, requests, server).catch(error => fail(reason(error)));
const text = `${JSON.stringify(saved)}\n`;
await writeFile(file, text);
console.log(`Saved ${Object.keys(saved.data).join(', ')} from Chap Core ${saved.taken.chapCoreVersion} on ${server} ` +
    `to ${file.slice(root.length)} (${Math.round(text.length / 1024)} KB)`);
