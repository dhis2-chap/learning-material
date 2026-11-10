// pnpm snapshot <collection>/<slug> [--server master|stable|local|<url>]
// Runs the requests in the presentation's src/chap-data.ts against a Chap Core server (CHAP_PROXY_TARGET in .env, master by default), through the
// generated Chap client, and saves what they return to src/data/chap.json. Slides read that file, so they show real
// Chap data offline and the file holds only what the slides use. `pnpm snapshot` alone shows what the server has: datasets, their backtests, and the prediction setups.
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
const reason = (error: unknown) => {
    const text = error instanceof Error ? error.message : String(error);
    return /unauthori[sz]ed|401|403/i.test(text) ? `${text} by ${server}: CHAP_TOKEN in .env must be the token for this server (see .env.example).` : text;
};

// --server, else the server chosen in .env (the same one `pnpm dev` uses), else master.
const server = chapServerUrl(values.server ?? (process.env.CHAP_PROXY_TARGET || undefined));
const token = process.env.CHAP_TOKEN || undefined;
if (!token) console.warn('No CHAP_TOKEN in the shell or .env (see .env.example); servers that need one answer 401.');
const chap = createChapClient({ baseUrl: server, token });

const presentation = positionals[0];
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
