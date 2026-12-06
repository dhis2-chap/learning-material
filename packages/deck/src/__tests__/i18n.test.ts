import { describe, expect, it } from 'vitest';
import { i18n, languages, N_ } from '../i18n';

describe('i18n', () => {
    it('gives English its plurals from en.pot', () => {
        expect(i18n.t('{{count}} answers', { count: 1, defaultValue: '{{count}} answer', defaultValue_plural: '{{count}} answers' })).toBe('1 answer');
        expect(i18n.t('{{count}} answers', { count: 3, defaultValue: '{{count}} answer', defaultValue_plural: '{{count}} answers' })).toBe('3 answers');
    });

    it('shows values as they are, since React escapes what it renders', () => {
        expect(i18n.t('Delete {{name}}?', { name: 'A/B & C' })).toBe('Delete A/B & C?');
    });

    it('marks text without changing it', () => {
        expect(N_('Take home')).toBe('Take home');
    });

    it('offers English, and only the languages the presentation itself has', () => {
        expect(languages('session-1')[0]).toBe('en');
        expect(languages('no-such-presentation')).toEqual(['en']);
    });
});
