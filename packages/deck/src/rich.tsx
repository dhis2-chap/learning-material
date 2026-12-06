import { cloneElement, Fragment, type ReactElement, type ReactNode } from 'react';

const BUILT_IN: Record<string, ReactElement> = {
    strong: <strong />,
    em: <em />,
    b: <b />,
    i: <i />,
    code: <code />,
    br: <br />,
};

const TAG = /<(\/?)([a-zA-Z][\w-]*)\s*(\/?)>/g;

/**
 * A translated sentence with markup in it, so translators get the whole sentence and can move the bold part:
 * `rich(i18n.t('<strong>Everything is online</strong>: see <link>the site</link>.'), { link: <a href={SITE} /> })`.
 * `<strong>`, `<em>`, `<b>`, `<i>`, `<code>` and `<br/>` need nothing more; other tags name an element in `elements`,
 * which gets the text between the tags as its children, or is put in as it is when written `<name/>`. Anything else
 * that looks like a tag stays text, so a value with `<` in it (`{{name}}`) shows as written.
 */
export const rich = (message: string, elements: Record<string, ReactElement> = {}): ReactNode => {
    const known = { ...BUILT_IN, ...elements };
    const root: ReactNode[] = [];
    const stack: { name: string; children: ReactNode[] }[] = [];
    const add = (node: ReactNode) => (stack.at(-1)?.children ?? root).push(node);
    let at = 0;
    for (const match of message.matchAll(TAG)) {
        const [whole, closing, name, selfClosing] = match;
        const element = known[name];
        if (!element || (closing && stack.at(-1)?.name !== name)) continue;
        if (match.index > at) add(message.slice(at, match.index));
        at = match.index + whole.length;
        if (closing) {
            const { children } = stack.pop()!;
            add(cloneElement(element, { key: (stack.at(-1)?.children ?? root).length }, ...children));
        } else if (selfClosing || name === 'br') {
            add(cloneElement(element, { key: (stack.at(-1)?.children ?? root).length }));
        } else {
            stack.push({ name, children: [] });
        }
    }
    if (at < message.length) add(message.slice(at));
    // A tag left open: its text shows without it.
    while (stack.length) add(<Fragment key={root.length}>{stack.pop()!.children}</Fragment>);
    return <>{root}</>;
};
