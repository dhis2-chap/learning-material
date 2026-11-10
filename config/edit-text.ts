import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import ts from 'typescript';
import type { Plugin } from 'vite';

/**
 * Edit slide text in the browser during `pnpm dev`. The deck sends the old and new text of what was clicked; this
 * finds it in the JSX text and string literals under `presentations/` and `packages/` and rewrites the source file.
 * Development only: the plugin is not part of a build, so the deployed site has nothing to edit with.
 */

const repo = join(import.meta.dirname, '..');
const searched = ['presentations', 'packages'];

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Matches the whole text of a JSX text or string, where any run of whitespace matches any other (JSX text wraps). */
const pattern = (text: string) => new RegExp(`^(\\s*)${text.trim().split(/\s+/).map(escapeRegExp).join('\\s+')}(\\s*)$`);

/** Writes `text` as a string literal with the same quote as before; `${` is escaped so a template stays plain text. */
const quoteLiteral = (text: string, quote: string) => {
    const escaped = text
        .replace(/\\/g, '\\\\')
        .replaceAll(quote, `\\${quote}`)
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        .replaceAll('\u2028', '\\u2028')
        .replaceAll('\u2029', '\\u2029');
    return `${quote}${quote === '`' ? escaped.replace(/\$\{/g, '\\${') : escaped}${quote}`;
};

/**
 * JSX attribute strings have no escapes: a backslash is literal and the quote cannot appear. Text with the quote
 * becomes an expression, `title={"..."}`.
 */
const quoteAttribute = (text: string, quote: string) => (text.includes(quote) ? `{${JSON.stringify(text)}}` : `${quote}${text}${quote}`);

/**
 * Replaces the JSX texts and plain string literals of one source file that read exactly `oldText` with `newText`.
 * Returns the new source and how many places changed; code (names, imports, ...) is never touched.
 */
export const replaceText = (source: string, oldText: string, newText: string, fileName = 'file.tsx') => {
    if (!oldText.trim()) return { source, count: 0 };
    const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const edits: { start: number; end: number; text: string }[] = [];
    const visit = (node: ts.Node) => {
        if (ts.isJsxText(node)) {
            const raw = node.getText();
            // A line break in slide text is written as <br />.
            const text = newText.trim().split(/\s*\n\s*/).join('<br />');
            const changed = raw.replace(pattern(oldText), (_, before, after) => before + text + after);
            if (changed !== raw) {
                if (/[{}<>]/.test(newText)) throw new Error('Text on a slide cannot contain { } < or >.');
                edits.push({ start: node.getStart(), end: node.getEnd(), text: changed });
            }
        } else if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
            const changed = node.text.replace(pattern(oldText), (_, before, after) => before + newText.trim() + after);
            if (changed !== node.text) {
                if (newText.includes('\n')) throw new Error('This text cannot have a new line: it is a title or label, not text on the slide itself.');
                const quote = node.getText()[0];
                const text = ts.isJsxAttribute(node.parent) ? quoteAttribute(changed, quote) : quoteLiteral(changed, quote);
                edits.push({ start: node.getStart(), end: node.getEnd(), text });
            }
        }
        ts.forEachChild(node, visit);
    };
    visit(file);
    const result = edits.reduceRight((text, edit) => text.slice(0, edit.start) + edit.text + text.slice(edit.end), source);
    return { source: result, count: edits.length };
};

const sourceFiles = async (dir: string): Promise<string[]> => {
    const entries = await readdir(dir, { withFileTypes: true });
    const nested = await Promise.all(entries.map(entry => {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) return ['node_modules', 'dist', '__tests__'].includes(entry.name) ? [] : sourceFiles(path);
        return /\.tsx?$/.test(entry.name) && !/\.(test|d)\.tsx?$/.test(entry.name) ? [path] : [];
    }));
    return nested.flat();
};

/** Changes the text where it is found in exactly one file. Text found in several files is left alone. */
export const editText = async (oldText: string, newText: string, root = repo) => {
    const files = (await Promise.all(searched.map(dir => sourceFiles(join(root, dir))))).flat();
    const found = [];
    for (const path of files) {
        const source = await readFile(path, 'utf8');
        const result = replaceText(source, oldText, newText, path);
        if (result.count) found.push({ path, ...result });
    }
    if (!found.length) throw new Error('This text was not found in the slides. It may be built by code; change it in the source.');
    if (found.length > 1) {
        throw new Error(`This text is in ${found.length} files, so it was not changed: ${found.map(item => relative(root, item.path)).join(', ')}.`);
    }
    await writeFile(found[0].path, found[0].source);
    return { file: relative(root, found[0].path), count: found[0].count };
};

const readBody = async (req: AsyncIterable<Buffer>) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    return body;
};

/** True for `localhost`, `127.0.0.1` and `[::1]`, with or without a port. */
export const isLocalHost = (host: string | undefined) => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host ?? '');

export const editTextPlugin = (): Plugin => ({
    name: 'learning-material:edit-text',
    apply: 'serve',
    // Slides export a plain object, which React cannot hot-swap, so a saved text would reload the page. Instead each
    // presentation's main.tsx accepts the update and renders again into the same root, keeping the deck's state.
    transform(code, id) {
        if (/\/presentations\/[^/]+\/[^/]+\/src\/main\.tsx$/.test(id)) return `${code}\nimport.meta.hot?.accept();\n`;
    },
    configureServer(server) {
        server.middlewares.use('/__edit-text', async (req, res) => {
            const reply = (status: number, body: object) => {
                res.statusCode = status;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify(body));
            };
            // Only this page, opened on this machine, may edit. Other sites cannot post here: the origin must be the page
            // itself, and the host must be a loopback name, so a site whose domain points at 127.0.0.1 is refused too.
            if (req.method !== 'POST' || !isLocalHost(req.headers.host) || req.headers.origin !== `http://${req.headers.host}` || req.headers['content-type'] !== 'application/json') {
                return reply(403, { error: 'Not allowed.' });
            }
            try {
                const { oldText, newText } = JSON.parse(await readBody(req));
                if (typeof oldText !== 'string' || typeof newText !== 'string' || !newText.trim()) throw new Error('Type some text.');
                reply(200, await editText(oldText, newText));
            } catch (error) {
                reply(400, { error: error instanceof Error ? error.message : String(error) });
            }
        });
    },
});
