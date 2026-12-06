import { useEffect, useState } from 'react';
import { i18n } from './i18n';
import './edit-text.css';

/** The text in the clicked element nearest the pointer, and the caret offset in it. */
const textAt = (event: MouseEvent) => {
    const position = document.caretPositionFromPoint?.(event.clientX, event.clientY);
    const range = position ? undefined : document.caretRangeFromPoint?.(event.clientX, event.clientY);
    const node = position?.offsetNode ?? range?.startContainer;
    // Off any text the browser still gives the nearest one, so it must belong to the clicked element: a click on the
    // space around the slide or in a card's padding edits nothing.
    if (!(node instanceof Text) || !node.data.trim() || node.parentElement !== event.target) return undefined;
    return { node, offset: position?.offset ?? range?.startOffset ?? 0 };
};

/** One piece of a text with bold or italic words in it, as config/edit-text.ts takes it. */
interface TextPiece {
    tag: '' | 'strong' | 'em' | 'br';
    text: string;
}

const INLINE: Record<string, TextPiece['tag']> = { STRONG: 'strong', B: 'strong', EM: 'em', I: 'em' };
/** A bold or italic word: nothing but text inside. */
const isFormat = (node: Node) => node instanceof HTMLElement && node.tagName in INLINE && node.childNodes.length > 0 && [...node.childNodes].every(child => child instanceof Text);
const isPiece = (node: Node | null): node is Node => node instanceof Text || node instanceof HTMLBRElement || (node !== null && isFormat(node));

/**
 * The whole text a clicked text is part of: it and the texts, bold and italic words and line breaks next to it.
 * Undefined when the text stands alone, so it is edited as plain text.
 */
const piecesAround = (node: Text) => {
    const top = node.parentElement && node.parentElement.tagName in INLINE ? node.parentElement : node;
    if (!isPiece(top)) return undefined;
    const run: Node[] = [top];
    while (isPiece(run[0].previousSibling)) run.unshift(run[0].previousSibling);
    while (isPiece(run[run.length - 1].nextSibling)) run.push(run[run.length - 1].nextSibling!);
    // Only text next to text is a text with a number from code in it ("3 answers"): those are edited one at a time.
    return run.some(item => item instanceof Element) ? { run, top } : undefined;
};

/** What the nodes show, as pieces: text next to text is one piece, and runs of spaces are one space. */
const piecesOf = (nodes: Iterable<Node>) => {
    const pieces: TextPiece[] = [];
    const walk = (node: Node, tag: TextPiece['tag']) => {
        if (node instanceof Text) {
            const last = pieces[pieces.length - 1];
            if (last && last.tag === tag && tag !== 'br') last.text += node.data;
            else pieces.push({ tag, text: node.data });
        } else if (node instanceof HTMLBRElement) {
            pieces.push({ tag: 'br', text: '' });
        } else if (node instanceof Element) {
            // Bold inside italic is written as the inner one; anything else the browser adds counts as its text.
            node.childNodes.forEach(child => walk(child, INLINE[node.tagName] ?? tag));
        }
    };
    for (const node of nodes) walk(node, '');
    const tidy = pieces.map(piece => ({ ...piece, text: piece.text.replace(/\s+/g, ' ') })).filter(piece => piece.tag === 'br' || piece.text);
    // A browser ends an editable text with a line break of its own.
    while (tidy[tidy.length - 1]?.tag === 'br') tidy.pop();
    return tidy;
};

/**
 * Development only (`pnpm dev`): "Edit text" lets you click a text on the slide and change it in place. Enter or a
 * click anywhere else saves it to the source file, Shift+Enter adds a line break, Esc cancels. Emptying a text removes it. A sentence with bold
 * or italic words in it is edited as one text (Ctrl+B and Ctrl+I work in it); Alt+click edits only the part clicked. The dev server does the writing (config/edit-text.ts);
 * built sites do not include this.
 */
export const EditText = () => {
    // Kept for the tab, so edit mode survives a reload.
    const [on, setOn] = useState(() => sessionStorage.getItem('edit-text') === 'on');
    const [status, setStatus] = useState<{ text: string; saved: boolean }>();

    useEffect(() => {
        sessionStorage.setItem('edit-text', on ? 'on' : 'off');
        if (!on) return;
        // The text is put in an editable span while it is edited, so only that text can change. The span is removed
        // again before React sees the page. `node` is a text edited alone; `originals` are the nodes of a sentence with
        // bold words in it, kept aside untouched while copies of them are edited.
        let editing: { span: HTMLSpanElement; node?: Text; oldText: string; originals?: Node[] } | undefined;

        const post = (body: object, failed: (text: string) => void) => {
            fetch('/__edit-text', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            })
                .then(async response => {
                    const result = await response.json();
                    if (!response.ok) return failed(result.error ?? i18n.t('Could not save.'));
                    const where = { file: result.file, places: result.count };
                    const text = result.count > 1
                        ? result.removed ? i18n.t('Removed from {{file}} ({{places}} places)', where) : i18n.t('Saved in {{file}} ({{places}} places)', where)
                        : result.removed ? i18n.t('Removed from {{file}}', where) : i18n.t('Saved in {{file}}', where);
                    setStatus({ text, saved: true });
                })
                .catch(() => failed(i18n.t('Could not save: is pnpm dev running?')));
        };

        const stop = (save: boolean) => {
            if (!editing) return;
            const { node, span, oldText, originals } = editing;
            editing = undefined;
            if (originals) {
                const newPieces = piecesOf(span.childNodes);
                const oldPieces = piecesOf(originals);
                // The page shows the old text again until the saved source is drawn.
                span.replaceWith(...originals);
                if (!save || JSON.stringify(newPieces) === JSON.stringify(oldPieces)) return;
                // An emptied text is removed from the source.
                return post({ oldPieces, newPieces: newPieces.some(piece => piece.text.trim()) ? newPieces : [] }, text => setStatus({ text, saved: false }));
            }
            if (!node) return;
            // innerText keeps the line breaks added with Shift+Enter; other runs of spaces become one.
            const newText = span.innerText.split('\n').map(line => line.replace(/\s+/g, ' ').trim()).join('\n').trim();
            span.replaceWith(node);
            node.data = oldText;
            if (!save || newText === oldText.trim()) return;
            // Keep the spaces around the text, such as between it and a bold word. An emptied text is removed from the
            // source; the page shows it until then, so a refusal leaves it as it was.
            if (newText) node.data = oldText.replace(oldText.trim(), () => newText);
            post({ oldText, newText }, text => {
                node.data = oldText;
                setStatus({ text, saved: false });
            });
        };

        const start = (node: Text, offset: number, alone: boolean) => {
            // Keep what was just selected in this text (by dragging over it), else put the caret where it was clicked.
            const selection = document.getSelection();
            const [anchor, focus] = selection?.anchorNode === node && selection.focusNode === node ? [selection.anchorOffset, selection.focusOffset] : [offset, offset];
            const span = document.createElement('span');
            span.className = 'editing-text-field';
            const around = alone ? undefined : piecesAround(node);
            let caretIn: Node = node;
            if (around) {
                // The whole sentence: copies are edited, with their bold and italic words, and the page's own nodes wait.
                const { run, top } = around;
                span.contentEditable = 'true';
                run[0].parentNode?.insertBefore(span, run[0]);
                for (const item of run) {
                    const copy = item.cloneNode(true);
                    span.append(copy);
                    if (item === top) caretIn = top === node ? copy : copy.childNodes[[...top.childNodes].indexOf(node)];
                    item.parentNode?.removeChild(item);
                }
                editing = { span, oldText: '', originals: run };
            } else {
                span.contentEditable = 'plaintext-only';
                node.replaceWith(span);
                span.append(node);
                editing = { node, span, oldText: node.data };
            }
            setStatus(undefined);
            span.focus();
            selection?.setBaseAndExtent(caretIn, anchor, caretIn, focus);
        };

        const onClick = (event: MouseEvent) => {
            if (!(event.target instanceof Element)) return;
            const inField = editing?.span.contains(event.target);
            // A click outside the slide (top bar, footer) saves the text, then does what it does.
            if (!event.target.closest('.stage')) return stop(true);
            // On the slide, clicks only edit: links, buttons and quiz answers do not react.
            event.preventDefault();
            event.stopPropagation();
            // A click in the text being edited moves the caret; space on a button around it also makes a click.
            if (inField || (editing && event.detail === 0)) return;
            stop(true);
            const text = textAt(event);
            if (text) start(text.node, text.offset, event.altKey);
        };

        // While editing, keys only edit the text: the deck (arrows, F, N) and buttons around the text do not see them.
        const onKey = (event: KeyboardEvent) => {
            if (!editing) return;
            event.stopPropagation();
            if (event.type === 'keyup') {
                if (event.key === ' ') event.preventDefault(); // space is pressed on keyup in some browsers
            } else if ((event.key === 'Enter' && !event.shiftKey) || event.key === 'Escape') {
                // Shift+Enter is left to the browser: it adds a line break.
                event.preventDefault();
                stop(event.key === 'Enter');
            } else if (event.key === ' ') {
                // Inside a button, space presses the button instead of typing.
                event.preventDefault();
                document.execCommand('insertText', false, ' ');
            }
        };

        // Pasted text comes in as plain text, without the look it had where it was copied.
        const onPaste = (event: ClipboardEvent) => {
            if (!editing) return;
            event.preventDefault();
            document.execCommand('insertText', false, (event.clipboardData?.getData('text/plain') ?? '').replace(/\s+/g, ' '));
        };

        // Leaving the page or the window also saves.
        const onBlur = (event: FocusEvent) => {
            if (editing && event.target === editing.span) stop(true);
        };

        document.body.classList.add('editing-text');
        document.addEventListener('click', onClick, true);
        document.addEventListener('keydown', onKey, true);
        document.addEventListener('keyup', onKey, true);
        document.addEventListener('focusout', onBlur, true);
        document.addEventListener('paste', onPaste, true);
        return () => {
            stop(false);
            document.body.classList.remove('editing-text');
            document.removeEventListener('click', onClick, true);
            document.removeEventListener('keydown', onKey, true);
            document.removeEventListener('keyup', onKey, true);
            document.removeEventListener('focusout', onBlur, true);
            document.removeEventListener('paste', onPaste, true);
        };
    }, [on]);

    useEffect(() => {
        if (!status) return;
        const timer = setTimeout(() => setStatus(undefined), status.saved ? 3000 : 6000);
        return () => clearTimeout(timer);
    }, [status]);

    return (
        <>
            <button
                type="button"
                className="icon-button"
                aria-pressed={on}
                onClick={() => setOn(value => !value)}
                title={i18n.t('Click a text on the slide to change it. Enter or a click elsewhere saves, Shift+Enter adds a line, Esc cancels. Deleting all of a text removes it. Alt+click changes only one part of a sentence with bold words.')}
            >
                {on ? i18n.t('Done editing') : i18n.t('Edit text')}
            </button>
            {status && (
                <p className={`edit-text-status${status.saved ? ' edit-text-saved' : ''}`} role={status.saved ? 'status' : 'alert'}>
                    {status.text}
                </p>
            )}
        </>
    );
};
