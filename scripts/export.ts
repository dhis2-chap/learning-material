// pnpm export <slug>|<collection>/<slug>|<collection>... [--all] [--pdf] [--pptx] [--every-step] [--answers] [--lang fr] [--out exports] [--url <site>]
// Saves presentations as PDF and PowerPoint (16:9, which Google Slides imports), from the same pages as the deck's
// Export button (`?export=frame`, packages/deck/src/Export.tsx), drawn by a headless Chrome. The PDF keeps the text as
// text; the PowerPoint has a picture of each slide and the slide's text in its speaker notes.
// Each presentation is built and served from its dist, so the files show what the site shows. --url uses a server
// that is already running instead, e.g. `pnpm dev`: --url http://127.0.0.1:5190/learning-material
import { mkdir, writeFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium, type Browser, type Page } from 'playwright';
import { build, preview } from 'vite';
import { EXPORT_HEIGHT, EXPORT_WIDTH, exportFileName, exportQuery, type ExportSummary } from '../packages/deck/src/exporting';
import { buildPptx } from '../packages/deck/src/pptx';
import { isDeck, pickPresentations } from './lib/export.mjs';
import { listCollections } from './lib/presentations.mjs';

const USAGE = 'Usage: pnpm export <slug>|<collection>/<slug>|<collection>... [--all] [--pdf] [--pptx] [--every-step] [--answers] [--lang fr] [--out exports] [--url <site>]';
/** The frame saves its pages after 45 s at most (Export.tsx); this only catches a page that broke. */
const READY_TIMEOUT = 90_000;

const root = fileURLToPath(new URL('../', import.meta.url));
const fail = (message: string): never => {
    console.error(`${message}\n\n${USAGE}`);
    process.exit(1);
};
const parse = () => {
    try {
        return parseArgs({
            allowPositionals: true,
            options: {
                all: { type: 'boolean', default: false },
                pdf: { type: 'boolean', default: false },
                pptx: { type: 'boolean', default: false },
                'every-step': { type: 'boolean', default: false },
                answers: { type: 'boolean', default: false },
                lang: { type: 'string' },
                out: { type: 'string', default: 'exports' },
                url: { type: 'string' },
                help: { type: 'boolean', short: 'h', default: false },
            },
        });
    } catch (error) {
        return fail((error as Error).message);
    }
};
const { values, positionals } = parse();
if (values.help) {
    console.log(USAGE);
    process.exit(0);
}
if (!values.all && !positionals.length) fail('Name a presentation, a collection, or --all.');

interface Presentation { slug: string; path: string; title: string }
const collections = await listCollections(root);
let picked: Presentation[] = [];
try {
    picked = pickPresentations(collections, positionals, values.all);
} catch (error) {
    fail((error as Error).message);
}
const decks: Presentation[] = [];
for (const presentation of picked) {
    if (await isDeck(root, presentation)) decks.push(presentation);
    else console.warn(`skip ${presentation.path}: not a deck of slides`);
}
const formats = values.pdf || values.pptx ? { pdf: values.pdf, pptx: values.pptx } : { pdf: true, pptx: true };
const everyStep = values['every-step'];
// Quiz questions with the right answer picked and explained, for a printed answer key.
const answers = values.answers;
// The language of the slides, as `?lang=` takes it; English when not given or not translated.
const lang = values.lang;
// Relative to the repository, or an absolute folder anywhere.
const out = resolve(root, values.out);
/** A saved file's path as printed: from the repository when it is in it. */
const shown = (file: string) => (file.startsWith(root) ? relative(root, file) : file);
await mkdir(out, { recursive: true });

/** Playwright's own Chromium when it is installed (`pnpm exec playwright install chromium`), else Chrome or Edge. */
const launch = async (): Promise<Browser> => {
    const errors: string[] = [];
    for (const channel of [undefined, 'chrome', 'msedge']) {
        try {
            return await chromium.launch({ channel });
        } catch (error) {
            errors.push((error as Error).message.split('\n')[0]);
        }
    }
    return fail(`No browser to draw the slides in. Install Chrome, or run: pnpm exec playwright install chromium\n  ${errors.join('\n  ')}`);
};

/** The address of the presentation's pages: on the given server, or its own build served for the occasion. */
const serve = async (presentation: Presentation): Promise<{ url: string; close: () => Promise<void> }> => {
    // The site's address, as `pnpm dev` serves it: http://127.0.0.1:5190/learning-material
    if (values.url) return { url: `${values.url.replace(/\/+$/, '')}/${presentation.path}/`, close: async () => {} };
    const dir = join(root, 'material', presentation.path);
    const configFile = join(dir, 'vite.config.ts');
    await build({ root: dir, configFile, logLevel: 'error' });
    const server = await preview({ root: dir, configFile, logLevel: 'error', preview: { port: 0, host: '127.0.0.1', open: false } });
    const url = server.resolvedUrls?.local[0];
    if (!url) fail(`Could not serve ${presentation.path}`);
    return { url: url!, close: () => server.close() };
};

/** Opens the export pages and waits until every page is drawn, as the export page does. */
const open = async (page: Page, url: string) => {
    const address = new URL(exportQuery({ frame: true, everyStep, answers, lang }), url).href;
    const hint = values.url ? '. --url is the address of the whole site, e.g. http://127.0.0.1:5190/learning-material' : '';
    const response = await page.goto(address).catch((error: Error) => {
        throw new Error(`${error.message.split('\n')[0]}${hint}`);
    });
    if (response && !response.ok()) throw new Error(`${address} answered ${response.status()}${hint}`);
    await page.waitForSelector('html[data-export-ready]', { timeout: READY_TIMEOUT, state: 'attached' });
    return page.evaluate(() => (window as Window & { chapExport?: { ready: Promise<ExportSummary> } }).chapExport!.ready);
};

const savePptx = async (page: Page, summary: ExportSummary, file: string) => {
    const pages = page.locator('.export-page');
    const slides = [];
    for (let index = 0; index < summary.pages.length; index += 1) {
        const image = await pages.nth(index).screenshot({ type: 'jpeg', quality: 92, animations: 'disabled' });
        slides.push({ image: `data:image/jpeg;base64,${image.toString('base64')}`, title: summary.pages[index].title, notes: summary.pages[index].notes });
    }
    const pptx = buildPptx(slides, { title: summary.title });
    await writeFile(file, (await pptx.write({ outputType: 'nodebuffer' })) as Buffer);
};

const browser = await launch();
let failures = 0;
try {
    for (const presentation of decks) {
        const started = performance.now();
        const page = await browser.newPage({ viewport: { width: EXPORT_WIDTH, height: EXPORT_HEIGHT }, deviceScaleFactor: 2 });
        const problems: string[] = [];
        page.on('pageerror', error => problems.push(error.message));
        page.on('console', message => {
            if (message.type() === 'error') problems.push(message.text());
        });
        let server: Awaited<ReturnType<typeof serve>> | undefined;
        try {
            server = await serve(presentation);
            const summary = await open(page, server.url);
            const saved: string[] = [];
            if (formats.pdf) {
                const file = join(out, exportFileName(presentation.slug, 'pdf', everyStep, lang, answers));
                // The page size given here too: print media queries measure it (the frame also fixes them).
                await page.pdf({ path: file, width: `${EXPORT_WIDTH}px`, height: `${EXPORT_HEIGHT}px`, preferCSSPageSize: true, printBackground: true });
                saved.push(shown(file));
            }
            if (formats.pptx) {
                const file = join(out, exportFileName(presentation.slug, 'pptx', everyStep, lang, answers));
                await savePptx(page, summary, file);
                saved.push(shown(file));
            }
            const seconds = ((performance.now() - started) / 1000).toFixed(0);
            console.log(`${presentation.path}: ${summary.pages.length} pages, ${saved.join(' and ')} (${seconds} s)`);
            // A continued page belongs to the slide before it, whatever the language says "(continued)" in.
            let slide = '';
            const continued = summary.pages.flatMap(entry => (entry.continued ? [slide] : ((slide = entry.title), [])));
            for (const title of new Set(continued)) console.log(`  on ${continued.filter(item => item === title).length + 1} pages: "${title}"`);
            for (const item of summary.pages.filter(entry => entry.overflow)) console.warn(`  cut off at the bottom: "${item.title}"`);
            for (const problem of [...new Set(problems)].slice(0, 5)) console.warn(`  in the browser: ${problem}`);
        } catch (error) {
            failures += 1;
            console.error(`${presentation.path}: ${(error as Error).message.split('\n')[0]}`);
            for (const problem of [...new Set(problems)].slice(0, 5)) console.error(`  in the browser: ${problem}`);
        } finally {
            await page.close();
            await server?.close();
        }
    }
} finally {
    await browser.close();
}
if (failures) process.exit(1);
