import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import ts from 'typescript';
import type { Plugin } from 'vite';

/**
 * Edit slide text in the browser during `pnpm dev`. The deck sends the old and new text of what was clicked; this
 * finds it in the JSX text and string literals under `material/` and `packages/` and rewrites the source file.
 * A text with bold or italic words in it is sent as its pieces and changed as one (`replacePieces`).
 * Development only: the plugin is not part of a build, so the deployed site has nothing to edit with.
 */

const repo = join(import.meta.dirname, '..');
const searched = ['material', 'packages'];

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
 * JSX attribute strings have no escapes: a backslash is literal, and the quote or a new line cannot be written. Such
 * text becomes an expression, `title={"..."}`.
 */
const quoteAttribute = (text: string, quote: string) =>
    text.includes(quote) || text.includes('\n') ? `{${JSON.stringify(text)}}` : `${quote}${text}${quote}`;

type Edit = { start: number; end: number; text: string };

const CANNOT_REMOVE = 'This text cannot be removed here: the code needs something in its place. Change it in the source.';

/** From the start of the node's line, when only white space is before it there, so no empty line is left behind. */
const lineStart = (source: string, start: number) => {
    let at = start;
    while (source[at - 1] === ' ' || source[at - 1] === '\t') at--;
    return source[at - 1] === '\n' ? at - 1 : start;
};

/** Takes `node` out of the JSX or the list it is in. Anywhere else the code needs it, so that is refused. */
const removeNode = (node: ts.Node, source: string): Edit => {
    let outer = node;
    while (ts.isParenthesizedExpression(outer.parent)) outer = outer.parent;
    const parent = outer.parent;
    const start = lineStart(source, outer.getStart());
    if (ts.isJsxElement(parent) || ts.isJsxFragment(parent)) return { start, end: outer.end, text: '' };
    if (ts.isArrayLiteralExpression(parent)) {
        const comma = /^\s*,/.exec(source.slice(outer.end));
        return { start, end: outer.end + (comma ? comma[0].length : 0), text: '' };
    }
    throw new Error(CANNOT_REMOVE);
};

/**
 * Removes the text from `start` to `end` among the children of `parent`. When nothing else is in the element and it
 * says nothing else (no title or other attribute), the element goes too: an emptied point leaves no empty bullet.
 */
const removeJsxText = (parent: ts.JsxElement | ts.JsxFragment, start: number, end: number, source: string): Edit => {
    const others = parent.children.some(child =>
        (child.end <= start || child.pos >= end) && !(ts.isJsxText(child) && !child.getFullText().trim()) && !(ts.isJsxExpression(child) && !child.expression));
    const plain = ts.isJsxFragment(parent) || parent.openingElement.attributes.properties.every(attribute =>
        ts.isJsxAttribute(attribute) && ['className', 'key', 'style'].includes(attribute.name.getText()));
    if (!others && plain) {
        try {
            return removeNode(parent, source);
        } catch {
            // The element is needed where it is (a slide's whole content, say): it stays, empty.
        }
    }
    return { start, end, text: '' };
};

/** A call that only marks or shows text: `i18n.t('...')`, `N_('...')`, `rich(i18n.t('...'))`. */
const TEXT_CALL = /^(i18n\.t|N_|rich)$/;

/** The text as the code holds it: the literal, or the `i18n.t('...')` (in a `rich(...)`) around it. */
const textHolder = (node: ts.Node) => {
    let outer = node;
    while (ts.isCallExpression(outer.parent) && outer.parent.arguments[0] === outer && TEXT_CALL.test(outer.parent.expression.getText())) outer = outer.parent;
    return outer;
};

/** Removes a string: an item of a list, an attribute such as `lede="..."`, or `{i18n.t('...')}` in JSX. */
const removeLiteral = (literal: ts.Node, source: string): Edit => {
    const node = textHolder(literal);
    const holder = ts.isJsxExpression(node.parent) ? node.parent : node;
    if (ts.isJsxExpression(holder) && (ts.isJsxElement(holder.parent) || ts.isJsxFragment(holder.parent))) {
        return removeJsxText(holder.parent, holder.getStart(), holder.end, source);
    }
    if (ts.isJsxAttribute(holder.parent)) {
        const attribute = holder.parent;
        const start = attribute.getStart();
        return { start: /\s$/.test(source.slice(0, start)) ? start - /\s+$/.exec(source.slice(0, start))![0].length : start, end: attribute.end, text: '' };
    }
    if (ts.isArrayLiteralExpression(node.parent)) return removeNode(node, source);
    throw new Error(CANNOT_REMOVE);
};

/**
 * Replaces the JSX texts and plain string literals of one source file that read exactly `oldText` with `newText`.
 * An empty `newText` removes the text (see `removeJsxText`, `removeLiteral`).
 * Returns the new source and how many places changed; code (names, imports, ...) is never touched.
 */
export const replaceText = (source: string, oldText: string, newText: string, fileName = 'file.tsx') => {
    if (!oldText.trim()) return { source, count: 0 };
    const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const edits: Edit[] = [];
    const remove = !newText.trim();
    const visit = (node: ts.Node) => {
        if (remove) {
            if (ts.isJsxText(node) && pattern(oldText).test(node.getText()) && (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent))) {
                edits.push(removeJsxText(node.parent, node.pos, node.end, source));
            } else if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && pattern(oldText).test(node.text) && !ts.isImportDeclaration(node.parent) && !ts.isExportDeclaration(node.parent)) {
                edits.push(removeLiteral(node, source));
            }
        } else if (ts.isJsxText(node)) {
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

/** One piece of a text with bold or italic words in it: plain text, a `strong` or `em`, or a line break (`br`). */
export interface TextPiece {
    tag: '' | 'strong' | 'em' | 'br';
    text: string;
}

const inlineTag = (name: string): TextPiece['tag'] | undefined => ({ strong: 'strong', b: 'strong', em: 'em', i: 'em' } as const)[name];

/**
 * The pieces of a translated sentence with its markup in it, `'<strong>Bold</strong> then plain'` (see `rich` in the
 * deck), or undefined when it has other markup, values (`{{name}}`) or no bold or italic words.
 */
export const messagePieces = (message: string): TextPiece[] | undefined => {
    if (message.includes('{{')) return undefined;
    const pieces: TextPiece[] = [];
    let at = 0;
    for (const match of message.matchAll(/<(strong|b|em|i)>([^<]*)<\/\1>|<br\s*\/?>/g)) {
        if (match.index > at) pieces.push({ tag: '', text: message.slice(at, match.index) });
        pieces.push(match[1] ? { tag: inlineTag(match[1])!, text: match[2] } : { tag: 'br', text: '' });
        at = match.index + match[0].length;
    }
    if (at < message.length) pieces.push({ tag: '', text: message.slice(at) });
    if (pieces.some(piece => !piece.tag && /<\/?[a-zA-Z]/.test(piece.text)) || pieces.every(piece => !piece.tag)) return undefined;
    return pieces;
};
const squash = (text: string) => text.replace(/\s+/g, ' ').trim();

/** The text of a `{' '}` or `{"text"}` child, else undefined. */
const stringExpression = (node: ts.Node) =>
    ts.isJsxExpression(node) && node.expression && (ts.isStringLiteral(node.expression) || ts.isNoSubstitutionTemplateLiteral(node.expression))
        ? node.expression.text
        : undefined;

/**
 * The children of a JSX element as runs of text pieces, each with its place in the source. Anything else (another
 * element, a `{value}`) ends a run, so a run is text that is written out in full in the source.
 */
const pieceRuns = (parent: ts.JsxElement | ts.JsxFragment, source: string) => {
    type Item = TextPiece & { start: number; end: number; lead: string; trail: string };
    const runs: Item[][] = [[]];
    const add = (item: Item) => {
        const run = runs[runs.length - 1];
        const last = run[run.length - 1];
        // Text next to text ("a{' '}b") is one text on the page.
        if (last && !last.tag && !item.tag) Object.assign(last, { text: last.text + item.text, end: item.end, trail: item.trail });
        else run.push(item);
    };
    for (const child of parent.children) {
        const literal = stringExpression(child);
        if (ts.isJsxText(child)) {
            const raw = source.slice(child.pos, child.end);
            // White space with a line break in it is layout of the source, not text.
            if (!raw.trim() && raw.includes('\n')) continue;
            add({ tag: '', text: raw, start: child.pos, end: child.end, lead: /^\s*/.exec(raw)![0], trail: raw.trim() ? /\s*$/.exec(raw)![0] : '' });
        } else if (literal !== undefined) {
            add({ tag: '', text: literal, start: child.getStart(), end: child.end, lead: '', trail: '' });
        } else if (ts.isJsxExpression(child) && !child.expression) {
            continue; // a comment
        } else if (ts.isJsxSelfClosingElement(child) && child.tagName.getText() === 'br') {
            add({ tag: 'br', text: '', start: child.getStart(), end: child.end, lead: '', trail: '' });
        } else if (
            ts.isJsxElement(child) && inlineTag(child.openingElement.tagName.getText()) && !child.openingElement.attributes.properties.length &&
            child.children.every(inner => ts.isJsxText(inner) || stringExpression(inner) !== undefined)
        ) {
            const text = child.children.map(inner => stringExpression(inner) ?? inner.getFullText()).join('');
            add({ tag: inlineTag(child.openingElement.tagName.getText())!, text, start: child.getStart(), end: child.end, lead: '', trail: '' });
        } else {
            runs.push([]);
        }
    }
    return runs.filter(run => run.length);
};

/**
 * Replaces a text that has bold or italic words in it, as one piece: `oldPieces` is what the page shows, in order,
 * and `newPieces` what it should show (nothing, to remove it). Found where the pieces are the whole text between two other things in the JSX.
 */
export const replacePieces = (source: string, oldPieces: TextPiece[], newPieces: TextPiece[], fileName = 'file.tsx') => {
    if (!oldPieces.some(piece => piece.text.trim())) return { source, count: 0 };
    const remove = !newPieces.some(piece => piece.text.trim());
    const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const edits: Edit[] = [];
    const written = () => newPieces.map((piece, index) => {
        if (piece.tag === 'br') return '<br />';
        if (/[{}<>]/.test(piece.text)) throw new Error('Text on a slide cannot contain { } < or >.');
        // The ends keep the white space the source had there; inside, spaces are as typed.
        let text = piece.text.replace(/\s+/g, ' ');
        if (index === 0) text = text.trimStart();
        if (index === newPieces.length - 1) text = text.trimEnd();
        return piece.tag ? `<${piece.tag}>${text}</${piece.tag}>` : text;
    }).join('');
    const same = (pieces: TextPiece[]) =>
        pieces.length === oldPieces.length && pieces.every((item, index) => item.tag === oldPieces[index].tag && squash(item.text) === squash(oldPieces[index].text));
    const visit = (node: ts.Node) => {
        // A translated sentence, `i18n.t('<strong>Bold</strong> then plain')`: its pieces are in the one string.
        if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && same(messagePieces(node.text) ?? [])) {
            edits.push(remove ? removeLiteral(node, source) : { start: node.getStart(), end: node.getEnd(), text: quoteLiteral(written(), node.getText()[0]) });
        }
        if (ts.isJsxElement(node) || ts.isJsxFragment(node)) {
            for (const run of pieceRuns(node, source)) {
                if (same(run) && remove) edits.push(removeJsxText(node, run[0].start, run[run.length - 1].end, source));
                else if (same(run)) edits.push({ start: run[0].start, end: run[run.length - 1].end, text: run[0].lead + written() + run[run.length - 1].trail });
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
export const editText = async (oldText: string | TextPiece[], newText: string | TextPiece[], root = repo) => {
    const files = (await Promise.all(searched.map(dir => sourceFiles(join(root, dir))))).flat();
    const found = [];
    for (const path of files) {
        const source = await readFile(path, 'utf8');
        const result = typeof oldText === 'string' || typeof newText === 'string'
            ? replaceText(source, String(oldText), String(newText), path)
            : replacePieces(source, oldText, newText, path);
        if (result.count) found.push({ path, ...result });
    }
    if (!found.length) {
        throw new Error(typeof oldText === 'string'
            ? 'This text was not found in the slides. It may be built by code; change it in the source.'
            : 'This text was not found as one piece in the slides: part of it may be built by code. Hold Alt and click to change one part of it.');
    }
    if (found.length > 1) {
        throw new Error(`This text is in ${found.length} files, so it was not changed: ${found.map(item => relative(root, item.path)).join(', ')}.`);
    }
    const removed = typeof newText === 'string' ? !newText.trim() : !newText.some(piece => piece.text.trim());
    // A change may be meant for every place a text is written; a removal is meant for the one that was clicked.
    if (removed && found[0].count > 1) throw new Error(`This text is in ${found[0].count} places in ${relative(root, found[0].path)}, so it was not removed. Remove it in the source.`);
    await writeFile(found[0].path, found[0].source);
    return { file: relative(root, found[0].path), count: found[0].count, removed };
};

const readBody = async (req: AsyncIterable<Buffer>) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    return body;
};

const isPieces = (value: unknown): value is TextPiece[] =>
    Array.isArray(value) && value.length > 0 && value.every(piece => ['', 'strong', 'em', 'br'].includes(piece?.tag) && typeof piece.text === 'string');

/** True for `localhost`, `127.0.0.1` and `[::1]`, with or without a port. */
export const isLocalHost = (host: string | undefined) => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host ?? '');

export const editTextPlugin = (): Plugin => ({
    name: 'learning-material:edit-text',
    apply: 'serve',
    // Slides export a plain object, which React cannot hot-swap, so a saved text would reload the page. Instead each
    // presentation's main.tsx accepts the update and renders again into the same root, keeping the deck's state.
    transform(code, id) {
        if (/\/material\/[^/]+\/[^/]+\/src\/main\.tsx$/.test(id)) return `${code}\nimport.meta.hot?.accept();\n`;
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
                const { oldText, newText, oldPieces, newPieces } = JSON.parse(await readBody(req));
                // An emptied text has no pieces left, or is the empty string: it is removed.
                if (isPieces(oldPieces) && Array.isArray(newPieces) && (!newPieces.length || isPieces(newPieces))) {
                    return reply(200, await editText(oldPieces, newPieces));
                }
                if (typeof oldText !== 'string' || typeof newText !== 'string') throw new Error('Type some text.');
                reply(200, await editText(oldText, newText));
            } catch (error) {
                reply(400, { error: error instanceof Error ? error.message : String(error) });
            }
        });
    },
});
