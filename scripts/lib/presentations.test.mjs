import { describe, expect, it } from 'vitest';
import { escapeHtml, escapeJson, escapeTs, fill, FIRST_PORT, nextPort, SLUG } from './presentations.mjs';

describe('presentation scripts', () => {
    it('accept lowercase hyphenated slugs only', () => {
        expect(['session-2', 'covariates', 'laos-2026'].every(slug => SLUG.test(slug))).toBe(true);
        expect(['Session-2', 'a--b', '-a', '../x', 'a b'].some(slug => SLUG.test(slug))).toBe(false);
    });

    it('pick the next free port', () => {
        expect(nextPort([])).toBe(FIRST_PORT);
        expect(nextPort([{ port: 5191 }, { port: 5194 }])).toBe(5195);
    });

    it('fill known placeholders and leave others', () => {
        expect(fill('__TITLE__ on __PORT__ and __OTHER__', { TITLE: 'Hi', PORT: '1' })).toBe('Hi on 1 and __OTHER__');
    });

    it('escape values for strings and HTML', () => {
        expect(JSON.parse(`"${escapeJson(`It's "new"`)}"`)).toBe(`It's "new"`);
        expect(escapeTs(`It's "new"`)).toBe(`It\\'s \\"new\\"`);
        expect(escapeHtml('<b> & "x"')).toBe('&lt;b&gt; &amp; &quot;x&quot;');
    });
});
