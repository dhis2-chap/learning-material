// Starts the answers service: `node main.ts` (Node 24 runs TypeScript directly).
// PORT (default 8787), DB_PATH (default ./data/answers.db), RESULTS_KEY (needed to read results) and
// ANSWERS_PER_MINUTE (per address, default 300). CHAP_PROGRESS_URL and CHAP_PROGRESS_TOKEN (a Chap Core `viewer`
// token) switch on the workbook's progress checks against a training Chap Core. TRAINING_DHIS2_URL, TRAINING_DHIS2_USERNAME
// and TRAINING_DHIS2_PASSWORD give the workbook the shared login of a training DHIS2 (an account with the Modeling App only).
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname } from 'node:path';
import { createApp, openDatabase } from './app.ts';
import { chapReader, dhis2Names } from './progress.ts';

const port = Number(process.env.PORT ?? 8787);
const dbPath = process.env.DB_PATH ?? 'data/answers.db';
const resultsKey = process.env.RESULTS_KEY || undefined;
const answersPerMinute = Number(process.env.ANSWERS_PER_MINUTE) || undefined;
const chapUrl = process.env.CHAP_PROGRESS_URL;
const chapToken = process.env.CHAP_PROGRESS_TOKEN;
const chap = chapUrl && chapToken ? chapReader({ url: chapUrl, token: chapToken }) : undefined;
const { TRAINING_DHIS2_URL: url, TRAINING_DHIS2_USERNAME: username, TRAINING_DHIS2_PASSWORD: password } = process.env;
const trainingLogin = url && username && password ? { url: url.replace(/\/+$/, ''), username, password } : undefined;

mkdirSync(dirname(dbPath), { recursive: true });
const db = openDatabase(dbPath);
const orgUnitNames = trainingLogin ? dhis2Names(trainingLogin) : undefined;
const server = createServer(createApp({ db, resultsKey, answersPerMinute, chap, trainingLogin, orgUnitNames }));
server.listen(port, () => {
    console.log(`quiz-api on :${port}, answers in ${dbPath}${resultsKey ? '' : ' (results off: no RESULTS_KEY)'}${chap ? `, progress from ${chapUrl}` : ''}`);
});

const stop = () => server.close(() => {
    db.close();
    process.exit(0);
});
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
