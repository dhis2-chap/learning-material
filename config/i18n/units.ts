import ts from 'typescript';

/**
 * Finds the texts a reader sees in a source file, so they can be translated without rewriting the slides: the English
 * text is the key, as in gettext. One function serves both sides: `pnpm i18n extract` lists the units in `en.pot`,
 * and the translate plugin (plugin.ts) puts the translation in the place of each unit when a deck is built in another
 * language. A unit is
 *
 * - a run of JSX text, with its bold and italic words and the values from code in it:
 *   `Read the <strong>median</strong> for {PERIOD} 3.` The translation keeps the tags and the `{names}`, in any order;
 * - a string or a template (`` `This forecast covers ${n} weeks.` `` reads `This forecast covers {n} weeks.`) that
 *   reads as text, not as code: see `isProse` and the names in `NEVER` and `NOT_TEXT`.
 *
 * Mark what the rules get wrong: `/* i18n *\/ 'week'` is text all the same, `/* i18n-skip *\/ 'Some Key'` is not.
 */
export interface Unit {
    msgid: string;
    start: number;
    end: number;
    /** False for a text that is listed where it is written, such as a slide title named in `takeSlides`. */
    listed: boolean;
    /** The source to put in place of the unit for this translation. Throws when the translation cannot be written. */
    write: (translation: string) => string;
}

const INLINE = new Set(['strong', 'b', 'em', 'i', 'code', 'sub', 'sup', 'u', 'small']);
const squash = (text: string) => text.replace(/\s+/g, ' ');

/** Attributes, properties and variables whose strings are code, at any depth below them. */
const NEVER = new Set(['className', 'class', 'classNames', 'style', 'key', 'viewBox', 'd', 'transform', 'points', 'fill', 'stroke', 'href', 'src', 'id', 'htmlFor', 'testId']);
/** Names whose own string is code: `kind: 'section'`, `type="button"`. */
const NOT_TEXT = new Set(['slug', 'kind', 'type', 'role', 'url', 'path', 'variant', 'mode', 'method', 'target', 'rel', 'lang', 'dir', 'event', 'tag', 'fontFamily', 'textAnchor', 'locale', 'queryKey', 'encoding']);
/** Functions whose arguments are not shown: errors are for developers, the rest look things up. */
const NOT_SHOWN = new Set([
    'Error', 'TypeError', 'RangeError', 'require', 'log', 'warn', 'error', 'info', 'debug', 'includes', 'startsWith', 'endsWith', 'has', 'get', 'indexOf',
    'split', 'replace', 'replaceAll', 'match', 'matchAll', 'test', 'exec', 'querySelector', 'querySelectorAll', 'getElementById', 'closest', 'matches',
    'addEventListener', 'removeEventListener', 'getItem', 'setItem', 'removeItem', 'add', 'remove', 'toggle', 'contains', 'setAttribute', 'getAttribute',
    'createElement', 'createElementNS', 'toLocaleString', 'toLocaleDateString', 'toLocaleTimeString', 'NumberFormat', 'DateTimeFormat', 'fetch', 'URL',
    'RegExp', 'execCommand', 'getContext', 'setProperty', 'getPropertyValue', 'padStart', 'padEnd', 'localeCompare', 'describe', 'it', 'expect',
]);

const CODE_WORD = /[_=;{}[\]\\<>|@]|\(.*\)|^\d+(\.\d+)?(px|em|rem|vh|vw|ms|s|deg|fr|%)$|^#[0-9a-fA-F]{3,8}$|^--|^\.{1,2}\/|:\/\//;
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)+$/;

/** Whether a string reads as text for a person: words, not a class list, a key, a path or a number format. */
export const isProse = (value: string) => {
    const text = squash(value).trim();
    if (!/\p{L}{2}/u.test(text)) return false;
    if (/^[a-z-]+\(.*\)$/.test(text)) return false; // rgba(0, 0, 0, 0.5), translate(4 8)
    const words = text.split(' ');
    if (words.length === 1) return /^\p{Lu}\p{Ll}+[\p{L}’'-]*[….:?!]*$/u.test(text);
    if (words.some(word => CODE_WORD.test(word))) return false;
    // "card kind-slides", "space-between center": every word is lower case and some are joined with hyphens the way
    // class names are. "the now-point of a backtest" has one such word among ordinary ones.
    const lower = words.every(word => /^[a-z0-9-]+$/.test(word));
    if (lower && words.filter(word => KEBAB.test(word)).length * 2 >= words.length) return false;
    return true;
};

const nameOf = (node: ts.Node): string | undefined => {
    if (ts.isPropertyAssignment(node) || ts.isJsxAttribute(node) || ts.isVariableDeclaration(node) || ts.isParameter(node) || ts.isBindingElement(node) || ts.isPropertyDeclaration(node)) {
        const name = node.name;
        return ts.isIdentifier(name) || ts.isStringLiteral(name) ? name.text : ts.isJsxNamespacedName(name) ? name.getText() : undefined;
    }
    return undefined;
};

const calleeName = (node: ts.CallExpression | ts.NewExpression) => {
    const callee = node.expression;
    return ts.isIdentifier(callee) ? callee.text : ts.isPropertyAccessExpression(callee) ? callee.name.text : undefined;
};

const marker = (node: ts.Node, source: string) => {
    // A comment on the same line as what is before it (`= /* i18n */ 'week'`) counts as trailing that, in TypeScript's terms.
    const comments = [...(ts.getLeadingCommentRanges(source, node.pos) ?? []), ...(ts.getTrailingCommentRanges(source, node.pos) ?? [])];
    const texts = comments.map(range => source.slice(range.pos, range.end));
    if (texts.some(text => /\bi18n-skip\b/.test(text))) return 'skip';
    return texts.some(text => /\/\*\s*i18n\s*\*\//.test(text)) ? 'text' : undefined;
};

/** Whether the string at `node` stands where code is: an import, a type, a key, a comparison, a class name. */
const isCode = (node: ts.Node) => {
    let child: ts.Node = node;
    let nearest = true;
    let inCall = false;
    for (let parent = node.parent; parent; child = parent, parent = parent.parent) {
        if (ts.isTypeNode(parent) || ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent) || ts.isExternalModuleReference(parent) || ts.isEnumMember(parent)) return true;
        if (ts.isTypeAliasDeclaration(parent) || ts.isInterfaceDeclaration(parent)) return true;
        if (ts.isElementAccessExpression(parent) && parent.argumentExpression === child) return true;
        if (ts.isCaseClause(parent) && parent.expression === child) return true;
        if (ts.isTaggedTemplateExpression(parent)) return true;
        if (ts.isExpressionStatement(parent) && child === node) return true; // 'use strict'
        if (ts.isBinaryExpression(parent)) {
            const operator = parent.operatorToken.kind;
            const compares = [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsToken, ts.SyntaxKind.InKeyword];
            if (compares.includes(operator)) return true;
        }
        if ((ts.isPropertyAssignment(parent) || ts.isPropertyDeclaration(parent) || ts.isPropertySignature(parent) || ts.isMethodDeclaration(parent)) && parent.name === child) return true;
        if (ts.isComputedPropertyName(parent)) return true;
        if ((ts.isCallExpression(parent) || ts.isNewExpression(parent)) && !inCall && parent.expression !== child) {
            inCall = true;
            const callee = calleeName(parent);
            if (callee && NOT_SHOWN.has(callee)) return true;
            if (ts.isCallExpression(parent) && parent.expression.kind === ts.SyntaxKind.ImportKeyword) return true;
        }
        if (ts.isThrowStatement(parent)) return true;
        const name = nameOf(parent);
        if (name !== undefined) {
            if (NEVER.has(name) || name.startsWith('data-')) return true;
            if (nearest && NOT_TEXT.has(name)) return true;
            nearest = false;
        }
        // What a function does with a text is its own business: stop at the function the text is written in, unless
        // it is the value of an attribute (an inline handler or a render function).
        if (ts.isFunctionDeclaration(parent) || ts.isSourceFile(parent)) break;
    }
    return false;
};

const hasLetter = (text: string) => /\p{L}/u.test(text);

const contains = (node: ts.Node, test: (inner: ts.Node) => boolean): boolean => test(node) || Boolean(ts.forEachChild(node, inner => contains(inner, test) || undefined));

/** A value from code that can stand in a text as `{name}`: no JSX and no text of its own in it. */
const isValue = (expression: ts.Expression) =>
    !contains(expression, inner => ts.isJsxElement(inner) || ts.isJsxSelfClosingElement(inner) || ts.isJsxFragment(inner) || ts.isStringLiteralLike(inner) || ts.isTemplateExpression(inner));

/** Names the values of one unit: `{PERIOD}`, `{name}` for `row.name`, else `{0}`, `{1}`. The same code gets the same name. */
const placeholders = () => {
    const byName = new Map<string, string>();
    const bySource = new Map<string, string>();
    let count = 0;
    return {
        byName,
        name(expression: ts.Node) {
            const source = expression.getText();
            const known = bySource.get(squash(source));
            if (known) return known;
            let wanted = ts.isIdentifier(expression) ? expression.text : ts.isPropertyAccessExpression(expression) && /^[\w.]+$/.test(source) ? expression.name.text : undefined;
            if (wanted && byName.has(wanted)) wanted = undefined;
            const name = wanted ?? String(count++);
            byName.set(name, source);
            bySource.set(squash(source), name);
            return name;
        },
    };
};

const TOKEN = /<\/?[a-z]+\s*\/?>|\{[^{}]*\}/g;

/** The `{names}` and tags a translation uses, checked against the ones the English text has. */
export const checkTranslation = (msgid: string, translation: string): string | undefined => {
    const count = (text: string) => {
        const found = new Map<string, number>();
        for (const [token] of text.matchAll(TOKEN)) {
            const key = token.replace(/\s+/g, '');
            found.set(key, (found.get(key) ?? 0) + 1);
        }
        return found;
    };
    const [source, target] = [count(msgid), count(translation)];
    for (const key of target.keys()) if (!source.has(key)) return `${key} is not in the English text`;
    for (const key of source.keys()) if (key.startsWith('{') && !target.has(key)) return `${key} is missing`;
    return undefined;
};

/** The text of a JSX text node as React shows it: lines are trimmed and joined, empty lines dropped. */
const jsxText = (raw: string) => {
    const lines = raw.split(/\r\n|\n|\r/);
    return lines
        .map((line, index) => {
            let text = line.replace(/\t/g, ' ');
            if (index !== 0) text = text.replace(/^ +/, '');
            if (index !== lines.length - 1) text = text.replace(/ +$/, '');
            return text;
        })
        .filter(Boolean)
        .join(' ');
};

const quoteLiteral = (text: string, quote: string) => {
    const escaped = text
        .replace(/\\/g, '\\\\')
        .replaceAll(quote, `\\${quote}`)
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        .replaceAll(' ', '\\u2028')
        .replaceAll(' ', '\\u2029');
    return `${quote}${quote === '`' ? escaped.replace(/\$\{/g, '\\${') : escaped}${quote}`;
};

type Token = { text: string; start: number; end: number; kind: 'text' | 'tag' | 'value' };

export const findUnits = (source: string, fileName = 'file.tsx'): Unit[] => {
    const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, /\.[jt]sx$/.test(fileName) ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const units: Unit[] = [];
    // A file that is never shown to readers (the editor of `pnpm dev`) says so with a comment: i18n-skip-file.
    if (/\/[/*]\s*i18n-skip-file\b/.test(source)) return units;
    /** Elements and values that are part of a unit already. */
    const taken = new Set<ts.Node>();

    const jsxRuns = (parent: ts.JsxElement | ts.JsxFragment) => {
        const names = placeholders();
        /** The tokens of an inline element (`<strong>…</strong>`), or undefined when something in it is not inline. */
        const inline = (children: ts.NodeArray<ts.JsxChild>): Token[] | undefined => {
            const tokens: Token[] = [];
            for (const child of children) {
                const token = tokenOf(child);
                if (token === 'break') return undefined;
                tokens.push(...token);
            }
            return tokens;
        };
        const tokenOf = (child: ts.JsxChild): Token[] | 'break' => {
            const at = { start: child.pos, end: child.end };
            if (ts.isJsxText(child)) {
                const text = jsxText(source.slice(child.pos, child.end));
                return text ? [{ ...at, text, kind: 'text' }] : [];
            }
            if (ts.isJsxExpression(child)) {
                if (!child.expression) return []; // a comment
                if (ts.isStringLiteralLike(child.expression)) return [{ ...at, text: child.expression.text.replace(/[<>{}]/g, char => `&#${char.charCodeAt(0)};`), kind: 'text' }];
                if (!isValue(child.expression)) return 'break';
                return [{ ...at, text: `{${names.name(child.expression)}}`, kind: 'value' }];
            }
            if (ts.isJsxSelfClosingElement(child) && child.tagName.getText() === 'br' && !child.attributes.properties.length) return [{ ...at, text: '<br/>', kind: 'tag' }];
            if (ts.isJsxElement(child) && INLINE.has(child.openingElement.tagName.getText()) && !child.openingElement.attributes.properties.length) {
                const inner = inline(child.children);
                if (!inner) return 'break';
                const tag = child.openingElement.tagName.getText();
                return [{ ...at, text: `<${tag}>`, kind: 'tag' }, ...inner.map(token => ({ ...token, ...at })), { ...at, text: `</${tag}>`, kind: 'tag' }];
            }
            return 'break';
        };
        const runs: { tokens: Token[]; nodes: ts.Node[] }[] = [{ tokens: [], nodes: [] }];
        for (const child of parent.children) {
            const token = tokenOf(child);
            if (token === 'break') runs.push({ tokens: [], nodes: [] });
            else {
                const run = runs[runs.length - 1];
                run.tokens.push(...token);
                if (token.length) run.nodes.push(child);
            }
        }
        for (const run of runs) {
            // A unit starts and ends with text or a tag: values and spaces at its ends stay as they are.
            const tokens = [...run.tokens];
            const edge = (token: Token | undefined) => token && (token.kind === 'value' || (token.kind === 'text' && !token.text.trim()));
            while (edge(tokens[0])) tokens.shift();
            while (edge(tokens[tokens.length - 1])) tokens.pop();
            if (!tokens.some(token => token.kind === 'text' && hasLetter(token.text))) continue;
            const joined = tokens.map(token => token.text).join('');
            const msgid = joined.trim();
            const lead = /^\s*/.exec(joined)![0];
            const trail = /\s*$/.exec(joined)![0];
            for (const node of run.nodes) if (node.pos >= tokens[0].start && node.end <= tokens[tokens.length - 1].end) taken.add(node);
            units.push({
                msgid,
                start: tokens[0].start,
                end: tokens[tokens.length - 1].end,
                listed: true,
                write: translation => {
                    const problem = checkTranslation(msgid, translation);
                    if (problem) throw new Error(problem);
                    const text = translation.trim().replace(TOKEN, token => {
                        if (!token.startsWith('{')) return token.replace(/\s+/g, '').replace('<br/>', '<br />');
                        return `{${names.byName.get(token.slice(1, -1))}}`;
                    });
                    if (/[<>{}]/.test(translation.replace(TOKEN, ''))) throw new Error('a translation cannot have < > { or } outside tags and {names}');
                    return lead + text + trail;
                },
            });
        }
    };

    const literal = (node: ts.StringLiteral | ts.NoSubstitutionTemplateLiteral | ts.TemplateExpression) => {
        const marked = marker(node, source);
        if (marked === 'skip') return;
        const taking = ts.isArrayLiteralExpression(node.parent) && ts.isCallExpression(node.parent.parent) && calleeName(node.parent.parent) === 'takeSlides';
        if (!taking && isCode(node)) return;
        const start = node.getStart();
        if (ts.isTemplateExpression(node)) {
            if (!node.templateSpans.every(span => isValue(span.expression))) return;
            const names = placeholders();
            const parts = [node.head.text, ...node.templateSpans.flatMap(span => [`{${names.name(span.expression)}}`, span.literal.text])];
            const statics = [node.head.text, ...node.templateSpans.map(span => span.literal.text)];
            if (statics.some(text => /[{}]/.test(text))) return;
            if (marked !== 'text' && !isProse(parts.map(part => (part.startsWith('{') ? 'x' : part)).join(''))) return;
            const joined = parts.join('');
            const msgid = joined.trim();
            if (!msgid) return;
            units.push({
                msgid,
                start,
                end: node.end,
                listed: true,
                write: translation => {
                    const problem = checkTranslation(msgid, translation);
                    if (problem) throw new Error(problem);
                    let text = '';
                    let last = 0;
                    const whole = /^\s*/.exec(joined)![0] + translation.trim() + /\s*$/.exec(joined)![0];
                    for (const match of whole.matchAll(/\{([^{}]*)\}/g)) {
                        text += `${quoteLiteral(whole.slice(last, match.index), '`').slice(1, -1)}\${${names.byName.get(match[1])}}`;
                        last = match.index + match[0].length;
                    }
                    return `\`${text}${quoteLiteral(whole.slice(last), '`').slice(1, -1)}\``;
                },
            });
            for (const span of node.templateSpans) taken.add(span.expression);
            return;
        }
        if (!node.text.trim() || (!taking && marked !== 'text' && !isProse(node.text))) return;
        const msgid = squash(node.text).trim();
        const quote = source[start];
        const attribute = ts.isJsxAttribute(node.parent);
        units.push({
            msgid,
            start,
            end: node.end,
            listed: !taking,
            write: translation => {
                const text = /^\s*/.exec(node.text)![0] + translation.trim() + /\s*$/.exec(node.text)![0];
                if (!attribute) return quoteLiteral(text, quote);
                return text.includes(quote) || text.includes('\n') ? `{${JSON.stringify(text)}}` : `${quote}${text}${quote}`;
            },
        });
    };

    const visit = (node: ts.Node) => {
        if (taken.has(node)) return;
        if (ts.isJsxElement(node) || ts.isJsxFragment(node)) jsxRuns(node);
        else if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node)) literal(node);
        ts.forEachChild(node, visit);
    };
    visit(file);
    // A unit inside another (a string in a value that became part of a text) is left to the outer one.
    const sorted = units.sort((a, b) => a.start - b.start || b.end - a.end);
    return sorted.filter((unit, index) => !sorted.slice(0, index).some(other => other.end > unit.start && other !== unit && other.end >= unit.end));
};

/** The source with every unit that `translate` knows replaced. Units it returns undefined for stay as they are. */
export const translateSource = (source: string, fileName: string, translate: (msgid: string) => string | undefined, onProblem: (message: string) => void = () => {}) => {
    const edits: { start: number; end: number; text: string }[] = [];
    for (const unit of findUnits(source, fileName)) {
        const translation = translate(unit.msgid);
        if (translation === undefined) continue;
        try {
            edits.push({ start: unit.start, end: unit.end, text: unit.write(translation) });
        } catch (error) {
            onProblem(`"${unit.msgid}": ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    return { source: edits.reduceRight((text, edit) => text.slice(0, edit.start) + edit.text + text.slice(edit.end), source), count: edits.length };
};
