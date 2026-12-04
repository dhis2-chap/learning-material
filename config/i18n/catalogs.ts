import { existsSync, readFileSync, statSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import ts from 'typescript';
import { listCollections } from '../../scripts/lib/presentations.mjs';
import { potHeaders } from '../../scripts/lib/po.mjs';
import { presentationTexts, seriesTexts, vocabularyTexts } from '../../scripts/lib/translations.mjs';
import { findUnits } from './units';

/**
 * What goes into which catalog. A presentation with `languages: [fr]` in presentation.yaml is translated: its own
 * source files, and every file of this repository they import (slides taken from other decks, the slide library,
 * the deck itself), each listed in the catalog of the package it is in. A series with `languages` gets a catalog
 * for its page. chap-blocks (vendor/) is not listed: its texts are translated in its own repository.
 */
export const REPO = resolve(import.meta.dirname, '../..');

export interface Template {
    /** The folder the catalog is in, from the repository root: `material/moh-seminar/seminar-models/i18n`. */
    folder: string;
    project: string;
    languages: string[];
    entries: { msgid: string; refs: string[]; notes?: string[] }[];
}

type Manifest = { name?: string; exports?: Record<string, string> | string; main?: string };

const workspacePackages = async () => {
    const found = new Map<string, { dir: string; manifest: Manifest }>();
    for (const group of ['packages', ...(await readdir(join(REPO, 'material'))).map(name => `material/${name}`)]) {
        for (const entry of await readdir(join(REPO, group), { withFileTypes: true }).catch(() => [])) {
            const dir = join(REPO, group, entry.name);
            if (!entry.isDirectory() || !existsSync(join(dir, 'package.json'))) continue;
            const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as Manifest;
            if (manifest.name) found.set(manifest.name, { dir, manifest });
        }
    }
    return found;
};

const asFile = (path: string) => {
    for (const candidate of [path, `${path}.ts`, `${path}.tsx`, join(path, 'index.ts'), join(path, 'index.tsx')]) {
        if (/\.tsx?$/.test(candidate) && existsSync(candidate) && statSync(candidate).isFile()) return candidate;
    }
    return undefined;
};

type Range = [start: number, end: number];

interface Module {
    file: string;
    source: ts.SourceFile;
    /** What is declared at the top of the file, by name. */
    declared: Map<string, ts.Node>;
    /** Local name to where it is imported from; `name` is `*` for a whole module. */
    imported: Map<string, { from: string; name: string }>;
    /** `export { a as b }`: exported name to local name. */
    renamed: Map<string, string>;
    /** `export * from` and `export { a as b } from`. */
    forwarded: { from: string; names?: Map<string, string> }[];
}

const bindingNames = (name: ts.BindingName): string[] =>
    ts.isIdentifier(name) ? [name.text] : name.elements.flatMap(element => (ts.isOmittedExpression(element) ? [] : bindingNames(element.name)));

const readModule = async (file: string): Promise<Module> => {
    const source = ts.createSourceFile(file, await readFile(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const module: Module = { file, source, declared: new Map(), imported: new Map(), renamed: new Map(), forwarded: [] };
    for (const statement of source.statements) {
        if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
            const from = statement.moduleSpecifier.text;
            const clause = statement.importClause;
            if (clause?.name) module.imported.set(clause.name.text, { from, name: 'default' });
            const bindings = clause?.namedBindings;
            if (bindings && ts.isNamespaceImport(bindings)) module.imported.set(bindings.name.text, { from, name: '*' });
            else for (const element of bindings?.elements ?? []) module.imported.set(element.name.text, { from, name: (element.propertyName ?? element.name).text });
        } else if (ts.isExportDeclaration(statement)) {
            const names = statement.exportClause && ts.isNamedExports(statement.exportClause)
                ? new Map(statement.exportClause.elements.map(element => [element.name.text, (element.propertyName ?? element.name).text]))
                : undefined;
            if (statement.moduleSpecifier && ts.isStringLiteral(statement.moduleSpecifier)) module.forwarded.push({ from: statement.moduleSpecifier.text, names });
            else for (const [exported, local] of names ?? []) module.renamed.set(exported, local);
        } else if (ts.isVariableStatement(statement)) {
            for (const declaration of statement.declarationList.declarations) for (const name of bindingNames(declaration.name)) module.declared.set(name, declaration);
        } else if ((ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement) || ts.isEnumDeclaration(statement)) && statement.name) {
            module.declared.set(statement.name.text, statement);
        } else if (ts.isExportAssignment(statement)) {
            module.declared.set('default', statement);
        }
    }
    return module;
};

/**
 * The parts of the source files that the presentations starting at `entries` (their main.tsx) show: every
 * declaration they use, followed through imports, by name. A deck that takes slides from another one
 * (`takeSlides(session1, ['Take home'])`) uses only those slides of it and what they need, so a translator gets the
 * slides that are shown and not the whole of the other deck. Where the slides cannot be told apart, all are taken.
 */
export const shownSource = async (entries: string[]) => {
    const packages = await workspacePackages();
    const modules = new Map<string, Promise<Module>>();
    const moduleOf = (file: string) => modules.get(file) ?? modules.set(file, readModule(file)).get(file)!;
    const ranges = new Map<string, Range[]>();
    const done = new Set<ts.Node>();

    const resolveImport = (file: string, from: string) => {
        if (from.startsWith('.')) return asFile(resolve(dirname(file), from));
        const [, name, sub = ''] = /^(@[^/]+\/[^/]+)(?:\/(.*))?$/.exec(from) ?? [];
        const found = name ? packages.get(name) : undefined;
        if (!found) return undefined;
        const { exports, main } = found.manifest;
        const mapped = typeof exports === 'string' ? (sub ? undefined : exports) : exports?.[sub ? `./${sub}` : '.'];
        return asFile(join(found.dir, mapped ?? (sub || main || 'src/index')));
    };

    /** Where `name`, as `file` exports or declares it, is declared. */
    const find = async (file: string, name: string, seen = new Set<string>()): Promise<{ module: Module; node: ts.Node } | undefined> => {
        if (seen.has(`${file}:${name}`)) return undefined;
        seen.add(`${file}:${name}`);
        const module = await moduleOf(file);
        const local = module.renamed.get(name) ?? name;
        const node = module.declared.get(local);
        if (node) return { module, node };
        const viaImport = module.imported.get(local);
        if (viaImport && viaImport.name !== '*') {
            const target = resolveImport(file, viaImport.from);
            return target ? find(target, viaImport.name, seen) : undefined;
        }
        for (const { from, names } of module.forwarded) {
            if (names && !names.has(name)) continue;
            const target = resolveImport(file, from);
            const found = target ? await find(target, names?.get(name) ?? name, seen) : undefined;
            if (found) return found;
        }
        return undefined;
    };

    const show = async (module: Module, node: ts.Node) => {
        if (done.has(node)) return;
        done.add(node);
        ranges.set(module.file, [...(ranges.get(module.file) ?? []), [node.getFullStart(), node.end]]);
        await uses(module, node);
    };

    const showAll = async (module: Module) => {
        for (const statement of module.source.statements) await show(module, statement);
    };

    /** The title of a slide written as an object: a string, or a constant that holds one (`title: TITLE`). */
    const titleOf = async (module: Module | undefined, node: ts.Node | undefined) => {
        const object = node && ts.isVariableDeclaration(node) ? node.initializer : node;
        if (!module || !object || !ts.isObjectLiteralExpression(object)) return undefined;
        const title = object.properties.find(property => ts.isPropertyAssignment(property) && property.name.getText() === 'title');
        if (!title || !ts.isPropertyAssignment(title)) return undefined;
        if (ts.isStringLiteralLike(title.initializer)) return title.initializer.text;
        const constant = ts.isIdentifier(title.initializer) ? (await find(module.file, title.initializer.text))?.node : undefined;
        const value = constant && ts.isVariableDeclaration(constant) ? constant.initializer : undefined;
        return value && ts.isStringLiteralLike(value) ? value.text : undefined;
    };

    const takeCall = (node: ts.Node) =>
        ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'takeSlides' && node.arguments.length >= 2 &&
        ts.isIdentifier(node.arguments[0]) && ts.isArrayLiteralExpression(node.arguments[1]) && node.arguments[1].elements.every(ts.isStringLiteralLike)
            ? { from: node.arguments[0], titles: (node.arguments[1].elements as ts.NodeArray<ts.StringLiteralLike>).map(element => element.text), rest: node.arguments.slice(2) }
            : undefined;

    const unwrap = (node: ts.Node | undefined): ts.Node | undefined => {
        let inner = node && ts.isVariableDeclaration(node) ? node.initializer : node;
        while (inner && (ts.isAsExpression(inner) || ts.isSatisfiesExpression(inner) || ts.isParenthesizedExpression(inner))) inner = inner.expression;
        return inner;
    };

    /** Shows the slides in `elements` whose title is still in `wanted`, and takes those titles out of it. */
    const match = async (module: Module, elements: Iterable<ts.Expression>, wanted: Set<string>): Promise<void> => {
        for (const element of elements) {
            if (ts.isObjectLiteralExpression(element)) {
                const title = await titleOf(module, element);
                if (title !== undefined && wanted.delete(title)) await show(module, element);
            } else if (ts.isIdentifier(element)) {
                const slide = await find(module.file, element.text);
                const title = await titleOf(slide?.module, slide?.node);
                if (slide && title !== undefined && wanted.delete(title)) await show(slide.module, slide.node);
            } else if (ts.isSpreadElement(element)) {
                const inner = takeCall(element.expression);
                if (inner) {
                    const shared = inner.titles.filter(title => wanted.delete(title));
                    if (shared.length) await take(module, inner.from.text, shared);
                } else if (ts.isIdentifier(element.expression)) {
                    // ...moreSlides, a list declared elsewhere
                    const list = await find(module.file, element.expression.text);
                    const array = unwrap(list?.node);
                    if (list && array && ts.isArrayLiteralExpression(array)) await match(list.module, array.elements, wanted);
                } else if (ts.isCallExpression(element.expression) && element.expression.arguments[0] && ts.isArrayLiteralExpression(element.expression.arguments[0])) {
                    // reuseSlides([a, b], part)
                    await match(module, element.expression.arguments[0].elements, wanted);
                }
            }
        }
    };

    /** Shows the slides with these titles of the presentation `name` refers to in `module`. */
    const take = async (module: Module, name: string, titles: string[]): Promise<void> => {
        const found = await find(module.file, name);
        if (!found) return;
        const object = unwrap(found.node);
        // export const presentation = session1;
        if (object && ts.isIdentifier(object)) return take(found.module, object.text, titles);
        const slides = object && ts.isObjectLiteralExpression(object)
            ? object.properties.find(property => ts.isPropertyAssignment(property) && property.name.getText() === 'slides')
            : undefined;
        const list = slides && ts.isPropertyAssignment(slides) ? unwrap(slides.initializer) : undefined;
        if (!list || !ts.isArrayLiteralExpression(list)) return show(found.module, found.node);
        const wanted = new Set(titles);
        await match(found.module, list.elements, wanted);
        // A slide whose title is worked out by code cannot be told from the others: take the whole deck.
        if (wanted.size) {
            if (process.env.I18N_DEBUG) console.warn(`${found.module.file}: no slide found for ${[...wanted].join(' | ')}`);
            await show(found.module, found.node);
        }
    };

    const uses = async (module: Module, node: ts.Node): Promise<void> => {
        const taking = takeCall(node);
        if (taking) {
            await take(module, taking.from.text, taking.titles);
            for (const argument of taking.rest) await uses(module, argument);
            return;
        }
        if (ts.isIdentifier(node)) {
            const parent = node.parent;
            const isName = ((ts.isPropertyAccessExpression(parent) || ts.isPropertyAssignment(parent) || ts.isJsxAttribute(parent) || ts.isPropertySignature(parent)) && parent.name === node);
            if (!isName) {
                const imported = module.imported.get(node.text);
                if (imported?.name === '*') {
                    const target = resolveImport(module.file, imported.from);
                    if (target) await showAll(await moduleOf(target));
                } else if (module.declared.has(node.text) || imported) {
                    const found = await find(module.file, node.text);
                    if (found) await show(found.module, found.node);
                }
            }
        }
        for (const child of node.getChildren(module.source)) await uses(module, child);
    };

    for (const entry of entries) await showAll(await moduleOf(entry));
    return ranges;
};

/** The folder of the package a file is in. */
const packageOf = (file: string) => {
    let dir = dirname(file);
    while (!existsSync(join(dir, 'package.json'))) dir = dirname(dir);
    return dir;
};

/** Every catalog the translated material needs, with its English texts in reading order. */
export const templates = async (root = REPO): Promise<Template[]> => {
    const collections = await listCollections(root);
    const all = collections.flatMap(collection => collection.presentations);
    const byFolder = new Map<string, Template & { seen: Map<string, { msgid: string; refs: string[]; notes?: string[] }> }>();
    const catalog = (folder: string, project: string) => {
        if (!byFolder.has(folder)) byFolder.set(folder, { folder, project, languages: [], entries: [], seen: new Map() });
        return byFolder.get(folder)!;
    };
    const add = (into: ReturnType<typeof catalog>, msgid: string, ref: string, languages: string[], note?: string) => {
        for (const lang of languages) if (!into.languages.includes(lang)) into.languages.push(lang);
        const entry = into.seen.get(msgid);
        if (entry) {
            if (!entry.refs.includes(ref)) entry.refs.push(ref);
            return;
        }
        const created = { msgid, refs: [ref], ...(note ? { notes: [note] } : {}) };
        into.seen.set(msgid, created);
        into.entries.push(created);
    };

    for (const lang of new Set(all.flatMap(item => (item.languages ?? []) as string[]))) {
        const translated = all.filter(item => (item.languages ?? []).includes(lang));
        for (const item of translated) {
            const own = catalog(`material/${item.path}/i18n`, item.slug);
            for (const text of presentationTexts(item)) add(own, text, 'presentation.yaml', [lang], 'Shown on the card of this presentation');
        }
        const shown = await shownSource(translated.map(item => join(root, 'material', item.path, 'src/main.tsx')));
        for (const [file, ranges] of [...shown].sort(([a], [b]) => a.localeCompare(b))) {
            if (/\/vendor\/|\/node_modules\//.test(file)) continue;
            const dir = packageOf(file);
            const into = catalog(relative(root, join(dir, 'i18n')), relative(root, dir).split('/').pop()!);
            for (const unit of findUnits(await readFile(file, 'utf8'), file)) {
                if (unit.listed && ranges.some(([start, end]) => unit.start >= start && unit.end <= end)) add(into, unit.msgid, relative(dir, file), [lang]);
            }
        }
    }
    // The slides file is what a translator reads first; the views it uses come after.
    for (const item of byFolder.values()) {
        const rank = (entry: { refs: string[] }) => (entry.refs[0] === 'presentation.yaml' ? 0 : /(^|\/)slides\.tsx$/.test(entry.refs[0]) ? 1 : 2);
        item.entries = item.entries.map((entry, index) => ({ entry, index })).sort((a, b) => rank(a.entry) - rank(b.entry) || a.index - b.index).map(({ entry }) => entry);
    }

    const siteLanguages = new Set<string>();
    for (const series of collections.series) {
        const languages: string[] = series.languages ?? [];
        if (!languages.length) continue;
        const into = catalog(`material/${series.path}/i18n`, `series-${series.slug}`);
        const fromYaml = new Set([series.title, series.summary, series.when].filter(Boolean).map((text: string) => text.replace(/\s+/g, ' ').trim()));
        for (const text of seriesTexts(series)) add(into, text, fromYaml.has(text) ? 'series.yaml' : 'series.md', languages);
        for (const lang of languages) siteLanguages.add(lang);
    }
    if (siteLanguages.size) {
        const into = catalog('material/i18n', 'site');
        const page = await readFile(join(root, 'scripts/lib/site-page.mjs'), 'utf8');
        for (const [, text] of page.matchAll(/\bt\('((?:[^'\\]|\\.)*)'\)/g)) add(into, text.replace(/\\(.)/g, '$1'), 'scripts/lib/site-page.mjs', [...siteLanguages], 'Shown on the pages around the presentations');
        for (const text of vocabularyTexts(collections.vocabulary)) add(into, text, 'material/vocabulary.yaml', [...siteLanguages]);
    }
    return [...byFolder.values()].map(({ folder, project, languages, entries }) => ({ folder, project, languages: languages.sort(), entries }));
};

export const potOf = (template: Template) => ({ headers: potHeaders(template.project), entries: template.entries.map(entry => ({ ...entry, msgstr: '' })) });
