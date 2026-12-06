import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { rich } from '../rich';

const html = (message: string, elements?: Parameters<typeof rich>[1]) => renderToStaticMarkup(<>{rich(message, elements)}</>);

describe('rich', () => {
    it('keeps plain text as it is', () => {
        expect(html('Plain text, with & and "quotes".')).toBe('Plain text, with &amp; and &quot;quotes&quot;.');
    });

    it('turns the built-in tags into elements', () => {
        expect(html('<strong>Bold</strong> and <em>italic</em>,<br/>then <code>code</code>.'))
            .toBe('<strong>Bold</strong> and <em>italic</em>,<br/>then <code>code</code>.');
    });

    it('nests tags', () => {
        expect(html('<strong>a <em>b</em> c</strong>')).toBe('<strong>a <em>b</em> c</strong>');
    });

    it('fills named elements with the text between their tags', () => {
        expect(html('See <link>the site</link>.', { link: <a href="../" /> })).toBe('See <a href="../">the site</a>.');
    });

    it('puts a self-closing named element in as it is', () => {
        expect(html('Score <value/> today', { value: <strong>12</strong> })).toBe('Score <strong>12</strong> today');
    });

    it('leaves unknown tags and stray closing tags as text', () => {
        expect(html('a <b c and x </strong> y <unknown>z</unknown>')).toBe('a &lt;b c and x &lt;/strong&gt; y &lt;unknown&gt;z&lt;/unknown&gt;');
    });

    it('shows the text of a tag left open', () => {
        expect(html('a <strong>b')).toBe('a b');
    });
});
