import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { editText, isLocalHost, replaceText } from './edit-text';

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
        const root = await repo({ 'presentations/a/one/src/slides.tsx': '<h1>Hello</h1>', 'packages/deck/src/x.tsx': '<p>Other</p>' });
        expect(await editText('Hello', 'Hi', root)).toEqual({ file: 'presentations/a/one/src/slides.tsx', count: 1 });
        expect(await readFile(join(root, 'presentations/a/one/src/slides.tsx'), 'utf8')).toBe('<h1>Hi</h1>');
    });

    it('leaves text alone when it is in several files, or not found', async () => {
        const root = await repo({ 'presentations/a/one/src/slides.tsx': '<h1>Hello</h1>', 'presentations/a/two/src/slides.tsx': '<h1>Hello</h1>', 'packages/deck/src/x.tsx': '' });
        await expect(editText('Hello', 'Hi', root)).rejects.toThrow('2 files');
        await expect(editText('Missing', 'Hi', root)).rejects.toThrow('not found');
        expect(await readFile(join(root, 'presentations/a/one/src/slides.tsx'), 'utf8')).toBe('<h1>Hello</h1>');
    });
});
