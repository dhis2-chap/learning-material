import { useEffect, useState } from 'react';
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

/**
 * Development only (`pnpm dev`): "Edit text" lets you click a text on the slide and change it in place. Enter or a
 * click anywhere else saves it to the source file, Shift+Enter adds a line break, Esc cancels. The dev server does the writing (config/edit-text.ts);
 * built sites do not include this.
 */
export const EditText = () => {
    // Kept for the tab, so edit mode survives a reload.
    const [on, setOn] = useState(() => sessionStorage.getItem('edit-text') === 'on');
    const [status, setStatus] = useState<{ text: string; saved: boolean }>();

    useEffect(() => {
        sessionStorage.setItem('edit-text', on ? 'on' : 'off');
        if (!on) return;
        // The text node is wrapped in an editable span while it is edited, so only that text can change. The span is
        // removed again before React sees the page.
        let editing: { node: Text; span: HTMLSpanElement; oldText: string } | undefined;

        const stop = (save: boolean) => {
            if (!editing) return;
            const { node, span, oldText } = editing;
            editing = undefined;
            // innerText keeps the line breaks added with Shift+Enter; other runs of spaces become one.
            const newText = span.innerText.split('\n').map(line => line.replace(/\s+/g, ' ').trim()).join('\n').trim();
            span.replaceWith(node);
            node.data = oldText;
            if (!save || newText === oldText.trim()) return;
            if (!newText) return setStatus({ text: 'A text cannot be emptied here. To remove it, change the code.', saved: false });
            // Keep the spaces around the text, such as between it and a bold word.
            node.data = oldText.replace(oldText.trim(), () => newText);
            const failed = (text: string) => {
                node.data = oldText;
                setStatus({ text, saved: false });
            };
            fetch('/__edit-text', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ oldText, newText }),
            })
                .then(async response => {
                    const result = await response.json();
                    if (!response.ok) return failed(result.error ?? 'Could not save.');
                    setStatus({ text: `Saved in ${result.file}${result.count > 1 ? ` (${result.count} places)` : ''}`, saved: true });
                })
                .catch(() => failed('Could not save: is pnpm dev running?'));
        };

        const start = (node: Text, offset: number) => {
            // Keep what was just selected in this text (by dragging over it), else put the caret where it was clicked.
            const selection = document.getSelection();
            const [anchor, focus] = selection?.anchorNode === node && selection.focusNode === node ? [selection.anchorOffset, selection.focusOffset] : [offset, offset];
            const span = document.createElement('span');
            span.className = 'editing-text-field';
            span.contentEditable = 'plaintext-only';
            node.replaceWith(span);
            span.append(node);
            editing = { node, span, oldText: node.data };
            setStatus(undefined);
            span.focus();
            selection?.setBaseAndExtent(node, anchor, node, focus);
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
            if (text) start(text.node, text.offset);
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

        // Leaving the page or the window also saves.
        const onBlur = (event: FocusEvent) => {
            if (editing && event.target === editing.span) stop(true);
        };

        document.body.classList.add('editing-text');
        document.addEventListener('click', onClick, true);
        document.addEventListener('keydown', onKey, true);
        document.addEventListener('keyup', onKey, true);
        document.addEventListener('focusout', onBlur, true);
        return () => {
            stop(false);
            document.body.classList.remove('editing-text');
            document.removeEventListener('click', onClick, true);
            document.removeEventListener('keydown', onKey, true);
            document.removeEventListener('keyup', onKey, true);
            document.removeEventListener('focusout', onBlur, true);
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
                title="Click a text on the slide to change it. Enter or a click elsewhere saves, Shift+Enter adds a line, Esc cancels."
            >
                {on ? 'Done editing' : 'Edit text'}
            </button>
            {status && (
                <p className={`edit-text-status${status.saved ? ' edit-text-saved' : ''}`} role={status.saved ? 'status' : 'alert'}>
                    {status.text}
                </p>
            )}
        </>
    );
};
