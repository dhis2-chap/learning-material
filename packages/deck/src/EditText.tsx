import { useEffect, useState } from 'react';
import './edit-text.css';

/** The text node under the pointer and the caret position there, if any. */
const caretAt = (x: number, y: number) => {
    const position = document.caretPositionFromPoint?.(x, y);
    const range = position ? undefined : document.caretRangeFromPoint?.(x, y);
    const node = position?.offsetNode ?? range?.startContainer;
    const offset = position?.offset ?? range?.startOffset ?? 0;
    return node instanceof Text && node.data.trim() && node.parentElement ? { node, offset, element: node.parentElement } : undefined;
};

/**
 * Development only (`pnpm dev`): "Edit text" lets you click a text on the slide and change it in place. Enter or
 * clicking elsewhere saves it to the source file (a message names the file), Esc cancels. The dev server does the writing (config/edit-text.ts);
 * built sites do not include this.
 */
export const EditText = () => {
    // Saving reloads the page, so edit mode is kept for the tab.
    const [on, setOn] = useState(() => sessionStorage.getItem('edit-text') === 'on');
    const [status, setStatus] = useState<{ text: string; saved: boolean }>();

    useEffect(() => {
        sessionStorage.setItem('edit-text', on ? 'on' : 'off');
        if (!on) return;
        let editing: { node: Text; element: HTMLElement; oldText: string } | undefined;

        const stop = (keep: boolean) => {
            if (!editing) return;
            const { node, element, oldText } = editing;
            editing = undefined;
            element.removeAttribute('contenteditable');
            element.removeAttribute('data-editing');
            const newText = node.data.trim();
            if (!keep || !newText || newText === oldText.trim()) return void (node.data = oldText);
            void fetch('/__edit-text', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ oldText, newText }),
            }).then(async response => {
                const result = await response.json();
                if (response.ok) return setStatus({ text: `Saved in ${result.file}${result.count > 1 ? ` (${result.count} places)` : ''}`, saved: true });
                node.data = oldText;
                setStatus({ text: result.error ?? 'Could not save.', saved: false });
            });
        };

        const onClick = (event: MouseEvent) => {
            if (!(event.target instanceof Element)) return;
            // A click outside the slide (top bar, buttons, "Done editing") saves the text and then does what it does.
            if (!event.target.closest('.stage')) return stop(true);
            event.preventDefault();
            event.stopPropagation();
            // A click in the text being edited only moves the caret. A click made by a key (space or Enter on a button
            // around the text) is not a click elsewhere.
            if (editing && (editing.element.contains(event.target) || event.detail === 0)) return;
            stop(true);
            const caret = caretAt(event.clientX, event.clientY);
            if (!caret) return;
            setStatus(undefined);
            editing = { node: caret.node, element: caret.element, oldText: caret.node.data };
            caret.element.setAttribute('contenteditable', 'plaintext-only');
            caret.element.setAttribute('data-editing', '');
            caret.element.focus();
            document.getSelection()?.collapse(caret.node, caret.offset);
        };

        // While editing, keys only edit the text: the deck (arrows, F, N) and buttons around the text do not see them.
        const onKey = (event: KeyboardEvent) => {
            if (!editing) return;
            event.stopPropagation();
            if (event.type !== 'keydown') {
                if (event.key === ' ') event.preventDefault(); // keyup of space would press a button around the text
                return;
            }
            if (event.key === 'Enter' || event.key === 'Escape') {
                event.preventDefault();
                stop(event.key === 'Enter');
            } else if (event.key === ' ') {
                // Inside a button, space presses the button instead of typing.
                event.preventDefault();
                document.execCommand('insertText', false, ' ');
            }
        };
        const onBlur = (event: FocusEvent) => {
            if (event.target instanceof Node && editing && (event.target === editing.element || event.target.contains(editing.element))) stop(true);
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
                title="Click a text on the slide to change it. Enter saves, Esc cancels."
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
