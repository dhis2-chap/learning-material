// Starts the answers service: `node main.ts` (Node 24 runs TypeScript directly).
// PORT (default 8787), DB_PATH (default ./data/answers.db), RESULTS_KEY (needed to read results) and
// ANSWERS_PER_MINUTE (per address, default 300).
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname } from 'node:path';
import { createApp, openDatabase } from './app.ts';

const port = Number(process.env.PORT ?? 8787);
const dbPath = process.env.DB_PATH ?? 'data/answers.db';
const resultsKey = process.env.RESULTS_KEY || undefined;
const answersPerMinute = Number(process.env.ANSWERS_PER_MINUTE) || undefined;

mkdirSync(dirname(dbPath), { recursive: true });
const db = openDatabase(dbPath);
const server = createServer(createApp({ db, resultsKey, answersPerMinute }));
server.listen(port, () => {
    console.log(`quiz-api on :${port}, answers in ${dbPath}${resultsKey ? '' : ' (results off: no RESULTS_KEY)'}`);
});

const stop = () => server.close(() => {
    db.close();
    process.exit(0);
});
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
