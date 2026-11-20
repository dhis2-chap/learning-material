// pnpm sync:terminology [--check]: bring in the team's terminology from its source, terminology.yaml in the public
// repo dhis2-chap/user-stories, and save it as material/guides/glossary/src/data/terminology.json. The glossary page
// reads that file, so the wording of a term is changed in user-stories, never here. --check changes nothing and fails
// when the saved copy is behind the source. A file that does not pass the checks is never saved: the copy stays as it
// is and the script fails. .github/workflows/sync-terminology.yml runs this on a schedule and commits the result.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { checkTerms, fetchSource, SOURCE } from './lib/terminology.mjs';

const target = fileURLToPath(new URL('../material/guides/glossary/src/data/terminology.json', import.meta.url));
const check = process.argv.includes('--check');

const saved = existsSync(target) ? JSON.parse(readFileSync(target, 'utf8')) : null;
const source = await fetchSource(process.env.GITHUB_TOKEN);

let terms;
try {
    terms = parse(source.text);
} catch (error) {
    console.error(`${SOURCE.path} at ${source.commit.slice(0, 7)} is not valid YAML: ${error.message}`);
    process.exit(1);
}
const errors = checkTerms(terms);
if (errors.length > 0) {
    console.error(`${SOURCE.path} at ${source.commit.slice(0, 7)} in ${SOURCE.repo} does not pass the checks, so the copy here is left as it is:`);
    for (const error of errors) console.error(`  ${error}`);
    process.exit(1);
}

if (saved && JSON.stringify(saved.terms) === JSON.stringify(terms)) {
    console.log(`The terminology is up to date (${terms.length} terms, ${SOURCE.repo} at ${saved.source.commit.slice(0, 7)}).`);
    process.exit(0);
}
if (check) {
    console.error(`The saved terminology is behind ${SOURCE.repo} (${source.commit.slice(0, 7)}, ${source.date}). Run: pnpm sync:terminology`);
    process.exit(1);
}
const copy = { source: { repo: SOURCE.repo, path: SOURCE.path, commit: source.commit, date: source.date }, terms };
writeFileSync(target, `${JSON.stringify(copy, null, 2)}\n`);
console.log(`Saved ${terms.length} terms from ${SOURCE.repo} at ${source.commit.slice(0, 7)} (${source.date}).`);
