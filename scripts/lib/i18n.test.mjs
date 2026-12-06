import { describe, expect, it } from 'vitest';
import { catalogToBundle } from '../../config/translations.ts';
import { extract, potOf, potStrings, resourceOf, sameStrings, txConfig, unmarkedText } from './i18n.mjs';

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
    it('finds i18n.t and N_ text, with plurals as i18next has them', () => {
        expect(extract([source])).toEqual({
            'What is a model?': 'What is a model?',
            Metrics: 'Metrics',
            'Take home': 'Take home',
            'The model\'s code, with “quotes”.': 'The model\'s code, with “quotes”.',
            'Read the <strong>bands</strong> in a plot.': 'Read the <strong>bands</strong> in a plot.',
            '{{count}} points ahead': '{{count}} point ahead',
            '{{count}} points ahead_plural': '{{count}} points ahead',
            'A long sentence on its own line.': 'A long sentence on its own line.',
        });
    });

    it('keeps text with underscores whole in en.pot, not as a context', async () => {
        const strings = extract(["i18n.t('Months back (n_lags) for configurable_baseline_model')"]);
        const pot = await potOf(strings);
        expect(pot).toContain('msgid "Months back (n_lags) for configurable_baseline_model"');
        expect(pot).not.toContain('msgctxt');
        expect(await potStrings(pot)).toEqual(strings);
        const po = pot.replace('msgstr "Months back (n_lags) for configurable_baseline_model"', 'msgstr "Mois (n_lags) pour configurable_baseline_model"');
        expect(await catalogToBundle('/x/i18n/fr.po', po)).toEqual({ 'Months back (n_lags) for configurable_baseline_model': 'Mois (n_lags) pour configurable_baseline_model' });
    });

    it('keeps text with colons and dots whole', () => {
        expect(Object.keys(extract(["i18n.t('Step 1: pick a model. Then: run it.')"]))).toEqual(['Step 1: pick a model. Then: run it.']);
    });
});

describe('en.pot', () => {
    it('reads back the text it was written from', async () => {
        const strings = extract([source]);
        const pot = await potOf(strings);
        expect(pot).toContain('msgid "{{count}} points ahead"\nmsgid_plural "{{count}} points ahead"');
        expect(sameStrings(await potStrings(pot), strings)).toBe(true);
        expect(sameStrings(await potStrings(pot), { ...strings, Metrics: 'Changed' })).toBe(false);
    });

    it('gives English only its plurals, and a translation only what is translated', async () => {
        const pot = await potOf(extract([source]));
        expect(await catalogToBundle('/x/i18n/en.pot', pot)).toEqual({
            '{{count}} points ahead': '{{count}} point ahead',
            '{{count}} points ahead_plural': '{{count}} points ahead',
        });
        const po = pot
            .replace('msgid "Metrics"\nmsgstr "Metrics"', 'msgid "Metrics"\nmsgstr "Métriques"')
            .replace('msgid "Take home"\nmsgstr "Take home"', 'msgid "Take home"\nmsgstr ""');
        const bundle = await catalogToBundle('/x/i18n/fr.po', po);
        expect(bundle.Metrics).toBe('Métriques');
        expect(bundle).not.toHaveProperty('Take home');
    });
});

describe('.tx/config', () => {
    it('has one resource per unit in the modeling app project', () => {
        const units = [{ name: 'deck', dir: 'packages/deck' }, { name: 'session-1', dir: 'material/presentations/session-1' }];
        expect(resourceOf(units[1])).toBe('learning-material-session-1-en-pot');
        const config = txConfig(units);
        expect(config).toContain('[o:hisp-uio:p:modeling-app:r:learning-material-deck-en-pot]\nfile_filter  = packages/deck/i18n/<lang>.po\nsource_file  = packages/deck/i18n/en.pot');
        expect(config).toContain('lang_map = fa_AF: prs, uz@Cyrl: uz_UZ_Cyrl, uz@Latn: uz_UZ_Latn');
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
