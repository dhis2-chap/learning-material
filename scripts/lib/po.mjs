// Gettext catalogs, the format Transifex (and every DHIS2 app) uses: `en.pot` holds the English texts, `<lang>.po`
// the same texts with their translation. The English text is the key (`msgid`), so there are no ids to keep in step.
// Only what this repository needs: one msgid per entry (no plurals, no msgctxt), `#:` where it is from, `#.` a note
// for the translator, `#,` flags (`fuzzy`: a guess to review, never shown) and `#~` entries no longer in the source.

/** @typedef {{ msgid: string, msgstr: string, refs?: string[], notes?: string[], flags?: string[], obsolete?: boolean }} Entry */
/** @typedef {{ headers: Record<string, string>, entries: Entry[] }} Catalog */

const unquote = text => JSON.parse(text.replace(/\\(?!["\\nrt])/g, '\\\\'));
const quote = text => `"${text.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\t/g, '\\t').replace(/\r/g, '\\r').replace(/\n/g, '\\n')}"`;

/** A string as PO writes it: on one line, or, when it has line breaks, one line per line of text. */
const field = (name, text) => {
    const lines = text.split(/(?<=\n)/);
    return lines.length > 1 ? `${name} ""\n${lines.map(quote).join('\n')}` : `${name} ${quote(text)}`;
};

/** @returns {Catalog} */
export function parsePo(text) {
    /** @type {Entry[]} */
    const entries = [];
    let entry = { msgid: '', msgstr: '', refs: [], notes: [], flags: [], obsolete: false };
    let target = null;
    let started = false;
    const flush = () => {
        if (started) entries.push(entry);
        entry = { msgid: '', msgstr: '', refs: [], notes: [], flags: [], obsolete: false };
        target = null;
        started = false;
    };
    for (const raw of text.split(/\r?\n/)) {
        let line = raw.trim();
        if (!line) {
            flush();
            continue;
        }
        if (line.startsWith('#~')) {
            entry.obsolete = true;
            line = line.slice(2).trim();
        } else if (line.startsWith('#')) {
            // A comment after the strings starts the next entry.
            if (target) flush();
            if (line.startsWith('#:')) entry.refs.push(...line.slice(2).trim().split(/\s+/).filter(Boolean));
            else if (line.startsWith('#.')) entry.notes.push(line.slice(2).trim());
            else if (line.startsWith('#,')) entry.flags.push(...line.slice(2).split(',').map(flag => flag.trim()).filter(Boolean));
            continue;
        }
        const keyword = /^(msgid|msgstr)\s+(".*")$/.exec(line);
        if (keyword) {
            if (keyword[1] === 'msgid' && target) flush();
            target = keyword[1];
            started = true;
            entry[target] += unquote(keyword[2]);
        } else if (line.startsWith('"') && target) {
            entry[target] += unquote(line);
        } else {
            throw new Error(`Cannot read this line of a .po file: ${raw}`);
        }
    }
    flush();
    const head = entries.find(item => item.msgid === '' && !item.obsolete);
    const headers = Object.fromEntries((head?.msgstr ?? '').split('\n').filter(Boolean).map(line => {
        const at = line.indexOf(':');
        return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
    }));
    return { headers, entries: entries.filter(item => item !== head) };
}

/** @param {Catalog} catalog */
export function formatPo({ headers, entries }) {
    const head = `msgid ""\n${field('msgstr', Object.entries(headers).map(([key, value]) => `${key}: ${value}\n`).join(''))}`;
    const blocks = entries.map(entry => {
        const lines = [];
        const prefix = entry.obsolete ? '#~ ' : '';
        if (!entry.obsolete) {
            for (const note of entry.notes ?? []) lines.push(`#. ${note}`);
            for (const ref of entry.refs ?? []) lines.push(`#: ${ref}`);
        }
        if (entry.flags?.length) lines.push(`#, ${entry.flags.join(', ')}`);
        for (const part of [field('msgid', entry.msgid), field('msgstr', entry.msgstr)]) lines.push(...part.split('\n').map(line => prefix + line));
        return lines.join('\n');
    });
    return `${[head, ...blocks].join('\n\n')}\n`;
}

export const potHeaders = project => ({
    'Project-Id-Version': project,
    'MIME-Version': '1.0',
    'Content-Type': 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding': '8bit',
});

export const poHeaders = (project, lang) => ({ ...potHeaders(project), Language: lang });

const bigrams = text => {
    const clean = text.toLowerCase().replace(/\s+/g, ' ');
    const found = new Map();
    for (let index = 0; index < clean.length - 1; index += 1) {
        const pair = clean.slice(index, index + 2);
        found.set(pair, (found.get(pair) ?? 0) + 1);
    }
    return found;
};

/** How alike two texts are, 0 to 1 (shared letter pairs). */
export const similarity = (a, b) => {
    const [first, second] = [bigrams(a), bigrams(b)];
    let shared = 0;
    let total = 0;
    for (const [pair, count] of first) {
        shared += Math.min(count, second.get(pair) ?? 0);
        total += count;
    }
    for (const count of second.values()) total += count;
    return total ? (2 * shared) / total : 0;
};

const FUZZY_FROM = 0.6;
const isFuzzy = entry => (entry.flags ?? []).includes('fuzzy');

/** The translation an entry gives: none when it is empty, a guess (`fuzzy`) or no longer in the source. */
export const translationOf = entry => (entry.msgstr && !entry.obsolete && !isFuzzy(entry) ? entry.msgstr : undefined);

/**
 * Brings a translation file in step with the English texts, as gettext's msgmerge does. A text that is still there
 * keeps its translation. A text that changed gets the translation of the old text most like it, marked `fuzzy` for
 * review and not shown until someone confirms it. Translations of texts that are gone stay at the end (`#~`), so a
 * text that comes back, or moves to another file, finds its translation again.
 * @param {Catalog} template the English texts (en.pot)
 * @param {Catalog | undefined} old the translation file as it is
 * @returns {Catalog}
 */
export function mergePo(template, old, lang) {
    const previous = new Map((old?.entries ?? []).map(entry => [entry.msgid, entry]));
    const kept = new Set(template.entries.map(entry => entry.msgid));
    const spare = (old?.entries ?? []).filter(entry => !kept.has(entry.msgid) && entry.msgstr);
    const used = new Set();
    const entries = template.entries.map(entry => {
        const before = previous.get(entry.msgid);
        if (before?.msgstr) return { ...entry, msgstr: before.msgstr, flags: before.obsolete ? [] : (before.flags ?? []).filter(flag => flag === 'fuzzy') };
        let best;
        for (const candidate of spare) {
            const score = similarity(entry.msgid, candidate.msgid);
            if (score >= FUZZY_FROM && (!best || score > best.score)) best = { candidate, score };
        }
        if (!best) return { ...entry, msgstr: '', flags: [] };
        used.add(best.candidate);
        return { ...entry, msgstr: best.candidate.msgstr, flags: ['fuzzy'] };
    });
    const obsolete = spare.filter(entry => !used.has(entry)).map(entry => ({ msgid: entry.msgid, msgstr: entry.msgstr, flags: (entry.flags ?? []).filter(flag => flag === 'fuzzy'), obsolete: true }));
    return { headers: { ...poHeaders(template.headers['Project-Id-Version'] ?? '', lang), ...(old?.headers ?? {}), 'Project-Id-Version': template.headers['Project-Id-Version'] ?? '' }, entries: [...entries, ...obsolete] };
}

/** How far a translation file has come. */
export const progress = catalog => {
    const live = catalog.entries.filter(entry => !entry.obsolete);
    const fuzzy = live.filter(entry => entry.msgstr && isFuzzy(entry)).length;
    const translated = live.filter(entry => translationOf(entry) !== undefined).length;
    return { total: live.length, translated, fuzzy, untranslated: live.length - translated - fuzzy };
};
