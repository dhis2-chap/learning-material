import { describe, expect, it } from 'vitest';
import { checkTerms, nameKey } from './terminology.mjs';

const term = (id, extra = {}) => ({ id, term: id, group: 'Models', status: 'current', definition: 'What it is.', ...extra });

describe('checkTerms', () => {
    it('accepts a valid file', () => {
        expect(checkTerms([term('model', { see_also: ['backtest'] }), term('backtest', { aliases: ['backtesting'], avoid: ['benchmark'], note: 'A note.' })])).toEqual([]);
    });

    it('rejects a file that is not a list of terms', () => {
        expect(checkTerms(null)).toHaveLength(1);
        expect(checkTerms([])).toHaveLength(1);
        expect(checkTerms(['model'])).toEqual(['term #1: is not a mapping']);
    });

    it('names missing and unknown fields, bad ids, groups and statuses', () => {
        const errors = checkTerms([{ id: 'Bad Id', term: 'x', group: 'Other', status: 'done', extra: 1 }]);
        expect(errors.join('\n')).toMatch(/missing `definition`/);
        expect(errors.join('\n')).toMatch(/unknown field `extra`/);
        expect(errors.join('\n')).toMatch(/kebab-case/);
        expect(errors.join('\n')).toMatch(/`group` must be one of/);
        expect(errors.join('\n')).toMatch(/`status` must be one of/);
    });

    it('rejects a duplicate id and a name that leads to two terms', () => {
        expect(checkTerms([term('model'), term('model', { term: 'other' })]).join('\n')).toMatch(/duplicate id/);
        expect(checkTerms([term('chap-core'), term('core', { aliases: ['chap_core'] })]).join('\n')).toMatch(/already a name of `chap-core`/);
    });

    it('lets a term list another spelling of its own name', () => {
        expect(checkTerms([term('chap', { term: 'Chap', avoid: ['CHAP'] })])).toEqual([]);
    });

    it('rejects a see_also that names no term, or the term itself', () => {
        expect(checkTerms([term('model', { see_also: ['nothing'] })]).join('\n')).toMatch(/not a term id/);
        expect(checkTerms([term('model', { see_also: ['model'] })]).join('\n')).toMatch(/the term itself/);
    });
});

describe('nameKey', () => {
    it('reads hyphens, underscores and case as the same name', () => {
        expect(nameKey('chap-core')).toBe(nameKey('Chap_Core'));
        expect(nameKey('  Modeling   App ')).toBe('modeling app');
    });
});
