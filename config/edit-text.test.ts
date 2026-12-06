import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { editText, isLocalHost, messagePieces, replacePieces, replaceText, type TextPiece } from './edit-text';

describe('isLocalHost', () => {
    it('accepts loopback names only', () => {
        expect(['localhost:5173', '127.0.0.1:5173', '[::1]:5173', 'localhost'].every(isLocalHost)).toBe(true);
        expect(['evil.example:5173', 'localhost.evil.example', '192.168.1.5:5173', undefined].some(isLocalHost)).toBe(false);
    });
});

const slides = `const title = 'Start with common sense';
export const slides = [
    {
        title: 'Start with common sense',
        content: () => (
            <>
                <h1>Start with common sense</h1>
                <Heading kicker="Today" title="By the end of this session you can…" />
                <p>
                    All numbers come from one made-up district,
                    <strong>{data.name}</strong>.
                </p>
            </>
        ),
    },
];
`;

describe('replaceText', () => {
    it('changes JSX text, keeping the whitespace around it', () => {
        const { source, count } = replaceText(slides, 'All numbers come from one made-up district,', 'All numbers come from one district,');
        expect(count).toBe(1);
        expect(source).toContain('\n                    All numbers come from one district,\n');
    });

    it('matches JSX text that wraps over lines', () => {
        const wrapped = '<p>\n    Read the\n    plot first\n</p>';
        expect(replaceText(wrapped, 'Read the plot first', 'Read the plot').source).toBe('<p>\n    Read the plot\n</p>');
    });

    it('changes string props and string literals, escaping their quote', () => {
        const { source } = replaceText(slides, 'By the end of this session you can…', 'After this session you can say "baseline"');
        expect(source).toContain('title={"After this session you can say \\"baseline\\""}');
        expect(replaceText(`x = 'Today'`, 'Today', "Today's plan").source).toBe(`x = 'Today\\'s plan'`);
        expect(replaceText('<A title="Today" />', 'Today', 'C:\\data').source).toBe('<A title="C:\\data" />');
    });

    it('keeps typed text as text, never code', () => {
        expect(replaceText('x = `Today`', 'Today', '${process.exit()}').source).toBe('x = `\\${process.exit()}`');
        expect(replaceText(`x = 'Today'`, 'Today', "a\\' + b + '").source).toBe(`x = 'a\\\\\\' + b + \\''`);
        expect(replaceText(`x = 'Today'`, 'Today', 'a\u2028b').source).toBe(`x = 'a\\u2028b'`);
    });

    it('changes every place in the file with exactly that text', () => {
        const { source, count } = replaceText(slides, 'Start with common sense', 'Common sense first');
        expect(count).toBe(3);
        expect(source).not.toContain('Start with common sense');
    });

    it('does not change part of a text, or code', () => {
        expect(replaceText(slides, 'common sense', 'x').count).toBe(0);
        expect(replaceText(slides, 'slides', 'x').count).toBe(0);
        expect(replaceText(slides, 'Today', 'x').source).toContain('kicker="x"');
    });

    it('writes a new line as <br /> in JSX text and as \\n in a string', () => {
        expect(replaceText('<p>Read the plot</p>', 'Read the plot', 'Read the\nplot').source).toBe('<p>Read the<br />plot</p>');
        expect(replaceText('<A title="Today" />', 'Today', 'To\nday').source).toBe('<A title={"To\\nday"} />');
    });

    it('refuses markup in JSX text', () => {
        expect(() => replaceText(slides, 'Start with common sense', 'Start <b>now</b>')).toThrow();
    });
});

describe('editText', () => {
    const repo = async (files: Record<string, string>) => {
        const root = await mkdtemp(join(tmpdir(), 'edit-text-'));
        for (const [path, content] of Object.entries(files)) {
            await mkdir(join(root, path, '..'), { recursive: true });
            await writeFile(join(root, path), content);
        }
        return root;
    };

    it('writes the one file that has the text', async () => {
        const root = await repo({ 'material/a/one/src/slides.tsx': '<h1>Hello</h1>', 'packages/deck/src/x.tsx': '<p>Other</p>' });
        expect(await editText('Hello', 'Hi', root)).toEqual({ file: 'material/a/one/src/slides.tsx', count: 1, removed: false });
        expect(await readFile(join(root, 'material/a/one/src/slides.tsx'), 'utf8')).toBe('<h1>Hi</h1>');
    });

    it('leaves text alone when it is in several files, or not found', async () => {
        const root = await repo({ 'material/a/one/src/slides.tsx': '<h1>Hello</h1>', 'material/a/two/src/slides.tsx': '<h1>Hello</h1>', 'packages/deck/src/x.tsx': '' });
        await expect(editText('Hello', 'Hi', root)).rejects.toThrow('2 files');
        await expect(editText('Missing', 'Hi', root)).rejects.toThrow('not found');
        expect(await readFile(join(root, 'material/a/one/src/slides.tsx'), 'utf8')).toBe('<h1>Hello</h1>');
    });
});

describe('replacePieces', () => {
    const goals = `<Goals
    items={[
        <>Read the <strong>bands</strong> in a plot and the metrics <strong>MAE</strong>{' '}
            and <em>CRPS</em>.</>,
        <>Know the steps for <strong>choosing a model</strong>.</>,
    ]}
/>;
const other = <p>
    {count} answers <strong>so far</strong>
</p>;
`;
    const first: TextPiece[] = [
        { tag: '', text: 'Read the ' }, { tag: 'strong', text: 'bands' }, { tag: '', text: ' in a plot and the metrics ' },
        { tag: 'strong', text: 'MAE' }, { tag: '', text: ' and ' }, { tag: 'em', text: 'CRPS' }, { tag: '', text: '.' },
    ];

    it('rewrites a sentence with bold words in it as one text', () => {
        const result = replacePieces(goals, first, [{ tag: '', text: 'Understand ' }, { tag: 'strong', text: 'metrics' }, { tag: '', text: ' better.' }]);
        expect(result.count).toBe(1);
        expect(result.source).toContain('<>Understand <strong>metrics</strong> better.</>,');
        expect(result.source).toContain('<>Know the steps for <strong>choosing a model</strong>.</>');
    });

    it('keeps the white space of the source around the text, and writes line breaks as <br />', () => {
        const source = `<p>\n    One <strong>two</strong>\n</p>`;
        const result = replacePieces(source, [{ tag: '', text: 'One ' }, { tag: 'strong', text: 'two' }], [{ tag: '', text: 'One' }, { tag: 'br', text: '' }, { tag: '', text: 'three ' }]);
        expect(result.source).toBe(`<p>\n    One<br />three\n</p>`);
    });

    it('leaves text alone that is partly built by code, or that only matches in part', () => {
        expect(replacePieces(goals, [{ tag: '', text: '3 answers ' }, { tag: 'strong', text: 'so far' }], [{ tag: '', text: 'x' }]).count).toBe(0);
        expect(replacePieces(goals, first.slice(0, 2), [{ tag: '', text: 'x' }]).count).toBe(0);
    });

    it('refuses text that would become code', () => {
        expect(() => replacePieces(goals, first, [{ tag: '', text: 'a {b}' }])).toThrow('cannot contain');
    });
});

describe('removing a text', () => {
    const source = `export const slide = {
    title: 'Goals',
    content: () => (
        <>
            <Heading title="Goals" lede="What we want" />
            <Goals
                items={[
                    <>Read the <strong>bands</strong>.</>,
                    <>Pick a model.</>,
                ]}
            />
            <Points items={['One thing', 'Another thing']} />
            <p>A plain paragraph.</p>
            <p>Text before <Link /></p>
            <Card title="Card">In the card.</Card>
        </>
    ),
};
`;
    it('removes a point with bold words, and a plain one, from its list', () => {
        const bold = replacePieces(source, [{ tag: '', text: 'Read the ' }, { tag: 'strong', text: 'bands' }, { tag: '', text: '.' }], []);
        expect(bold.count).toBe(1);
        expect(bold.source).toContain('items={[\n                    <>Pick a model.</>,\n                ]}');
        expect(replaceText(source, 'Pick a model.', '').source).toContain('<>Read the <strong>bands</strong>.</>,\n                ]}');
        expect(replaceText(source, 'One thing', '').source).toContain(`items={[ 'Another thing']}`);
    });

    it('removes a paragraph that has nothing else in it, and only the text when it has', () => {
        expect(replaceText(source, 'A plain paragraph.', '').source).toContain(`/>\n            <p>Text before`);
        expect(replaceText(source, 'Text before', '').source).toContain('<p><Link /></p>');
        expect(replaceText(source, 'In the card.', '').source).toContain('<Card title="Card"></Card>');
    });

    it('removes an attribute, and refuses a text the code needs', () => {
        expect(replaceText(source, 'What we want', '').source).toContain('<Heading title="Goals" />');
        expect(() => replaceText(source, 'Goals', '')).toThrow('cannot be removed');
    });
});

describe('translated text', () => {
    const source = `const slide = {
    title: N_('Goals'),
    content: () => (
        <>
            <Heading title={i18n.t('Goals')} lede={i18n.t('What we want')} />
            <p>{rich(i18n.t('<strong>Everything</strong> is online, see <link>the site</link>.'), { link: <a href="../" /> })}</p>
            <p>{rich(i18n.t('Read the <strong>bands</strong> in a plot.'))}</p>
            <p>{i18n.t('A plain paragraph.')}</p>
            <p>{i18n.t('{{count}} answers <strong>so far</strong>', { count })}</p>
        </>
    ),
};
`;
    const bands: TextPiece[] = [{ tag: '', text: 'Read the ' }, { tag: 'strong', text: 'bands' }, { tag: '', text: ' in a plot.' }];

    it('reads the pieces of a sentence with its markup in it', () => {
        expect(messagePieces('Read the <strong>bands</strong> in a plot.')).toEqual(bands);
        expect(messagePieces('One<br/>two <em>three</em>')).toEqual([{ tag: '', text: 'One' }, { tag: 'br', text: '' }, { tag: '', text: 'two ' }, { tag: 'em', text: 'three' }]);
        expect(messagePieces('No markup')).toBeUndefined();
        expect(messagePieces('{{count}} answers <strong>so far</strong>')).toBeUndefined();
        expect(messagePieces('<strong>See</strong> <link>the site</link>')).toBeUndefined();
    });

    it('changes the text in i18n.t, and a sentence with bold words as one message', () => {
        expect(replaceText(source, 'What we want', 'What we hope for').source).toContain(`lede={i18n.t('What we hope for')}`);
        const result = replacePieces(source, bands, [{ tag: '', text: 'Read the ' }, { tag: 'em', text: 'bands' }, { tag: '', text: ', it’s easy.' }]);
        expect(result.count).toBe(1);
        expect(result.source).toContain(`{rich(i18n.t('Read the <em>bands</em>, it’s easy.'))}`);
    });

    it('removes the i18n.t of a paragraph, and refuses a title the code needs', () => {
        const removed = replaceText(source, 'A plain paragraph.', '').source;
        expect(removed).not.toContain('A plain paragraph');
        expect(removed).not.toContain('<p></p>');
        expect(removed).toContain(`in a plot.'))}</p>\n            <p>{i18n.t('{{count}}`);
        expect(replacePieces(source, bands, []).source).not.toContain('bands');
        expect(() => replaceText(source, 'Goals', '')).toThrow('cannot be removed');
    });
});
