import { useEffect, useState } from 'react';
import './edit-text.css';

/** The text node under the pointer, if any. */
const textAt = (x: number, y: number) => {
    const node = document.caretPositionFromPoint?.(x, y)?.offsetNode ?? document.caretRangeFromPoint?.(x, y)?.startContainer;
    return node?.nodeType === Node.TEXT_NODE && node.textContent?.trim() ? node.textContent.trim() : undefined;
};

/**
 * Development only (`pnpm dev`): "Edit text" lets you click a text on the slide, change it and save it to the source
 * file. The dev server does the writing (config/edit-text.ts); built sites do not include this.
 */
export const EditText = () => {
    // Saving reloads the page, so edit mode is kept for the tab.
    const [on, setOn] = useState(() => sessionStorage.getItem('edit-text') === 'on');
    const [oldText, setOldText] = useState<string>();
    const [newText, setNewText] = useState('');
    const [message, setMessage] = useState<string>();

    useEffect(() => {
        sessionStorage.setItem('edit-text', on ? 'on' : 'off');
        if (!on) return;
        const onClick = (event: MouseEvent) => {
            if (!(event.target instanceof Element) || !event.target.closest('.stage')) return;
            event.preventDefault();
            event.stopPropagation();
            const text = textAt(event.clientX, event.clientY);
            if (!text) return;
            setOldText(text);
            setNewText(text);
            setMessage(undefined);
        };
        document.body.classList.add('editing-text');
        document.addEventListener('click', onClick, true);
        return () => {
            document.body.classList.remove('editing-text');
            document.removeEventListener('click', onClick, true);
        };
    }, [on]);

    const save = async () => {
        const response = await fetch('/__edit-text', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ oldText, newText }),
        });
        const result = await response.json();
        if (!response.ok) return setMessage(result.error ?? 'Could not save.');
        setOldText(undefined);
        setMessage(`Saved in ${result.file}${result.count > 1 ? ` (${result.count} places)` : ''}.`);
    };

    return (
        <>
            <button type="button" className="icon-button" aria-pressed={on} onClick={() => setOn(value => !value)} title="Click a text on the slide to change it">
                {on ? 'Done editing' : 'Edit text'}
            </button>
            {on && (
                <div className="edit-text-panel">
                    {oldText === undefined ? (
                        <p>{message ?? 'Click a text on the slide to change it.'}</p>
                    ) : (
                        <form onSubmit={event => { event.preventDefault(); void save(); }}>
                            <textarea value={newText} onChange={event => setNewText(event.target.value)} rows={3} autoFocus />
                            <div className="edit-text-actions">
                                {message && <span className="edit-text-error">{message}</span>}
                                <button type="button" className="icon-button" onClick={() => setOldText(undefined)}>Cancel</button>
                                <button type="submit" className="icon-button" disabled={newText.trim() === oldText}>Save</button>
                            </div>
                        </form>
                    )}
                </div>
            )}
        </>
    );
};
