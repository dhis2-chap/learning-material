import { describe, expect, it } from 'vitest';
import { formatPo, mergePo, parsePo, progress, translationOf } from '../../scripts/lib/po.mjs';
import { markdownTexts, translateMarkdown } from '../../scripts/lib/translations.mjs';
import { checkTranslation, findUnits, isProse, translateSource } from './units';

const ids = (source: string) => findUnits(source).filter(unit => unit.listed).map(unit => unit.msgid);
const translated = (source: string, texts: Record<string, string>) => translateSource(source, 'file.tsx', msgid => texts[msgid]).source;

describe('isProse', () => {
    it('takes text for people', () => {
        expect(['Take home', 'Training', 'the now-point of a backtest', 'cases per 1000', 'Yes.', 'Loading…'].every(isProse)).toBe(true);
    });
    it('leaves code', () => {
        expect(['week', 'CRPS', 'flow-step flow-step-rule', '1px solid red', 'rgba(229, 57, 53, 0.65)', 'seminar-models', '0 0 24 24', './slides', 'card kind-slides'].some(isProse)).toBe(false);
    });
});

describe('findUnits', () => {
    it('reads a sentence with bold words and values from code as one text', () => {
        const source = `const a = <p>
            Read the <strong>median</strong> for{' '}
            {PERIOD} 3 of {data.name}.
        </p>;`;
        expect(ids(source)).toEqual(['Read the <strong>median</strong> for {PERIOD} 3 of {name}.']);
        expect(translated(source, { 'Read the <strong>median</strong> for {PERIOD} 3 of {name}.': 'Pour {name}, lisez la <strong>médiane</strong> de {PERIOD} 3.' }))
            .toBe('const a = <p>Pour {data.name}, lisez la <strong>médiane</strong> de {PERIOD} 3.</p>;');
    });

    it('ends a text at an element that is not bold or italic, and at code that has text of its own', () => {
        expect(ids(`const a = <div>Before <a href="x">the link</a> after {on ? <b>yes</b> : 'no'} end</div>;`)).toEqual(['Before', 'the link', 'after', 'yes', 'end']);
    });

    it('takes strings and templates that read as text, not code', () => {
        const source = `import x from './Some Module';
            const slide = { title: 'Take home', kind: 'section', slug: 'take-home', content: () => <Heading title="A forecast" className="big heading" lede={\`It covers \${n} weeks.\`} /> };
            if (kind === 'Take home') throw new Error('No slide here');
            const unit = /* i18n */ 'week';
            const other = /* i18n-skip */ 'Not Shown';`;
        expect(ids(source)).toEqual(['Take home', 'A forecast', 'It covers {n} weeks.', 'week']);
        const french = translated(source, { 'Take home': 'À retenir', 'A forecast': 'Une "prévision"', 'It covers {n} weeks.': 'Elle couvre {n} semaines.', week: 'semaine' });
        expect(french).toContain(`title: 'À retenir', kind: 'section'`);
        expect(french).toContain(`kind === 'Take home'`);
        expect(french).toContain(`title={"Une \\"prévision\\""}`);
        expect(french).toContain('lede={`Elle couvre ${n} semaines.`}');
        expect(french).toContain(`/* i18n */ 'semaine'`);
    });

    it('escapes what a translation brings into a string', () => {
        expect(translated(`const a = { label: 'The band' };`, { 'The band': "L'intervalle" })).toBe(`const a = { label: 'L\\'intervalle' };`);
        expect(translated('const a = { label: `Made ${n} weeks before` };', { 'Made {n} weeks before': 'Faite `{n}` semaines avant' })).toBe('const a = { label: `Faite \\`${n}\\` semaines avant` };');
    });

    it('translates the titles a deck takes from another, without listing them twice', () => {
        const source = `const slides = [...takeSlides(session1, ['Take home', 'CRPS'], 1)];`;
        expect(ids(source)).toEqual([]);
        expect(translated(source, { 'Take home': 'À retenir' })).toBe(`const slides = [...takeSlides(session1, ['À retenir', 'CRPS'], 1)];`);
    });

    it('leaves a text as it is when its translation cannot be written', () => {
        const problems: string[] = [];
        const source = 'const a = <p>Read the <strong>median</strong>.</p>;';
        const result = translateSource(source, 'file.tsx', () => 'Lisez {x} <em>médiane</em>', message => problems.push(message));
        expect(result.source).toBe(source);
        expect(problems).toHaveLength(1);
    });

    it('gives nothing for a file marked i18n-skip-file', () => {
        expect(ids(`// i18n-skip-file\nconst a = <p>Edit text</p>;`)).toEqual([]);
    });
});

describe('checkTranslation', () => {
    it('wants the same names, and no tags the English does not have', () => {
        expect(checkTranslation('{n} weeks of <strong>data</strong>', '<strong>Données</strong> de {n} semaines')).toBeUndefined();
        expect(checkTranslation('{n} weeks', 'semaines')).toContain('{n}');
        expect(checkTranslation('{n} weeks', '{m} semaines')).toContain('{m}');
        expect(checkTranslation('weeks', '<em>semaines</em>')).toContain('<em>');
    });
});

describe('po', () => {
    const pot = { headers: { 'Project-Id-Version': 'deck' }, entries: [{ msgid: 'Take home', msgstr: '', refs: ['src/slides.tsx'] }, { msgid: 'A "band"\nin two lines', msgstr: '' }] };

    it('writes and reads back the same catalog', () => {
        const read = parsePo(formatPo(pot));
        expect(read.headers['Project-Id-Version']).toBe('deck');
        expect(read.entries.map(entry => entry.msgid)).toEqual(['Take home', 'A "band"\nin two lines']);
        expect(read.entries[0].refs).toEqual(['src/slides.tsx']);
    });

    it('keeps translations, guesses for changed text and sets aside what is gone', () => {
        const old = { headers: {}, entries: [{ msgid: 'Take home', msgstr: 'À retenir' }, { msgid: 'A forecast is not one number.', msgstr: 'Une prévision n’est pas un seul nombre.' }, { msgid: 'Gone', msgstr: 'Parti' }] };
        const next = { headers: { 'Project-Id-Version': 'deck' }, entries: [{ msgid: 'Take home', msgstr: '' }, { msgid: 'A forecast is not just one number.', msgstr: '' }, { msgid: 'New text', msgstr: '' }] };
        const merged = parsePo(formatPo(mergePo(next, old, 'fr')));
        expect(merged.headers.Language).toBe('fr');
        expect(merged.entries.map(entry => [entry.msgid, translationOf(entry)])).toEqual([['Take home', 'À retenir'], ['A forecast is not just one number.', undefined], ['New text', undefined], ['Gone', undefined]]);
        expect(merged.entries[1]).toMatchObject({ msgstr: 'Une prévision n’est pas un seul nombre.', flags: ['fuzzy'] });
        expect(merged.entries[3]).toMatchObject({ msgstr: 'Parti', obsolete: true });
        expect(progress(merged)).toEqual({ total: 3, translated: 1, fuzzy: 1, untranslated: 1 });
        // A text that comes back finds its translation again.
        expect(translationOf(mergePo({ headers: {}, entries: [{ msgid: 'Gone', msgstr: '' }] }, merged, 'fr').entries[0])).toBe('Parti');
    });
});

describe('markdown', () => {
    const page = '## Part 1\n\n**Models** What a model is,\nand how it is trained.\n\n{{material seminar-models}}\n';
    it('lists headings and paragraphs, not the material lines', () => {
        expect(markdownTexts(page)).toEqual(['Part 1', '**Models** What a model is, and how it is trained.']);
    });
    it('puts the translations in their place', () => {
        expect(translateMarkdown(page, msgid => ({ 'Part 1': 'Partie 1' })[msgid])).toBe('## Partie 1\n\n**Models** What a model is, and how it is trained.\n\n{{material seminar-models}}\n');
    });
});
