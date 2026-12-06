import { describe, expect, it } from 'vitest';
import { catalogToBundle } from '../../config/translations.ts';
import { gettextToI18next } from 'i18next-conv';
import { catalogProblems, entriesOf, extract, potBody, potCreated, potOf, translationProblems, newTranslations, unmarkedText, withoutTranslatorNames } from './i18n.mjs';

const source = `
const PARTS = [N_('What is a model?'), N_('Metrics')];
const slide = {
    title: N_('Take home'),
    content: () => (
        <>
            <Heading title={i18n.t('Take home')} lede={i18n.t('The model\\'s code, with “quotes”.')} />
            <p>{rich(i18n.t('Read the <strong>bands</strong> in a plot.'))}</p>
            <p>{i18n.t('{{count}} points ahead', { count, defaultValue: '{{count}} point ahead', defaultValue_plural: '{{count}} points ahead' })}</p>
            <p>{i18n.t(
                'A long sentence on its own line.',
            )}</p>
        </>
    ),
};
`;

describe('extract', () => {
    it('finds i18n.t and N_ text in order, with plurals as i18next has them', () => {
        expect(Object.entries(extract(source))).toEqual([
            ['What is a model?', 'What is a model?'],
            ['Metrics', 'Metrics'],
            ['Take home', 'Take home'],
            ['The model\'s code, with “quotes”.', 'The model\'s code, with “quotes”.'],
            ['Read the <strong>bands</strong> in a plot.', 'Read the <strong>bands</strong> in a plot.'],
            ['{{count}} points ahead', '{{count}} point ahead'],
            ['{{count}} points ahead_plural', '{{count}} points ahead'],
            ['A long sentence on its own line.', 'A long sentence on its own line.'],
        ]);
    });

    it('keeps text with colons and dots whole', () => {
        expect(Object.keys(extract("i18n.t('Step 1: pick a model. Then: run it.')"))).toEqual(['Step 1: pick a model. Then: run it.']);
    });
});

describe('en.pot', () => {
    const files = [
        { path: 'packages/deck/src/Deck.tsx', source: "i18n.t('Take home'); i18n.t('Pen')" },
        { path: 'material/a/session-1/src/slides.tsx', source },
    ];

    it('has each text once, where it first appears, with every file it is in', () => {
        const entries = entriesOf(files);
        expect(entries.map(entry => entry.msgid).slice(0, 4)).toEqual(['Take home', 'Pen', 'What is a model?', 'Metrics']);
        expect(entries[0].files).toEqual(['packages/deck/src/Deck.tsx', 'material/a/session-1/src/slides.tsx']);
        const pot = potOf(entries, '2026-12-06');
        expect(pot).toContain('#: packages/deck/src/Deck.tsx\n#: material/a/session-1/src/slides.tsx\nmsgid "Take home"\nmsgstr "Take home"');
        expect(pot).toContain('msgid "{{count}} points ahead"\nmsgid_plural "{{count}} points ahead"\nmsgstr[0] "{{count}} point ahead"\nmsgstr[1] "{{count}} points ahead"');
        expect(pot).toContain('"Content-Type: text/plain; charset=utf-8\\n"');
        expect(potCreated(pot)).toBe('2026-12-06');
        expect(potBody(potOf(entries, '2027-01-01'))).toBe(potBody(pot));
    });

    it('keeps text with underscores whole, not as a context', async () => {
        const pot = potOf(entriesOf([{ path: 'a.tsx', source: "i18n.t('Months back (n_lags) for configurable_baseline_model')" }]));
        expect(pot).toContain('msgid "Months back (n_lags) for configurable_baseline_model"');
        expect(pot).not.toContain('msgctxt');
        const po = pot.replace('msgstr "Months back (n_lags) for configurable_baseline_model"', 'msgstr "Mois (n_lags) pour configurable_baseline_model"');
        expect(await catalogToBundle('/x/i18n/fr.po', po)).toEqual({ 'Months back (n_lags) for configurable_baseline_model': 'Mois (n_lags) pour configurable_baseline_model' });
    });

    it('gives English only its plurals, and a translation only what is translated', async () => {
        const pot = potOf(entriesOf(files));
        expect(await catalogToBundle('/x/i18n/en.pot', pot)).toEqual({
            '{{count}} points ahead': '{{count}} point ahead',
            '{{count}} points ahead_plural': '{{count}} points ahead',
        });
        const po = pot
            .replace('msgid "Metrics"\nmsgstr "Metrics"', 'msgid "Metrics"\nmsgstr "Métriques"')
            .replace('msgid "Pen"\nmsgstr "Pen"', 'msgid "Pen"\nmsgstr ""');
        const bundle = await catalogToBundle('/x/i18n/fr.po', po);
        expect(bundle.Metrics).toBe('Métriques');
        expect(bundle).not.toHaveProperty('Pen');
        expect(Object.keys(JSON.parse(await gettextToI18next('en', pot)))).toContain('Take home');
    });
});

describe('unmarkedText', () => {
    it('reports JSX text and text props, not marked text, code or deliberate strings', () => {
        const found = unmarkedText('a.tsx', `<>
    <p>Plain text</p>
    <Heading title="A title" className="not-text" />
    <p>{i18n.t('Marked')}</p>
    <p>{'DHIS2'} · 42 %</p>
    <Card title={i18n.t('Marked title')} />
</>`);
        expect(found).toEqual(['a.tsx:2: Plain text', 'a.tsx:3: title="A title"']);
    });
});

describe('translationProblems', () => {
    it('lets values and tags move with the word order', () => {
        expect(translationProblems('Read the <strong>bands</strong> for {{name}}.', 'Pour {{name}}, lisez les <strong>bandes</strong>.')).toEqual([]);
        expect(translationProblems('See <link>the guide</link> and <median/>.', 'Voir <median/> et <link>le guide</link>.')).toEqual([]);
    });

    it('finds values and tags lost, translated or crossed', () => {
        expect(translationProblems('{{count}} weeks', '{{nombre}} semaines')).toEqual(['values {{nombre}}, not {{count}}']);
        expect(translationProblems('Read the <strong>bands</strong>.', 'Lisez les bandes.')).toEqual(['tags none, not </strong> <strong>']);
        expect(translationProblems('Read the <strong>bands</strong>.', 'Lisez les </strong>bandes<strong>.')).toEqual(['tags closed in the wrong order']);
    });
});

describe('catalogProblems', () => {
    const pot = potOf(entriesOf([{ path: 'a.tsx', source }]));
    const po = entries => `msgid ""\nmsgstr ""\n"Content-Type: text/plain; charset=utf-8\\n"\n"Plural-Forms: nplurals=3; plural=(n == 0 || n == 1) ? 0 : n != 0 && n % 1000000 == 0 ? 1 : 2;\\n"\n\n${entries}`;

    it('checks every form of a plural against the English form it stands for, and skips what is untranslated', () => {
        const catalog = po([
            'msgid "Take home"\nmsgstr ""\n',
            'msgid "{{count}} points ahead"\nmsgid_plural "{{count}} points ahead"\nmsgstr[0] "{{count}} point devant"\nmsgstr[1] "{{count}} points devant"\nmsgstr[2] "points devant"\n',
            'msgid "Read the <strong>bands</strong> in a plot."\nmsgstr "Lisez les <strong>bandes</strong>."\n',
        ].join('\n'));
        expect(catalogProblems(pot, catalog)).toEqual(['"{{count}} points ahead" [2]: values none, not {{count}}']);
    });
});

describe('withoutTranslatorNames', () => {
    it('drops the translators and the last translator, and keeps the rest', () => {
        const po = '# Translators:\n# A Person <a@example.org>, 2026\n# \nmsgid ""\nmsgstr ""\n"Project-Id-Version: learning-material\\n"\n"Last-Translator: A Person, 2026\\n"\n"Language: fr\\n"\n\nmsgid "Pen"\nmsgstr "Stylo"\n';
        const clean = withoutTranslatorNames(po);
        expect(clean).not.toMatch(/Person|example/);
        expect(clean.startsWith('msgid ""')).toBe(true);
        expect(clean).toContain('"Language: fr\\n"');
        expect(clean).toContain('msgstr "Stylo"');
    });
});

describe('newTranslations', () => {
    const pot = { 'Pen': { msgid: 'Pen', msgstr: [''] }, 'Hello {{name}}': { msgid: 'Hello {{name}}', msgstr: [''] }, 'Export': { msgid: 'Export', msgstr: [''] } };
    it('takes only what Transifex has not translated, for texts still in en.pot', () => {
        const local = {
            Pen: { msgid: 'Pen', msgstr: ['Crayon'] }, // Transifex has its own: it stays
            'Hello {{name}}': { msgid: 'Hello {{name}}', msgstr: ['Bonjour {{name}}'] }, // new
            Export: { msgid: 'Export', msgstr: [''] }, // not translated here either
            Gone: { msgid: 'Gone', msgstr: ['Parti'] }, // no longer in en.pot
        };
        const remote = { Pen: { msgid: 'Pen', msgstr: ['Stylo'] }, 'Hello {{name}}': { msgid: 'Hello {{name}}', msgstr: [''] } };
        const { added, problems } = newTranslations(pot, local, remote);
        expect(added.map(entry => entry.msgid)).toEqual(['Hello {{name}}']);
        expect(problems).toEqual([]);
    });
    it('names a new translation that would break a slide', () => {
        const { problems } = newTranslations(pot, { 'Hello {{name}}': { msgid: 'Hello {{name}}', msgstr: ['Bonjour {{nom}}'] } }, {});
        expect(problems).toHaveLength(1);
    });
});
