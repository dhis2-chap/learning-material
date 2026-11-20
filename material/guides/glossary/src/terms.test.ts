import { describe, expect, it } from 'vitest';
import terminology from './data/terminology.json';
import { GLOSSARY, GLOSSARY_IDS, pickTerms, termId } from './terms';

describe('the glossary terms', () => {
    it('are all in the synced terminology, in the order of GLOSSARY_IDS', () => {
        expect(GLOSSARY.map(item => termId(item.term))).toEqual(GLOSSARY_IDS);
    });

    it('take their wording from the terminology, unchanged', () => {
        const backtest = terminology.terms.find(item => item.id === 'backtest');
        expect(GLOSSARY.find(item => item.term === 'Backtest')).toEqual({ group: 'Evaluation', term: 'Backtest', definition: backtest?.definition, note: backtest?.note });
    });

    it('fail on an id the terminology does not have', () => {
        expect(() => pickTerms(['no-such-term'], terminology.terms)).toThrow(/no-such-term/);
    });

    it('fail on a term from a group the page does not show', () => {
        expect(() => pickTerms(['chap-core'], terminology.terms)).toThrow(/Products/);
    });
});
