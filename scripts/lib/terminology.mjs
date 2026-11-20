// The team's terminology has one source: terminology.yaml in the public repo dhis2-chap/user-stories. This file knows
// where it is, how to fetch it and how to check it, for scripts/sync-terminology.mjs. The rules are those of that
// repo's check_terminology.py; they are repeated here so that a broken file there never replaces the copy here.
export const SOURCE = { repo: 'dhis2-chap/user-stories', path: 'terminology.yaml', branch: 'main' };

const GROUPS = ['Products', 'Models', 'Evaluation', 'Model Marketplace'];
const STATUSES = ['current', 'proposed'];
const REQUIRED = ['id', 'term', 'group', 'status', 'definition'];
const OPTIONAL = ['note', 'details', 'aliases', 'avoid', 'see_also'];
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const isText = value => typeof value === 'string' && value.trim() !== '';

/** A name as lower-case words, so 'chap-core', 'chap_core' and 'Chap core' are one name. */
export const nameKey = name => name.toLowerCase().replace(/[-_/]+/g, ' ').trim().split(/\s+/).join(' ');

/** What is wrong with a parsed terminology file, as lines of text. None means it can be used. */
export const checkTerms = terms => {
    if (!Array.isArray(terms) || terms.length === 0) return ['must be a non-empty list of terms'];
    const errors = [];
    const ids = new Set();
    const names = new Map();
    terms.forEach((entry, i) => {
        if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
            errors.push(`term #${i + 1}: is not a mapping`);
            return;
        }
        const where = isText(entry.id) ? entry.id : `term #${i + 1}`;
        for (const key of REQUIRED) if (!(key in entry)) errors.push(`${where}: missing \`${key}\``);
        for (const key of Object.keys(entry)) if (!REQUIRED.includes(key) && !OPTIONAL.includes(key)) errors.push(`${where}: unknown field \`${key}\``);
        if ('id' in entry) {
            if (!isText(entry.id) || !ID.test(entry.id)) errors.push(`${where}: \`id\` must be kebab-case`);
            else if (ids.has(entry.id)) errors.push(`${where}: duplicate id`);
            else ids.add(entry.id);
        }
        for (const key of ['term', 'definition', 'note', 'details']) if (key in entry && !isText(entry[key])) errors.push(`${where}: \`${key}\` must be non-empty text`);
        if ('group' in entry && !GROUPS.includes(entry.group)) errors.push(`${where}: \`group\` must be one of ${GROUPS.join(', ')}`);
        if ('status' in entry && !STATUSES.includes(entry.status)) errors.push(`${where}: \`status\` must be one of ${STATUSES.join(', ')}`);
        const entryNames = isText(entry.term) ? [entry.term] : [];
        for (const key of ['aliases', 'avoid']) {
            if (!(key in entry)) continue;
            if (!Array.isArray(entry[key]) || entry[key].length === 0 || !entry[key].every(isText)) errors.push(`${where}: \`${key}\` must be a non-empty list of names`);
            else entryNames.push(...entry[key]);
        }
        if (new Set(entryNames).size !== entryNames.length) errors.push(`${where}: a name is listed twice in \`term\`, \`aliases\` and \`avoid\``);
        for (const key of new Set(entryNames.map(nameKey))) {
            if (names.has(key)) errors.push(`${where}: the name '${key}' is already a name of \`${names.get(key)}\``);
            else names.set(key, where);
        }
    });
    for (const entry of terms) {
        if (entry === null || typeof entry !== 'object' || !('see_also' in entry)) continue;
        const where = isText(entry.id) ? entry.id : '?';
        if (!Array.isArray(entry.see_also) || entry.see_also.length === 0 || !entry.see_also.every(isText)) {
            errors.push(`${where}: \`see_also\` must be a non-empty list of term ids`);
            continue;
        }
        for (const other of entry.see_also) {
            if (other === entry.id) errors.push(`${where}: \`see_also\` points to the term itself`);
            else if (!ids.has(other)) errors.push(`${where}: \`see_also\` names \`${other}\`, which is not a term id`);
        }
    }
    return errors;
};

const get = async (url, headers = {}) => {
    const response = await fetch(url, { headers: { 'User-Agent': 'learning-material-sync-terminology', ...headers } });
    if (!response.ok) throw new Error(`${url} answered ${response.status} ${response.statusText}`);
    return response;
};

/**
 * The source file as it is on its main branch: the commit that last changed it, that commit's date, and the text at
 * exactly that commit, so the three always belong together. `token` (a GitHub token) raises the API's rate limit.
 */
export const fetchSource = async token => {
    const auth = token ? { Authorization: `Bearer ${token}` } : {};
    const commits = await (await get(`https://api.github.com/repos/${SOURCE.repo}/commits?path=${SOURCE.path}&sha=${SOURCE.branch}&per_page=1`, { Accept: 'application/vnd.github+json', ...auth })).json();
    if (!Array.isArray(commits) || commits.length === 0) throw new Error(`No commit found for ${SOURCE.path} in ${SOURCE.repo}`);
    const commit = commits[0].sha;
    const text = await (await get(`https://raw.githubusercontent.com/${SOURCE.repo}/${commit}/${SOURCE.path}`)).text();
    return { commit, date: commits[0].commit.committer.date, text };
};
