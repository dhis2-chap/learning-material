import { describe, expect, it } from 'vitest';
import { catalogToBundle } from '../../config/translations.ts';
import { gettextToI18next } from 'i18next-conv';
import { entriesOf, extract, potBody, potCreated, potOf, unmarkedText } from './i18n.mjs';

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
